const express = require('express');
const crypto = require('crypto');

const {
  runMultiAgentDebate,
} = require('../services/geminiService');

const { MARKET_SERVICE_URL } = require('./market');

const router = express.Router();

router.get('/analysis/status', (req, res) => {
  res.json({
    status: 'ok',
    provider: 'Google Gemini',
    configured: Boolean(process.env.GEMINI_API_KEY),
    agents: [
      'Bull Agent',
      'Bear Agent',
      'Risk Officer',
      'Judge Agent',
    ],
  });
});

router.post('/analysis/debate', async (req, res) => {
  try {
    const {
      symbol = '',
      eventTitle = '',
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

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        status: 'error',
        code: 'GEMINI_NOT_CONFIGURED',
        message: 'Authorized Gemini API access is pending.',
      });
    }

    const params = new URLSearchParams({
      symbol: cleanSymbol,
    });

    const response = await fetch(
      `${MARKET_SERVICE_URL}/market/evidence?${params}`,
      {
        signal: AbortSignal.timeout(15000),
      }
    );

    if (!response.ok) {
      return res.status(502).json({
        status: 'error',
        message: 'Unable to retrieve market evidence.',
      });
    }

    const evidence = await response.json();

    const context = {
      symbol: cleanSymbol,
      eventTitle: cleanTitle,
      horizon: String(horizon).slice(0, 24),
      notes: String(notes).slice(0, 800),
      evidence,
    };

    const result = await runMultiAgentDebate(context);

    return res.json({
      ...result,
      runId: `AI-${crypto.randomUUID()}`,
      symbol: cleanSymbol,
      eventTitle: cleanTitle,
      horizon: context.horizon,
    });

  } catch (error) {
    console.error('[Analysis Error]', error.code || error.name);

    return res.status(error.status || 500).json({
      status: 'error',
      code: error.code || 'ANALYSIS_FAILED',
      message: 'Research analysis could not be completed.',
    });
  }
});

module.exports = {
  analysisRouter: router,
};