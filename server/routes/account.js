// Accounts: register / login / logout, own profile, avatars, user lookup, site chat settings.
const express = require('express');
const { get, all, run, getSetting } = require('../db');
const auth = require('../auth');
const chat = require('../chat');
const realtime = require('../realtime');
const { CHANNELS, EMOJIS, OWNER_USERNAMES } = require('../config');

const router = express.Router();
const FONTS = ['default', 'modern', 'serif', 'mono', 'bold-italic', 'rounded', 'script', 'headline', 'futuristic', 'engraved'];
const AVATAR_RE = /^data:image\/(png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/;

router.get('/meta', (req, res) => res.json({ chans: CHANNELS, emojis: EMOJIS, cap: false }));

router.get('/config', (req, res) => res.json({ regopen: getSetting('regopen', true), locked: getSetting('locked', false) }));

router.post('/register', (req, res) => {
    if (!auth.rateLimit('reg:' + req.ip, 5, 60 * 60 * 1000)) return res.status(429).json({ error: 'too many accounts from here, try later' });
    if (!getSetting('regopen', true)) return res.status(403).json({ error: 'registration is closed right now' });
    const username = String(req.body.username || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    if (!auth.USERNAME_RE.test(username)) return res.status(400).json({ error: 'username: 2-20 letters, numbers, underscores' });
    if (password.length < 4 || password.length > 200) return res.status(400).json({ error: 'password must be at least 4 characters' });
    if (get('SELECT 1 FROM users WHERE username = ?', username)) return res.status(409).json({ error: 'that username is taken' });

    const first = !get('SELECT 1 FROM users LIMIT 1');
    const role = first || OWNER_USERNAMES.includes(username) ? 'owner' : 'user';
    run('INSERT INTO users (username, passhash, role, displayName, created) VALUES (?, ?, ?, ?, ?)',
        username, auth.hashPassword(password), role, username, Date.now());
    auth.createSession(res, username);
    res.json({ ok: true });
});

router.post('/login', (req, res) => {
    if (!auth.rateLimit('login:' + req.ip, 20, 15 * 60 * 1000)) return res.status(429).json({ error: 'too many attempts, try again in a bit' });
    const username = String(req.body.username || '').trim().toLowerCase();
    const user = get('SELECT * FROM users WHERE username = ?', username);
    if (!user || !auth.checkPassword(String(req.body.password || ''), user.passhash)) {
        return res.status(401).json({ error: 'wrong username or password' });
    }
    auth.createSession(res, username);
    res.json({ ok: true });
});

router.post('/logout', (req, res) => {
    auth.destroySession(req, res);
    res.json({ ok: true });
});

router.get('/me', auth.requireUser, (req, res) => res.json(auth.selfUser(req.user)));

router.post('/password', auth.requireUser, (req, res) => {
    const current = String(req.body.current || '');
    const next = String(req.body.new || '');
    if (!auth.checkPassword(current, req.user.passhash)) return res.status(400).json({ error: 'current password is wrong' });
    if (next.length < 4 || next.length > 200) return res.status(400).json({ error: 'new password must be at least 4 characters' });
    run('UPDATE users SET passhash = ? WHERE username = ?', auth.hashPassword(next), req.user.username);
    res.json({ ok: true });
});

router.post('/avatar', auth.requireUser, (req, res) => {
    const avatar = String(req.body.avatar || '');
    if (avatar && (!AVATAR_RE.test(avatar) || avatar.length > 3_500_000)) return res.status(400).json({ error: 'that image is not supported' });
    run('UPDATE users SET avatar = ?, avatarRev = avatarRev + 1 WHERE username = ?', avatar, req.user.username);
    chat.forgetUser(req.user.username);
    const user = chat.getUser(req.user.username);
    realtime.emitAll({ type: 'profile', user: auth.publicUser(user) });
    res.json({ ok: true, avatar: auth.publicUser(user).avatar });
});

router.get('/avatar/:username', (req, res) => {
    const row = get('SELECT avatar FROM users WHERE username = ?', req.params.username);
    const m = row && row.avatar.match(AVATAR_RE);
    if (!m) return res.status(404).end();
    res.set('Cache-Control', 'public, max-age=31536000, immutable');
    res.type('image/' + m[1]).send(Buffer.from(m[2], 'base64'));
});

router.post('/profile', auth.requireUser, (req, res) => {
    const displayName = String(req.body.displayName || '').trim().slice(0, 32) || req.user.username;
    const bio = String(req.body.bio || '').trim().slice(0, 300);
    const nameFont = FONTS.includes(req.body.nameFont) ? req.body.nameFont : 'default';
    const nameColor = /^#[0-9a-f]{6}$/i.test(req.body.nameColor || '') ? req.body.nameColor : '#e8f2ee';
    run('UPDATE users SET displayName = ?, bio = ?, nameFont = ?, nameColor = ? WHERE username = ?',
        displayName, bio, nameFont, nameColor, req.user.username);
    chat.forgetUser(req.user.username);
    const user = chat.getUser(req.user.username);
    realtime.emitAll({ type: 'profile', user: auth.publicUser(user) });
    res.json({ ...auth.selfUser(user), friendshipStatus: 'self' });
});

router.get('/profile/:username', auth.requireUser, (req, res) => {
    const user = chat.getUser(String(req.params.username).toLowerCase());
    if (!user) return res.status(404).json({ error: 'no such user' });
    res.json({
        ...auth.publicUser(user),
        bio: user.bio,
        created: user.created,
        friendshipStatus: chat.friendshipStatus(req.user.username, user.username),
    });
});

router.get('/users', auth.requireUser, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
    const rows = all("SELECT * FROM users WHERE username LIKE ? AND username != ? ORDER BY username LIMIT 30", q + '%', req.user.username);
    res.json({
        users: rows.map(u => ({ ...auth.publicUser(u), status: chat.friendshipStatus(req.user.username, u.username) })),
    });
});

module.exports = router;
