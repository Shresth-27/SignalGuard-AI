require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { marketRouter, MARKET_SERVICE_URL } = require('./routes/market');
const { analysisRouter } = require('./routes/analysis');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const HOST = process.env.HOST || '127.0.0.1';
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

app.use(
  cors({
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);
app.use(express.json());

/**
 * Probes the local Python market-data microservice without throwing on downtime.
 */
async function probeMarketService() {
  try {
    const response = await fetch(`${MARKET_SERVICE_URL}/health`, {
      signal: AbortSignal.timeout(2000),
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
  } catch {
    return {
      status: 'offline',
      url: MARKET_SERVICE_URL,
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
 * Health-check endpoint used to verify backend and market-service connectivity.
 */
app.get('/api/health', async (req, res) => {
  const marketService = await probeMarketService();
  res.status(200).json({
    status: 'ok',
    service: 'SignalGuard AI Backend',
    team: 'DEVNEXUS',
    hackathon: 'PromptWaves',
    phase: 'phase-9-system-diagnostics',
    port: PORT,
    host: HOST,
    nodeVersion: process.version,
    uptimeSeconds: Math.round(process.uptime()),
    marketService,
    timestamp: new Date().toISOString(),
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

app.listen(PORT, HOST, () => {
  console.log(`SignalGuard AI backend listening on http://${HOST}:${PORT}`);
});
