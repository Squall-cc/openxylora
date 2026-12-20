// Chat REST API: message history and actions, friends, groups.
const express = require('express');
const { get, all, run, tx } = require('../db');
const auth = require('../auth');
const chat = require('../chat');
const realtime = require('../realtime');
const { PAGE_SIZE, EMOJIS, MAX_MESSAGE_LENGTH } = require('../config');

const router = express.Router();
router.use(auth.requireUser);

const fail = (res, status, error) => res.status(status).json({ error });

// ---------- messages ----------

router.get('/messages/:room', (req, res) => {
    const room = req.params.room;
    if (!chat.roomAccess(room, req.user)) return fail(res, 403, "you can't see that room");
    const before = Number(req.query.before);
    const rows = Number.isFinite(before) && before > 0
        ? all('SELECT * FROM messages WHERE room = ? AND id < ? ORDER BY id DESC LIMIT ?', room, before, PAGE_SIZE)
        : all('SELECT * FROM messages WHERE room = ? ORDER BY id DESC LIMIT ?', room, PAGE_SIZE);
    res.json({ messages: rows.reverse().map(chat.formatMessage) });
});

function ownMessage(req, res, { staffOk }) {
    const msg = get('SELECT * FROM messages WHERE id = ?', Number(req.body.id ?? req.body.msgid));
    if (!msg || !chat.roomAccess(msg.room, req.user)) { fail(res, 404, 'message not found'); return null; }
    if (msg.fromuser !== req.user.username && !(staffOk && auth.isStaff(req.user))) { fail(res, 403, 'not your message'); return null; }
    return msg;
}

router.post('/react', (req, res) => {
    const msg = get('SELECT * FROM messages WHERE id = ?', Number(req.body.msgid));
    if (!msg || !chat.roomAccess(msg.room, req.user)) return fail(res, 404, 'message not found');
    const emoji = String(req.body.emoji || '');
    if (!EMOJIS.includes(emoji)) return fail(res, 400, 'unknown reaction');
    const reactions = JSON.parse(msg.reactions || '{}');
    const users = new Set(reactions[emoji] || []);
    if (users.has(req.user.username)) users.delete(req.user.username); else users.add(req.user.username);
    if (users.size) reactions[emoji] = [...users]; else delete reactions[emoji];
    run('UPDATE messages SET reactions = ? WHERE id = ?', JSON.stringify(reactions), msg.id);
    realtime.emitRoom(msg.room, { type: 'react', id: msg.id, reactions });
    res.json({ ok: true });
});

router.post('/edit', (req, res) => {
    const msg = ownMessage(req, res, { staffOk: false });
    if (!msg) return;
    const text = String(req.body.text || '').trim();
    if (!text) return fail(res, 400, 'message is empty');
    if (text.length > MAX_MESSAGE_LENGTH) return fail(res, 400, 'message is too long');
    run('UPDATE messages SET text = ?, edited = 1 WHERE id = ?', text, msg.id);
    realtime.emitRoom(msg.room, { type: 'edit', id: msg.id, text });
    res.json({ ok: true });
});

router.post('/delete', (req, res) => {
    const msg = ownMessage(req, res, { staffOk: true });
    if (!msg) return;
    run('DELETE FROM messages WHERE id = ?', msg.id);
    realtime.emitRoom(msg.room, { type: 'del', id: msg.id });
    res.json({ ok: true });
});

// ---------- friends ----------

const target = (req, res) => {
    const username = String(req.body.username || '').toLowerCase();
    const user = chat.getUser(username);
    if (!user) { fail(res, 404, 'no such user'); return null; }
    if (username === req.user.username) { fail(res, 400, "that's you"); return null; }
    return username;
};
const pair = (a, b) => [a, b].sort();
const sideChanged = (...usernames) => realtime.emitUsers(usernames, { type: 'side' });

router.get('/friends', (req, res) => res.json(chat.friendLists(req.user.username)));

router.post('/friends/request', (req, res) => {
    const other = target(req, res);
    if (!other) return;
    const me = req.user.username;
    const status = chat.friendshipStatus(me, other);
    if (status === 'friend') return fail(res, 400, 'already friends');
    if (status === 'incoming') {
        // They already asked us: accept instead
        tx(() => {
            run('DELETE FROM friend_requests WHERE fromuser = ? AND touser = ?', other, me);
            run('INSERT OR IGNORE INTO friendships (a, b) VALUES (?, ?)', ...pair(me, other));
        });
    } else {
        run('INSERT OR IGNORE INTO friend_requests (fromuser, touser) VALUES (?, ?)', me, other);
    }
    sideChanged(me, other);
    res.json({ ok: true });
});

