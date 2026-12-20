const path = require('path');

const ROOT = path.join(__dirname, '..');

module.exports = {
    PORT: Number(process.env.PORT) || 3000,
    PUBLIC_DIR: path.join(ROOT, 'public'),
    DATA_DIR: process.env.DATA_DIR || path.join(ROOT, 'data'),
    SEED_DIR: path.join(ROOT, 'data', 'seed'),

    // Chat
    CHANNELS: ['announcements', 'general', 'links', 'extra'],
    EMOJIS: ['👍', '❤️', '😂', '🔥', '💀', '👀', '✨'],
    PAGE_SIZE: 50,
    MAX_MESSAGE_LENGTH: 2000,
    SESSION_DAYS: 30,
    // Usernames listed here become owners when they register (comma separated).
    OWNER_USERNAMES: (process.env.OWNER_USERNAMES || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean),

    // gn-math.dev game sources (the same ones gn-math.dev uses)
    GN_ZONES_URL: 'https://cdn.jsdelivr.net/gh/freebuisness/assets@main/zones.json',
    GN_COVER_URL: 'https://cdn.jsdelivr.net/gh/freebuisness/covers@main',
    GN_HTML_URL: 'https://cdn.jsdelivr.net/gh/freebuisness/html@main',

    // AI
    AI_MODELS: [],
    AI_DEFAULT_MODEL: process.env.AI_MODEL || null,
};
