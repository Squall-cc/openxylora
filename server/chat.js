// Chat domain logic shared by the REST routes and the WebSocket hub.
const { get, all } = require('./db');
const { publicUser, isStaff } = require('./auth');
const { CHANNELS } = require('./config');

const userCache = new Map(); // username -> row (cleared on profile changes)
function getUser(username) {
    if (!userCache.has(username)) userCache.set(username, get('SELECT * FROM users WHERE username = ?', username) || null);
    return userCache.get(username);
}
const forgetUser = username => userCache.delete(username);

function dmRoom(a, b) {
    return 'dm:' + [a, b].sort().join('::');
}

function areFriends(a, b) {
    const [x, y] = [a, b].sort();
    return !!get('SELECT 1 FROM friendships WHERE a = ? AND b = ?', x, y);
}

function isGroupMember(groupid, username) {
    return !!get('SELECT 1 FROM group_members WHERE groupid = ? AND username = ?', groupid, username);
}

/**
 * Parses a room id and checks access. Returns { kind, ...} or null if the user can't see it.
 */
function roomAccess(room, user) {
    if (typeof room !== 'string') return null;
    if (room.startsWith('channel:')) {
        const name = room.slice(8);
        if (!CHANNELS.includes(name)) return null;
        return { kind: 'channel', name, canPost: name !== 'announcements' || isStaff(user) };
    }
    if (room.startsWith('dm:')) {
        const parts = room.slice(3).split('::');
        if (parts.length !== 2 || room !== dmRoom(parts[0], parts[1])) return null;
        if (!parts.includes(user.username) || parts[0] === parts[1]) return null;
        const other = parts[0] === user.username ? parts[1] : parts[0];
        if (!getUser(other)) return null;
        return { kind: 'dm', members: parts, canPost: areFriends(user.username, other) };
    }
    if (room.startsWith('group:')) {
        const id = Number(room.slice(6));
        if (!Number.isInteger(id) || !isGroupMember(id, user.username)) return null;
        return { kind: 'group', id, canPost: true };
    }
    return null;
}

/** Usernames that should receive events for a room (null = everyone connected). */
function roomAudience(room) {
    if (room.startsWith('channel:')) return null;
    if (room.startsWith('dm:')) return room.slice(3).split('::');
    if (room.startsWith('group:')) return all('SELECT username FROM group_members WHERE groupid = ?', Number(room.slice(6))).map(r => r.username);
    return [];
}

function formatMessage(m) {
    const author = publicUser(getUser(m.fromuser)) || { username: m.fromuser, displayName: m.fromuser, avatar: '', role: 'user' };
    let reply = null;
    if (m.replyTo) {
        const r = get('SELECT fromuser, text, room FROM messages WHERE id = ?', m.replyTo);
        if (r && r.room === m.room) {
            const ru = getUser(r.fromuser);
            reply = { fromuser: r.fromuser, displayName: ru ? ru.displayName || ru.username : r.fromuser, text: r.text.slice(0, 160) };
        } else {
            reply = { unavailable: true };
        }
    }
    return {
        id: m.id,
        room: m.room,
        fromuser: m.fromuser,
        text: m.text,
        time: m.time,
        edited: m.edited,
        reactions: m.reactions,
        replyTo: m.replyTo || null,
        reply,
        lost: false,
        ...author,
    };
}

function friendshipStatus(me, other) {
    if (me === other) return 'self';
    if (areFriends(me, other)) return 'friend';
    if (get('SELECT 1 FROM friend_requests WHERE fromuser = ? AND touser = ?', me, other)) return 'outgoing';
    if (get('SELECT 1 FROM friend_requests WHERE fromuser = ? AND touser = ?', other, me)) return 'incoming';
    return 'none';
}

function friendLists(username) {
    const accepted = all(`SELECT CASE WHEN a = ? THEN b ELSE a END AS u FROM friendships WHERE a = ? OR b = ?`, username, username, username);
    const incoming = all('SELECT fromuser AS u FROM friend_requests WHERE touser = ?', username);
    const outgoing = all('SELECT touser AS u FROM friend_requests WHERE fromuser = ?', username);
    const map = rows => rows.map(r => publicUser(getUser(r.u))).filter(Boolean);
    return { accepted: map(accepted), incoming: map(incoming), outgoing: map(outgoing) };
}

function groupList(username) {
    const groups = all(`SELECT g.* FROM groups g JOIN group_members m ON m.groupid = g.id WHERE m.username = ? ORDER BY g.id`, username);
    return groups.map(g => ({
        id: g.id,
        name: g.name,
        owner: g.owner,
        members: all('SELECT username FROM group_members WHERE groupid = ? ORDER BY joined', g.id)
            .map(r => publicUser(getUser(r.username))).filter(Boolean),
    }));
}

module.exports = {
    getUser, forgetUser, dmRoom, areFriends, isGroupMember, roomAccess, roomAudience,
    formatMessage, friendshipStatus, friendLists, groupList,
};
