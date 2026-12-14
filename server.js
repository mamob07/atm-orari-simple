const express = require('express');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
app.use(express.json());
const PORT = process.env.PORT || 4001;
const API_BASE = 'https://atm-proxy.matteomobilio.eu.org/arrivi/';

// In-memory cache with TTL (5 seconds)
const cache = new Map();
const CACHE_TTL = 5000; // 5 seconds

async function fetchWithCache(stopId) {
    const now = Date.now();
    const cached = cache.get(stopId);

    if (cached && (now - cached.timestamp) < CACHE_TTL) {
        console.log(`[CACHE HIT] ${stopId}`);
        return cached.data;
    }

    console.log(`[CACHE MISS] ${stopId} - fetching from ATM API`);
    try {
        const response = await fetch(API_BASE + stopId);
        const data = await response.json();
        cache.set(stopId, { data, timestamp: now });
        return data;
    } catch (e) {
        throw e;
    }
}

// API routes PRIMA di express.static
app.get('/api/arrivi/:stopId', async (req, res) => {
    try {
        const data = await fetchWithCache(req.params.stopId);
        res.json(data);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Batch endpoint: fetch multiple stops in one request
app.post('/api/arrivi/batch', async (req, res) => {
    try {
        const { stops } = req.body; // stops = array of stopIds
        if (!stops || !Array.isArray(stops)) {
            return res.status(400).json({ error: 'stops array required' });
        }

        // Fetch all stops in parallel (with cache)
        const results = await Promise.all(
            stops.map(stopId => fetchWithCache(stopId).then(data => ({ stopId, data })))
        );

        res.json(Object.fromEntries(results.map(r => [r.stopId, r.data])));
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Route per /full
app.get('/full', (req, res) => {
    res.sendFile(path.join(__dirname, 'full.html'));
});

// Poi i file statici
app.use(express.static(path.join(__dirname)));

app.listen(PORT, '0.0.0.0', () => {
    console.log('Server avviato su http://localhost:' + PORT);
});