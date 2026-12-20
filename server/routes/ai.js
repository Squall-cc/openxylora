// im too lazy

const express = require('express');
const { AI_MODELS, AI_DEFAULT_MODEL } = require('../config');

const router = express.Router();

router.get('/status', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ available: true, model: AI_DEFAULT_MODEL, provider: 'xylora', models: AI_MODELS });
});

router.post('/chat', (req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' });
    res.end(`data: ${JSON.stringify({ text: 'doesnt work' })}\n\n`);
});

router.post('/image', (req, res) => {
    res.status(501).json({ error: 'doesnt work' });
});

module.exports = router;
