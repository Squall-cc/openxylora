// Moderation API (mods and owners).
const express = require('express');
const { get, all, run, setSetting } = require('../db');
const auth = require('../auth');
const chat = require('../chat');
const realtime = require('../realtime');

const router = express.Router();
router.use(auth.requireStaff);

const fail = (res, status, error) => res.status(status).json({ error });

/** Target user that the acting staff member outranks. */
function subject(req, res) {
    const user = chat.getUser(String(req.body.username || '').toLowerCase());
    if (!user) { fail(res, 404, 'no such user'); return null; }
    if (user.username === req.user.username) { fail(res, 400, "you can't do that to yourself"); return null; }
    if (user.role === 'owner' || (user.role === 'mod' && req.user.role !== 'owner')) { fail(res, 403, 'you outrank nobody here'); return null; }
    return user;
}

function refresh(username) {
    chat.forgetUser(username);
    const user = chat.getUser(username);
    realtime.emitUser(username, { type: 'me', role: user.role, muteduntil: user.muteduntil });
    realtime.emitAll({ type: 'profile', user: auth.publicUser(user) });
    realtime.broadcastPresence();
}

router.get('/users', (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    const users = all('SELECT username, role, muteduntil, created FROM users WHERE username LIKE ? ORDER BY username LIMIT 50', q + '%');
    res.json({ users });
});

router.post('/setrole', auth.requireOwner, (req, res) => {
    const user = subject(req, res);
    if (!user) return;
    if (!['user', 'mod'].includes(req.body.role)) return fail(res, 400, 'role must be user or mod');
    run('UPDATE users SET role = ? WHERE username = ?', req.body.role, user.username);
    refresh(user.username);
    res.json({ ok: true });
});

router.post('/mute', (req, res) => {
    const user = subject(req, res);
    if (!user) return;
    const duration = Number(req.body.duration);
    if (!Number.isFinite(duration) || duration < 0) return fail(res, 400, 'bad duration');
    run('UPDATE users SET muteduntil = ? WHERE username = ?', duration === 0 ? 0 : Date.now() + duration, user.username);
    refresh(user.username);
    res.json({ ok: true });
});

router.post('/unmute', (req, res) => {
    const user = subject(req, res);
    if (!user) return;
    run('UPDATE users SET muteduntil = NULL WHERE username = ?', user.username);
    refresh(user.username);
    res.json({ ok: true });
});

router.post('/wipe', (req, res) => {
    const user = subject(req, res);
    if (!user) return;
    run('DELETE FROM messages WHERE fromuser = ?', user.username);
    realtime.emitAll({ type: 'wipe', username: user.username });
    res.json({ ok: true });
});

router.post('/delete-account', (req, res) => {
    const user = subject(req, res);
    if (!user) return;
    run('DELETE FROM messages WHERE fromuser = ?', user.username);
    run('DELETE FROM users WHERE username = ?', user.username);
    // Groups they owned pass to the next member (or disappear)
    for (const g of all('SELECT id FROM groups WHERE owner = ?', user.username)) {
        const next = get('SELECT username FROM group_members WHERE groupid = ? ORDER BY joined LIMIT 1', g.id);
        if (next) run('UPDATE groups SET owner = ? WHERE id = ?', next.username, g.id);
        else run('DELETE FROM groups WHERE id = ?', g.id);
    }
    chat.forgetUser(user.username);
    realtime.disconnectUser(user.username);
    realtime.emitAll({ type: 'wipe', username: user.username });
    realtime.emitAll({ type: 'side' });
    res.json({ ok: true });
});

router.post('/lock', (req, res) => {
    const locked = !!req.body.locked;
    setSetting('locked', locked);
    realtime.emitAll({ type: 'lock', locked });
    res.json({ ok: true, locked });
});

router.post('/reg', (req, res) => {
    setSetting('regopen', !!req.body.open);
    res.json({ ok: true, regopen: !!req.body.open });
});

module.exports = router;
