const { WebSocketServer } = require('ws');
const { Server: SocketIOServer } = require('socket.io');
const { run, get, getSetting } = require('./db');
const { userFromCookieHeader, publicUser, isStaff, isMuted } = require('./auth');
const chat = require('./chat');
const { MAX_MESSAGE_LENGTH } = require('./config');

const clients = new Map();

function send(ws, obj) {
    if (ws.readyState === 1) ws.send(JSON.stringify(obj));
}

function emitAll(obj) {
    for (const ws of clients.keys()) send(ws, obj);
}

function emitUser(username, obj) {
    for (const [ws, c] of clients) if (c.username === username) send(ws, obj);
}

function emitUsers(usernames, obj) {
    const set = new Set(usernames);
    for (const [ws, c] of clients) if (set.has(c.username)) send(ws, obj);
}

function emitRoom(room, obj) {
    const audience = chat.roomAudience(room);
    if (audience === null) emitAll(obj);
    else emitUsers(audience, obj);
}

function onlineUsers() {
    const seen = new Map();
    for (const c of clients.values()) {
        if (!seen.has(c.username)) seen.set(c.username, publicUser(chat.getUser(c.username)));
    }
    return [...seen.values()].filter(Boolean);
}

function broadcastPresence() {
    emitAll({ type: 'presence', users: onlineUsers(), locked: getSetting('locked', false) });
}

function disconnectUser(username) {
    for (const [ws, c] of clients) if (c.username === username) ws.close(4001, 'signed out');
}

function handleMessage(ws, client, data) {
    let m;
    try { m = JSON.parse(data); } catch { return; }
    const user = chat.getUser(client.username);
    if (!user) return ws.close(4001, 'account gone');

    if (m.type === 'typing') {
        if (!chat.roomAccess(m.room, user)) return;
        const audience = chat.roomAudience(m.room);
        const payload = { type: 'typing', room: m.room, username: user.username };
        for (const [other, c] of clients) {
            if (c.username !== user.username && (audience === null || audience.includes(c.username))) send(other, payload);
        }
        return;
    }

    if (m.type === 'msg') {
        const err = error => send(ws, { type: 'err', error });
        const access = chat.roomAccess(m.room, user);
        if (!access) return err("you can't post there");
        if (!access.canPost) return err(access.kind === 'dm' ? 'you need to be friends to message them' : 'only mods can post here');
        if (isMuted(user)) return err('you are muted');
        if (getSetting('locked', false) && !isStaff(user)) return err('chat is locked right now');
        const text = String(m.text || '').trim();
        if (!text) return;
        if (text.length > MAX_MESSAGE_LENGTH) return err(`messages are limited to ${MAX_MESSAGE_LENGTH} characters`);
        const now = Date.now();
        if (now - client.lastMsg < 700) return err('slow down');
        client.lastMsg = now;

        let replyTo = null;
        if (Number.isInteger(m.replyTo)) {
            const target = get('SELECT room FROM messages WHERE id = ?', m.replyTo);
            if (target && target.room === m.room) replyTo = m.replyTo;
        }
        const info = run('INSERT INTO messages (room, fromuser, text, time, replyTo) VALUES (?, ?, ?, ?, ?)', m.room, user.username, text, now, replyTo);
        const row = get('SELECT * FROM messages WHERE id = ?', Number(info.lastInsertRowid));
        emitRoom(m.room, { type: 'msg', msg: chat.formatMessage(row) });
    }
}

function attach(httpServer) {
    // Chat WebSocket
    const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
    httpServer.on('upgrade', (req, socket, head) => {
        if (new URL(req.url, 'http://x').pathname !== '/ws') return; // other paths belong to Socket.IO
        const user = userFromCookieHeader(req.headers.cookie);
        if (!user) {
            socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n');
            return socket.destroy();
        }
        wss.handleUpgrade(req, socket, head, ws => {
            const client = { username: user.username, lastMsg: 0 };
            clients.set(ws, client);
            ws.on('message', data => handleMessage(ws, client, data));
            ws.on('close', () => { clients.delete(ws); broadcastPresence(); });
            ws.on('error', () => {});
            broadcastPresence();
        });
    });

    // Online-users counter used by every page (js/kl-edbydu.js)
    const io = new SocketIOServer(httpServer, { path: '/xylora-socket', destroyUpgrade: false, serveClient: true });
    const devices = new Map(); // deviceId -> connection count
    const emitCount = () => io.emit('online-users', devices.size);
    io.on('connection', socket => {
        let deviceId = null;
        socket.on('register-device', id => {
            if (deviceId || typeof id !== 'string' || id.length > 100) return;
            deviceId = id;
            devices.set(id, (devices.get(id) || 0) + 1);
            emitCount();
        });
        socket.emit('online-users', devices.size);
        socket.on('disconnect', () => {
            if (!deviceId) return;
            const n = devices.get(deviceId) - 1;
            if (n > 0) devices.set(deviceId, n); else devices.delete(deviceId);
            emitCount();
        });
    });
}

module.exports = { attach, emitAll, emitUser, emitUsers, emitRoom, broadcastPresence, onlineUsers, disconnectUser };
