const crypto = require('crypto');
const { get, run } = require('./db');
const { SESSION_DAYS } = require('./config');

const COOKIE = 'xsid';
const USERNAME_RE = /^[a-z0-9_]{2,20}$/;

function hashPassword(password) {
    const salt = crypto.randomBytes(16);
    const hash = crypto.scryptSync(password, salt, 64);
    return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function checkPassword(password, stored) {
    const [, saltHex, hashHex] = String(stored).split('$');
    if (!saltHex || !hashHex) return false;
    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
    return crypto.timingSafeEqual(expected, actual);
}

function parseCookies(header) {
    const out = {};
    for (const part of String(header || '').split(';')) {
        const i = part.indexOf('=');
        if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
    }
    return out;
}

function createSession(res, username) {
    const token = crypto.randomBytes(32).toString('hex');
    const maxAge = SESSION_DAYS * 86400;
    run('INSERT INTO sessions (token, username, expires) VALUES (?, ?, ?)', token, username, Date.now() + maxAge * 1000);
    res.setHeader('Set-Cookie', `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`);
}

function destroySession(req, res) {
    const token = parseCookies(req.headers.cookie)[COOKIE];
    if (token) run('DELETE FROM sessions WHERE token = ?', token);
    res.setHeader('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

/** Look up the logged-in user row from a raw Cookie header (used by HTTP and WebSocket). */
function userFromCookieHeader(cookieHeader) {
    const token = parseCookies(cookieHeader)[COOKIE];
    if (!token) return null;
    const row = get('SELECT u.* FROM sessions s JOIN users u ON u.username = s.username WHERE s.token = ? AND s.expires > ?', token, Date.now());
    return row || null;
}

/** Fields safe to show other people. */
function publicUser(u) {
    if (!u) return null;
    return {
        username: u.username,
        displayName: u.displayName || u.username,
        nameFont: u.nameFont,
        nameColor: u.nameColor,
        role: u.role,
        avatar: u.avatar ? `/api/avatar/${u.username}?v=${u.avatarRev}` : '',
    };
}

/** Full profile of the logged-in user. */
function selfUser(u) {
    return { ...publicUser(u), bio: u.bio, muteduntil: u.muteduntil, created: u.created };
}

const isStaff = u => u && (u.role === 'owner' || u.role === 'mod');
const isMuted = u => u && u.muteduntil !== null && u.muteduntil !== undefined && (u.muteduntil === 0 || u.muteduntil > Date.now());

function requireUser(req, res, next) {
    const user = userFromCookieHeader(req.headers.cookie);
    if (!user) return res.status(401).json({ error: 'not logged in' });
    req.user = user;
    next();
}

function requireStaff(req, res, next) {
    requireUser(req, res, () => {
        if (!isStaff(req.user)) return res.status(403).json({ error: 'mods only' });
        next();
    });
}

function requireOwner(req, res, next) {
    requireUser(req, res, () => {
        if (req.user.role !== 'owner') return res.status(403).json({ error: 'owner only' });
        next();
    });
}

// Simple in-memory limiter for login/register attempts
const attempts = new Map();
function rateLimit(key, max, windowMs) {
    const now = Date.now();
    const entry = attempts.get(key);
    if (!entry || entry.reset < now) {
        attempts.set(key, { count: 1, reset: now + windowMs });
        return true;
    }
    entry.count++;
    return entry.count <= max;
}
setInterval(() => {
    const now = Date.now();
    for (const [k, v] of attempts) if (v.reset < now) attempts.delete(k);
    run('DELETE FROM sessions WHERE expires < ?', now);
}, 10 * 60 * 1000).unref();

module.exports = {
    USERNAME_RE, hashPassword, checkPassword, createSession, destroySession,
    userFromCookieHeader, publicUser, selfUser, isStaff, isMuted,
    requireUser, requireStaff, requireOwner, rateLimit,
};
