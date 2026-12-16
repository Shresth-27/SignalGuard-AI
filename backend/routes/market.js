const express = require('express');
const crypto = require('crypto');

const router = express.Router();

const MARKET_SERVICE_URL = (
  process.env.MARKET_SERVICE_URL || 'http://127.0.0.1:8000'
).replace(/\/$/, '');

const REQUEST_TIMEOUT_MS = Number(process.env.MARKET_REQUEST_TIMEOUT_MS) || 40000;

/**
 * Proxies a GET request to the local Python market-data service with clean error mapping.
 */
async function callMarketService(pathWithQuery) {
  const targetUrl = `${MARKET_SERVICE_URL}${pathWithQuery}`;
  let response;
  try {
    response = await fetch(targetUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') {
      const timeoutErr = new Error('Market data service request timed out.');
      timeoutErr.status = 504;
      timeoutErr.code = 'MARKET_SERVICE_TIMEOUT';
      throw timeoutErr;
    }
    const downErr = new Error(
      `Python market-data service unavailable at ${MARKET_SERVICE_URL}.`
    );
    downErr.status = 503;
    downErr.code = 'MARKET_SERVICE_OFFLINE';
    throw downErr;
  }

  let body;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const detail = body?.detail;
    const message =
      (typeof detail === 'object' ? detail?.message : detail) ||
      body?.message ||
      `Upstream market service returned HTTP ${response.status}`;
    const code =
      (typeof detail === 'object' ? detail?.code : null) || 'MARKET_UPSTREAM_ERROR';
    const upstreamErr = new Error(message);
    upstreamErr.status = response.status;
    upstreamErr.code = code;
    throw upstreamErr;
  }

  return body;
}

function sendRouteError(res, err) {
  const status = err.status || 500;
  res.set('Cache-Control', 'no-store');
  res.status(status).json({
    status: 'error',
    code: err.code || 'INTERNAL_ERROR',
    message: err.message || 'Unexpected market gateway error',
  });
}

router.get('/market/search', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (!q) {
      return res.status(400).json({
        status: 'error',
        code: 'EMPTY_QUERY',
        message: "Query parameter 'q' is required.",
      });
    }
    const indianOnly = req.query.indian_only !== 'false';
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 20);
    const params = new URLSearchParams({
      q,
      indian_only: String(indianOnly),
      limit: String(limit),
    });
    const data = await callMarketService(`/market/search?${params.toString()}`);
    return res.status(200).json(data);
  } catch (err) {
    return sendRouteError(res, err);
  }
});

router.get('/market/history', async (req, res) => {
  try {
    const symbol = String(req.query.symbol || '').trim();
    if (!symbol) {
      return res.status(400).json({
        status: 'error',
        code: 'MISSING_SYMBOL',
        message: "Query parameter 'symbol' is required (e.g., RELIANCE.NS).",
      });
    }
    const period = String(req.query.period || '1mo');
    const interval = String(req.query.interval || '1d');
    const params = new URLSearchParams({ symbol, period, interval });
    const data = await callMarketService(`/market/history?${params.toString()}`);
    return res.status(200).json(data);
  } catch (err) {
    return sendRouteError(res, err);
  }
});

router.get('/market/volume', async (req, res) => {
  try {
    const symbol = String(req.query.symbol || '').trim();
    if (!symbol) {
      return res.status(400).json({
        status: 'error',
        code: 'MISSING_SYMBOL',
        message: "Query parameter 'symbol' is required (e.g., RELIANCE.NS).",
      });
    }
    const period = String(req.query.period || '1mo');
    const interval = String(req.query.interval || '1d');
    const params = new URLSearchParams({ symbol, period, interval });
    const history = await callMarketService(`/market/history?${params.toString()}`);

    const volumeSeries = (history.bars || []).map((bar) => ({
      timestamp: bar.timestamp,
      label: bar.label,
      volume: bar.volume,
      close: bar.close,
    }));

    return res.status(200).json({
      symbol: history.symbol,
      period: history.period,
      interval: history.interval,
      latestVolume: history.summary?.latestVolume ?? null,
      avgVolume20Bars: history.summary?.avgVolume20Bars ?? null,
      volumeZScore: history.summary?.volumeZScore ?? null,
      continuityCheck: history.summary?.continuityCheck ?? null,
      series: volumeSeries,
      metadata: history.metadata,
    });
  } catch (err) {
    return sendRouteError(res, err);
  }
});

