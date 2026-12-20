// Study games, served from gn-math.dev's game library.
//   /study2/<id>[-anything].html  -> gn-math game <id>
//   /images/covers/<id>.webp      -> gn-math cover <id> (falls back to the local file)
//   /study.html                   -> the page as-is, plus tiles for gn-math games it doesn't list yet
const express = require('express');
const fs = require('fs');
const path = require('path');
const { PUBLIC_DIR, GN_ZONES_URL, GN_COVER_URL, GN_HTML_URL } = require('../config');

const router = express.Router();

let zonesCache = null;
let zonesFetchedAt = 0;

async function getZones() {
    if (zonesCache && Date.now() - zonesFetchedAt < 10 * 60 * 1000) return zonesCache;
    try {
        const res = await fetch(GN_ZONES_URL + '?t=' + Date.now());
        if (!res.ok) throw new Error('zones.json HTTP ' + res.status);
        const list = await res.json();
        zonesCache = new Map(list.filter(z => z.id >= 0).map(z => [String(z.id), z]));
        zonesFetchedAt = Date.now();
    } catch (err) {
        console.error('Failed to load gn-math zones:', err.message);
        if (!zonesCache) throw err;
    }
    return zonesCache;
}

const resolve = u => String(u).replace('{COVER_URL}', GN_COVER_URL).replace('{HTML_URL}', GN_HTML_URL);
const isGame = zone => zone && String(zone.url).includes('{HTML_URL}');

// Same <base> handling gn-math.dev uses, so a game's relative assets load from the CDN
function injectBase(html, url) {
    const root = url.substring(0, url.lastIndexOf('/') + 1);
    const baseRe = /<base\b[^>]*>/i;
    const m = html.match(/<base\b[^>]*\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const declared = m ? (m[1] ?? m[2] ?? m[3]) : '';
    let href = root;
    if (declared) { try { href = new URL(declared, root).href; } catch {} }
    const tag = `<base href="${href}">`;
    if (baseRe.test(html)) return html.replace(baseRe, tag);
    if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, s => s + tag);
    if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, s => s + tag);
    return tag + html;
}

router.get('/study2/:file', async (req, res, next) => {
    const id = (req.params.file.match(/^(\d+)/) || [])[1];
    if (!id) return next();
    try {
        const zone = (await getZones()).get(id);
        if (!isGame(zone)) return next();
        const url = resolve(zone.url);
        const upstream = await fetch(url + '?t=' + Date.now());
        if (!upstream.ok) return res.status(502).send('Game unavailable');
        res.type('html').set('Cache-Control', 'no-cache').send(injectBase(await upstream.text(), url));
    } catch (err) {
        console.error('study2 error:', err.message);
        res.status(502).send('Game unavailable');
    }
});

router.get('/images/covers/:file', async (req, res, next) => {
    const id = (req.params.file.match(/^(\d+)\./) || [])[1];
    if (!id) return next();
    try {
        const zone = (await getZones()).get(id);
        if (!zone || !zone.cover) return next();
        const upstream = await fetch(resolve(zone.cover));
        if (!upstream.ok) return next();
        res.set('Content-Type', upstream.headers.get('content-type') || 'image/png');
        res.set('Cache-Control', 'public, max-age=86400');
        res.send(Buffer.from(await upstream.arrayBuffer()));
    } catch {
        next();
    }
});

// The site shows names rot16-encoded (letters shifted by 16); the page decodes them for display.
const rot16 = s => s.replace(/[a-z]/gi, c => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(base + (c.charCodeAt(0) - base + 16) % 26);
});
const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function tileHtml(zone) {
    const name = escapeHtml(zone.name);
    const enc = escapeHtml(rot16(zone.name));
    return `            <a class="tile" href="study2/${zone.id}.html" data-title="${enc}" data-bg="images/covers/${zone.id}.webp">` +
        `<div class="tile-img"></div><div class="tile-foot"><span><span class="rot16-label" aria-label="${name}">${enc}</span></span></div></a>\n`;
}

router.get('/study.html', async (req, res, next) => {
    try {
        let html = await fs.promises.readFile(path.join(PUBLIC_DIR, 'study.html'), 'utf8');
        const listed = new Set([...html.matchAll(/href="study2\/(\d+)/g)].map(m => m[1]));
        const zones = await getZones();
        const extra = [...zones.values()].filter(z => isGame(z) && !listed.has(String(z.id))).map(tileHtml).join('');
        const marker = '<div class="empty">';
        const at = html.indexOf(marker);
        if (extra && at !== -1) {
            const lineStart = html.lastIndexOf('\n', at) + 1;
            html = html.slice(0, lineStart) + extra + html.slice(lineStart);
        }
        res.type('html').set('Cache-Control', 'no-cache').send(html);
    } catch {
        next(); // gn-math unreachable: serve the page unchanged
    }
});

module.exports = router;
