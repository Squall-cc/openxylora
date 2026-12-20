// Proxies used by the music (spotify.html) and cloud (cloud.html) pages, plus small stubs.
const express = require('express');
const fs = require('fs');
const path = require('path');
const dns = require('dns').promises;
const net = require('net');
const { Readable } = require('stream');
const { SEED_DIR } = require('../config');

const router = express.Router();

function isPrivateIp(ip) {
    if (net.isIPv6(ip)) {
        const v = ip.toLowerCase();
        if (v.startsWith('::ffff:')) return isPrivateIp(v.slice(7));
        return v === '::1' || v === '::' || v.startsWith('fc') || v.startsWith('fd') || v.startsWith('fe80');
    }
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127);
}

/** Only allow public http(s) URLs, so the proxy can't be pointed at the server's own network. */
async function publicUrl(raw) {
    let url;
    try { url = new URL(raw); } catch { return null; }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;
    try {
        const addrs = await dns.lookup(url.hostname, { all: true });
        if (!addrs.length || addrs.some(a => isPrivateIp(a.address))) return null;
    } catch { return null; }
    return url;
}

const PASS_HEADERS = ['content-type', 'content-length', 'content-range', 'accept-ranges', 'last-modified', 'etag'];

async function pipeUpstream(req, res, url, { onlyTypes } = {}) {
    const headers = { 'user-agent': 'Mozilla/5.0' };
    if (req.headers.range) headers.range = req.headers.range;
    const upstream = await fetch(url, { headers, redirect: 'follow' });
    const type = upstream.headers.get('content-type') || '';
    if (onlyTypes && !onlyTypes.some(t => type.startsWith(t))) return res.status(415).end();
    res.status(upstream.status);
    for (const h of PASS_HEADERS) {
        const v = upstream.headers.get(h);
        if (v) res.set(h, v);
    }
    res.set('Cache-Control', 'public, max-age=3600');
    if (!upstream.body) return res.end();
    Readable.fromWeb(upstream.body).on('error', () => res.destroy()).pipe(res);
}

function proxy(paramName, options) {
    return async (req, res) => {
        const url = await publicUrl(String(req.query[paramName] || ''));
        if (!url) return res.status(400).json({ error: 'bad url' });
        try { await pipeUpstream(req, res, url, options); }
        catch { if (!res.headersSent) res.status(502).json({ error: 'upstream failed' }); }
    };
}

// Deezer public API (charts, search, playlists...)
router.get(/^\/deezer\/(.+)$/, async (req, res) => {
    const qs = req.originalUrl.includes('?') ? req.originalUrl.slice(req.originalUrl.indexOf('?')) : '';
    try {
        const upstream = await fetch('https://api.deezer.com/' + req.params[0] + qs);
        res.status(upstream.status).type('json').set('Cache-Control', 'public, max-age=300').send(await upstream.text());
    } catch {
        res.status(502).json({ error: 'deezer unavailable' });
    }
});

// Generic media/API proxy used by the music player
router.get('/mapi', proxy('u'));
router.get('/mstream', (req, res, next) => {
    if (req.query.yt) return res.status(501).json({ error: 'YouTube playback is not available on this server' });
    next();
}, proxy('u', { onlyTypes: ['audio/', 'video/', 'application/octet-stream', 'application/vnd.apple.mpegurl', 'application/x-mpegurl'] }));

// YouTube Music lookups need a YouTube extractor, which this server doesn't include.
router.all(/^\/(ytmusic|ytm|youtube)\//, (req, res) => res.status(501).json({ error: 'YouTube music is not available on this server' }));

// Cloud gaming list + logo proxy
router.get('/cloud/studies', (req, res) => {
    res.type('json').send(fs.readFileSync(path.join(SEED_DIR, 'cloud-studies.json'), 'utf8'));
});
router.get('/cloud/image', proxy('src', { onlyTypes: ['image/'] }));

module.exports = router;
