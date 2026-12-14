const express = require('express');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 4001;
const API_BASE = 'https://atm-proxy.matteomobilio.eu.org/arrivi/';

// API routes PRIMA di express.static
app.get('/api/arrivi/:stopId', async (req, res) => {
    try {
        const response = await fetch(API_BASE + req.params.stopId);
        const data = await response.json();
        res.json(data);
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