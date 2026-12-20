const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const { DATA_DIR } = require('./config');

fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'xylora.db'));

db.exec(`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    username     TEXT PRIMARY KEY,
    passhash     TEXT NOT NULL,
    role         TEXT NOT NULL DEFAULT 'user',
    displayName  TEXT NOT NULL DEFAULT '',
    bio          TEXT NOT NULL DEFAULT '',
    nameFont     TEXT NOT NULL DEFAULT 'default',
    nameColor    TEXT NOT NULL DEFAULT '#e8f2ee',
    avatar       TEXT NOT NULL DEFAULT '',
    avatarRev    INTEGER NOT NULL DEFAULT 0,
    muteduntil   INTEGER,
    created      INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
    token     TEXT PRIMARY KEY,
    username  TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
    expires   INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    room       TEXT NOT NULL,
    fromuser   TEXT NOT NULL,
    text       TEXT NOT NULL,
    time       INTEGER NOT NULL,
    edited     INTEGER NOT NULL DEFAULT 0,
    reactions  TEXT NOT NULL DEFAULT '{}',
    replyTo    INTEGER
);
CREATE INDEX IF NOT EXISTS messages_room ON messages(room, id);

CREATE TABLE IF NOT EXISTS friend_requests (
    fromuser  TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
    touser    TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
    PRIMARY KEY (fromuser, touser)
);

CREATE TABLE IF NOT EXISTS friendships (
    a  TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
    b  TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
    PRIMARY KEY (a, b)
);

CREATE TABLE IF NOT EXISTS groups (
    id       INTEGER PRIMARY KEY AUTOINCREMENT,
    name     TEXT NOT NULL,
    owner    TEXT NOT NULL,
    created  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS group_members (
    groupid   INTEGER NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    username  TEXT NOT NULL REFERENCES users(username) ON DELETE CASCADE,
    joined    INTEGER NOT NULL,
    PRIMARY KEY (groupid, username)
);

CREATE TABLE IF NOT EXISTS settings (
    key    TEXT PRIMARY KEY,
    value  TEXT NOT NULL
);
`);

const stmtCache = new Map();
function q(sql) {
    let s = stmtCache.get(sql);
    if (!s) stmtCache.set(sql, (s = db.prepare(sql)));
    return s;
}

const get = (sql, ...args) => q(sql).get(...args);
const all = (sql, ...args) => q(sql).all(...args);
const run = (sql, ...args) => q(sql).run(...args);

function tx(fn) {
    db.exec('BEGIN');
    try {
        const out = fn();
        db.exec('COMMIT');
        return out;
    } catch (err) {
        db.exec('ROLLBACK');
        throw err;
    }
}

function getSetting(key, fallback) {
    const row = get('SELECT value FROM settings WHERE key = ?', key);
    return row ? JSON.parse(row.value) : fallback;
}
function setSetting(key, value) {
    run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, JSON.stringify(value));
}

module.exports = { db, get, all, run, tx, getSetting, setSetting };
