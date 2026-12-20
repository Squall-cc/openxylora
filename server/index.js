const http = require('http');
const fs = require('fs');
const path = require('path');
const express = require('express');
const { PORT, PUBLIC_DIR } = require('./config');
const realtime = require('./realtime');

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 'loopback');
app.use(express.json({ limit: '6mb' }));

// ---- API ----
app.use('/api/ai', require('./routes/ai'));
app.use('/api', require('./routes/media'));
app.use('/api', require('./routes/account'));
app.use('/api/mod', require('./routes/mod'));
app.use('/api', require('./routes/chat'));
app.use('/api', (req, res) => res.status(404).json({ error: 'not found' }));

// Ad-key check used by site-ads.js: no premium keys on this server.
app.post('/validate-key', (req, res) => res.json({ success: false }));

// Socket.IO browser client (chat.html loads it from here; /xylora-socket/ is served by Socket.IO itself)
const ioClient = path.join(path.dirname(require.resolve('socket.io')), '..', 'client-dist', 'socket.io.min.js');
app.get('/socket.io/socket.io.js', (req, res) => res.type('js').sendFile(ioClient));

// ---- Pages ----
app.use(require('./routes/games'));

// Static site. Extensionless snapshot files (_hosts/*) get a sniffed type.
app.use(express.static(PUBLIC_DIR, {
    extensions: ['html'],
    setHeaders(res, filePath) {
        if (path.extname(filePath)) return;
        const rel = path.relative(PUBLIC_DIR, filePath).replace(/\\/g, '/');
        if (rel === '_hosts/fonts.googleapis.com/css2') return res.type('css');
        try {
            const fd = fs.openSync(filePath, 'r');
            const buf = Buffer.alloc(64);
            fs.readSync(fd, buf, 0, 64, 0);
            fs.closeSync(fd);
            const head = buf.toString('utf8').trimStart();
            if (head.startsWith('{') || head.startsWith('[')) res.type('json');
            else if (head.startsWith('<')) res.type('html');
        } catch {}
    },
}));

const server = http.createServer(app);
realtime.attach(server);
server.listen(PORT, () => console.log(`Xylora running at http://localhost:${PORT}`));
