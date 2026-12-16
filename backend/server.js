require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { marketRouter, MARKET_SERVICE_URL } = require('./routes/market');
const { analysisRouter } = require('./routes/analysis');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || '0.0.0.0';
const MARKET_PROBE_TIMEOUT_MS = Number(process.env.MARKET_PROBE_TIMEOUT_MS) || 10000;

function normalizeOrigin(origin) {
  return String(origin || '').trim().replace(/\/+$/, '');
}

function parseCorsOrigins(rawOrigin) {
  if (!rawOrigin || !String(rawOrigin).trim()) {
    return ['http://localhost:5173', 'http://127.0.0.1:5173'];
  }
  return String(rawOrigin)
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
}

const allowedCorsOrigins = parseCorsOrigins(process.env.CORS_ORIGIN);

app.use(
  cors({
    origin(requestOrigin, callback) {
      if (!requestOrigin) {
        return callback(null, true);
      }
      if (allowedCorsOrigins.includes('*')) {
        return callback(null, true);
      }
      const normalized = normalizeOrigin(requestOrigin);
      return callback(null, allowedCorsOrigins.includes(normalized));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);
app.use(express.json());

/**
 * Builds Express gateway liveness metadata without probing upstream dependencies.
 */
function buildExpressHealthPayload() {
  return {
    status: 'ok',
    service: 'SignalGuard AI Backend',
    team: 'DEVNEXUS',
    hackathon: 'PromptWaves',
    phase: 'phase-9-system-diagnostics',
    port: PORT,
    host: HOST,
    nodeVersion: process.version,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  };
}

/**
 * Probes the Python market-data microservice without throwing on downtime.
 */
async function probeMarketService(timeoutMs = MARKET_PROBE_TIMEOUT_MS) {
  try {
    const response = await fetch(`${MARKET_SERVICE_URL}/health`, {
      headers: { 'Cache-Control': 'no-cache' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) {
      return {
        status: 'degraded',
        url: MARKET_SERVICE_URL,
        httpStatus: response.status,
      };
    }
    const data = await response.json();
    return {
      status: 'online',
      url: MARKET_SERVICE_URL,
      pythonVersion: data.pythonVersion,
      yfinanceVersion: data.yfinanceVersion,
      isDelayed: data.isDelayed,
      marketStatus: data.marketStatus,
    };
  } catch (err) {
    return {
      status: 'offline',
      url: MARKET_SERVICE_URL,
      code: err?.name === 'TimeoutError' || err?.name === 'AbortError'
        ? 'MARKET_HEALTH_TIMEOUT'
        : 'MARKET_SERVICE_UNREACHABLE',
      message: 'Python market-data service not reachable',
    };
  }
}

/**
 * Root service metadata endpoint.
 */
app.get('/', (req, res) => {
  res.status(200).json({
    name: 'SignalGuard AI API',
    team: 'DEVNEXUS',
    hackathon: 'PromptWaves',
    phase: 'phase-3-ai-integration',
    healthEndpoint: '/api/health',
  });
});

/**
 * Fast Express gateway liveness endpoint (independent of market-service and Gnani AI).
 */
app.get('/api/health/live', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.status(200).json(buildExpressHealthPayload());
});

/**
 * Dedicated Python market-data readiness endpoint.
 */
app.get('/api/health/market', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const marketService = await probeMarketService();
  res.status(200).json({
    status: marketService.status === 'online' ? 'ok' : 'degraded',
    marketService,
    timestamp: new Date().toISOString(),
  });
});

/**
 * Health-check endpoint used to verify backend and market-service connectivity.
 */
app.get('/api/health', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const marketService = await probeMarketService();
  res.status(200).json({
    ...buildExpressHealthPayload(),
    marketService,
  });
});

app.use('/api', marketRouter);
app.use('/api', analysisRouter);

app.use((req, res) => {
  res.status(404).json({
    status: 'error',
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

app.use((err, req, res, next) => {
  console.error('[Server Error]', err);
  res.status(err.status || 500).json({
    status: 'error',
    message: err.message || 'Internal server error',
  });
});

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`SignalGuard AI backend listening on http://${HOST}:${PORT}`);
  });
}

module.exports = {
  app,
  probeMarketService,
  parseCorsOrigins,
  MARKET_PROBE_TIMEOUT_MS,
};
