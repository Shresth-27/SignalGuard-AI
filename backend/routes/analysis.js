const express = require('express');
const crypto = require('crypto');

const {
  runMultiAgentDebate,
} = require('../services/geminiService');

const { MARKET_SERVICE_URL } = require('./market');

const router = express.Router();

let activeDebate = false;
let lastDebateAt = 0;

function isGnaniConfigured() {
  return Boolean(process.env.GNANI_API_KEY && process.env.GNANI_API_KEY.trim());
}

router.get('/analysis/status', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({
    status: 'ok',
    provider: 'Gnani AI',
    model: 'evon-v3.5',
    configured: isGnaniConfigured(),
    agents: [
      'Bull Agent',
      'Bear Agent',
      'Risk Officer',
      'Judge Agent',
    ],
  });
});

router.post('/analysis/debate', async (req, res) => {
  let acquired = false;

  try {
    const {
      symbol = '',
      eventTitle = '',
      eventType = '',
      horizon = '30D',
      notes = '',
    } = req.body || {};

    const cleanSymbol = String(symbol).trim().toUpperCase();
    const cleanTitle = String(eventTitle).trim();

    if (!/^[A-Z0-9&.-]{1,30}$/.test(cleanSymbol)) {
      return res.status(400).json({
        status: 'error',
        message: 'A valid equity symbol is required.',
      });
    }

    if (cleanTitle.length < 3 || cleanTitle.length > 200) {
      return res.status(400).json({
        status: 'error',
        message: 'Provide an event title of 3–200 characters.',
      });
    }

    if (!isGnaniConfigured()) {
      return res.status(503).json({
        status: 'error',
        code: 'GNANI_NOT_CONFIGURED',
        message: 'AI Service Not Configured.',
      });
    }

    // Basic protection against repeated API requests
    if (activeDebate || Date.now() - lastDebateAt < 30000) {
      return res.status(429).json({
        status: 'error',
        code: 'DEBATE_RATE_LIMIT',
        message: 'Please wait before starting another debate.',
      });
    }

    activeDebate = true;
    acquired = true;
    lastDebateAt = Date.now();

    const params = new URLSearchParams({
      symbol: cleanSymbol,
    });

    const response = await fetch(
      `${MARKET_SERVICE_URL}/market/evidence?${params}`,
      {
        signal: AbortSignal.timeout(30000),
      }
    );

    if (!response.ok) {
      return res.status(502).json({
        status: 'error',
        code: 'EVIDENCE_UNAVAILABLE',
        message: 'Unable to retrieve market evidence.',
      });
    }

    const evidence = await response.json();

    if (!evidence || evidence.status === 'error') {
      return res.status(502).json({
        status: 'error',
        code: 'EVIDENCE_UNAVAILABLE',
        message: 'Valid market evidence is unavailable.',
      });
    }

    const context = {
      symbol: cleanSymbol,
      eventTitle: cleanTitle,
      eventType: String(eventType).slice(0, 80),
      horizon: String(horizon).slice(0, 24),
      notes: String(notes).slice(0, 800),
      evidence,
    };

    const result = await runMultiAgentDebate(context);

    return res.json({
      ...result,
      runId: `AI-${crypto.randomUUID()}`,
      provider: 'Gnani AI',
      model: 'evon-v3.5',
      symbol: cleanSymbol,
      eventTitle: cleanTitle,
      eventType: context.eventType,
      horizon: context.horizon,
    });

  } catch (error) {
    console.error(
      '[Gnani Analysis Error]',
      error.code || error.name
    );

    return res.status(error.status || 500).json({
      status: 'error',
      code: error.code || 'ANALYSIS_FAILED',
      message: 'Research analysis could not be completed.',
    });

  } finally {
    if (acquired) {
      activeDebate = false;
    }
  }
});

module.exports = {
  analysisRouter: router,
};