router.get('/market/info', async (req, res) => {
  try {
    const symbol = String(req.query.symbol || '').trim();
    if (!symbol) {
      return res.status(400).json({
        status: 'error',
        code: 'MISSING_SYMBOL',
        message: "Query parameter 'symbol' is required.",
      });
    }
    const params = new URLSearchParams({ symbol });
    const data = await callMarketService(`/market/info?${params.toString()}`);
    return res.status(200).json(data);
  } catch (err) {
    return sendRouteError(res, err);
  }
});

router.get('/market/news', async (req, res) => {
  try {
    const symbol = String(req.query.symbol || '').trim();
    if (!symbol) {
      return res.status(400).json({
        status: 'error',
        code: 'MISSING_SYMBOL',
        message: "Query parameter 'symbol' is required.",
      });
    }
    const limit = Math.min(Math.max(Number(req.query.limit) || 8, 1), 20);
    const params = new URLSearchParams({ symbol, limit: String(limit) });
    const data = await callMarketService(`/market/news?${params.toString()}`);
    return res.status(200).json(data);
  } catch (err) {
    return sendRouteError(res, err);
  }
});

router.get('/evidence/retrieve', async (req, res) => {
  try {
    const symbol = String(req.query.symbol || '').trim();
    if (!symbol) {
      return res.status(400).json({
        status: 'error',
        code: 'MISSING_SYMBOL',
        message: "Query parameter 'symbol' is required.",
      });
    }
    const params = new URLSearchParams({ symbol });
    const data = await callMarketService(`/market/evidence?${params.toString()}`);
    return res.status(200).json(data);
  } catch (err) {
    return sendRouteError(res, err);
  }
});

router.post('/analysis/event-context', async (req, res) => {
  try {
    const {
      symbol = '',
      eventTitle = '',
      eventType = 'Macro / Sector Catalyst',
      horizon = '30D',
      notes = '',
    } = req.body || {};

    const cleanedSymbol = String(symbol).trim();
    const cleanedTitle = String(eventTitle).trim();
    if (!cleanedSymbol) {
      return res.status(400).json({
        status: 'error',
        code: 'MISSING_SYMBOL',
        message: 'A valid Indian equity symbol (e.g., RELIANCE.NS) is required.',
      });
    }
    if (cleanedTitle.length < 3) {
      return res.status(400).json({
        status: 'error',
        code: 'INVALID_EVENT',
        message: 'Provide a concise judge market event title (minimum 3 characters).',
      });
    }

    const params = new URLSearchParams({ symbol: cleanedSymbol });
    const evidencePacket = await callMarketService(
      `/market/evidence?${params.toString()}`
    );

    return res.status(200).json({
      runId: `CTX-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      submittedAt: new Date().toISOString(),
      eventInput: {
        symbol: evidencePacket.symbol,
        eventTitle: cleanedTitle,
        eventType: String(eventType).slice(0, 64),
        horizon: String(horizon).slice(0, 24),
        notes: String(notes).trim().slice(0, 800),
      },
      evidencePacket,
      geminiPipeline: {
        status: 'PHASE_3_QUEUED',
        agentsReady: ['Bull Agent', 'Bear Agent', 'Risk Officer', 'Judge Agent'],
        note: 'Grounded market evidence and judge event context assembled. Live LLM debate generation activates in Phase 3 once Gemini orchestration is wired.',
      },
    });
  } catch (err) {
    return sendRouteError(res, err);
  }
});

module.exports = {
  marketRouter: router,
  MARKET_SERVICE_URL,
};