router.post('/friends/respond', (req, res) => {
    const other = target(req, res);
    if (!other) return;
    const me = req.user.username;
    const had = run('DELETE FROM friend_requests WHERE fromuser = ? AND touser = ?', other, me).changes;
    if (!had) return fail(res, 404, 'no request from them');
    if (req.body.accept) run('INSERT OR IGNORE INTO friendships (a, b) VALUES (?, ?)', ...pair(me, other));
    sideChanged(me, other);
    res.json({ ok: true });
});

router.post('/friends/remove', (req, res) => {
    const other = target(req, res);
    if (!other) return;
    const me = req.user.username;
    tx(() => {
        run('DELETE FROM friendships WHERE a = ? AND b = ?', ...pair(me, other));
        run('DELETE FROM friend_requests WHERE (fromuser = ? AND touser = ?) OR (fromuser = ? AND touser = ?)', me, other, other, me);
    });
    sideChanged(me, other);
    res.json({ ok: true });
});

// ---------- groups ----------

const groupMembers = id => all('SELECT username FROM group_members WHERE groupid = ?', id).map(r => r.username);

router.get('/groups', (req, res) => res.json({ groups: chat.groupList(req.user.username) }));

router.post('/groups', (req, res) => {
    const name = String(req.body.name || '').trim().slice(0, 40);
    if (!name) return fail(res, 400, 'group needs a name');
    const owned = get('SELECT COUNT(*) AS n FROM groups WHERE owner = ?', req.user.username).n;
    if (owned >= 20) return fail(res, 400, 'you own too many groups');
    const now = Date.now();
    tx(() => {
        const id = Number(run('INSERT INTO groups (name, owner, created) VALUES (?, ?, ?)', name, req.user.username, now).lastInsertRowid);
        run('INSERT INTO group_members (groupid, username, joined) VALUES (?, ?, ?)', id, req.user.username, now);
    });
    res.json({ ok: true });
});

function ownedGroup(req, res) {
    const g = get('SELECT * FROM groups WHERE id = ?', Number(req.body.groupid));
    if (!g) { fail(res, 404, 'group not found'); return null; }
    if (g.owner !== req.user.username) { fail(res, 403, 'only the group owner can do that'); return null; }
    return g;
}

router.post('/groups/invite', (req, res) => {
    const g = ownedGroup(req, res);
    if (!g) return;
    const other = target(req, res);
    if (!other) return;
    if (!chat.areFriends(req.user.username, other)) return fail(res, 400, 'you can only add friends');
    run('INSERT OR IGNORE INTO group_members (groupid, username, joined) VALUES (?, ?, ?)', g.id, other, Date.now());
    sideChanged(...groupMembers(g.id));
    res.json({ ok: true });
});

router.post('/groups/kick', (req, res) => {
    const g = ownedGroup(req, res);
    if (!g) return;
    const other = target(req, res);
    if (!other) return;
    const before = groupMembers(g.id);
    run('DELETE FROM group_members WHERE groupid = ? AND username = ?', g.id, other);
    sideChanged(...before);
    res.json({ ok: true });
});

router.post('/groups/leave', (req, res) => {
    const id = Number(req.body.groupid);
    const g = get('SELECT * FROM groups WHERE id = ?', id);
    if (!g || !chat.isGroupMember(id, req.user.username)) return fail(res, 404, 'group not found');
    const before = groupMembers(id);
    tx(() => {
        run('DELETE FROM group_members WHERE groupid = ? AND username = ?', id, req.user.username);
        const next = get('SELECT username FROM group_members WHERE groupid = ? ORDER BY joined LIMIT 1', id);
        if (!next) {
            run('DELETE FROM groups WHERE id = ?', id);
            run('DELETE FROM messages WHERE room = ?', 'group:' + id);
        } else if (g.owner === req.user.username) {
            run('UPDATE groups SET owner = ? WHERE id = ?', next.username, id);
        }
    });
    sideChanged(...before);
    res.json({ ok: true });
});

module.exports = router;
