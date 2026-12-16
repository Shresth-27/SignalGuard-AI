const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');

function startServer(handlerOrApp) {
  return new Promise((resolve) => {
    const server = http.createServer(handlerOrApp);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({
        server,
        url: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((r) => server.close(r)),
      });
    });
  });
}

test('backend health separation, CORS, market routes, and missing GNANI_API_KEY', async (t) => {
  let mockMarketOnline = true;
  let mockEvidenceCalls = 0;

  const mockMarket = await startServer((req, res) => {
    if (req.url === '/health') {
      if (!mockMarketOnline) {
        res.writeHead(503, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'down' }));
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          status: 'ok',
          pythonVersion: '3.14.10',
          yfinanceVersion: '1.8.0',
          isDelayed: true,
          marketStatus: { exchangeGroup: 'NSE/BSE', state: 'CLOSED' },
        })
      );
      return;
    }

    if (req.url.startsWith('/market/history')) {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(
        JSON.stringify({
          symbol: 'RELIANCE.NS',
          period: '1mo',
          interval: '1d',
          bars: [{ timestamp: '2026-12-15', close: 1300, volume: 1000 }],
          summary: { latestClose: 1300 },
        })
      );
      return;
    }

    if (req.url.startsWith('/market/evidence')) {
      mockEvidenceCalls += 1;
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ symbol: 'RELIANCE.NS', evidenceCount: 1, items: [] }));
      return;
    }

    res.writeHead(404);
    res.end();
  });

  const prevMarketUrl = process.env.MARKET_SERVICE_URL;
  const prevCors = process.env.CORS_ORIGIN;
  const prevGnani = process.env.GNANI_API_KEY;

  process.env.MARKET_SERVICE_URL = mockMarket.url;
  process.env.CORS_ORIGIN =
    'http://localhost:5173, https://signalguard-ai-nu.vercel.app/, https://signalguard.netlify.app';
  delete process.env.GNANI_API_KEY;

  delete require.cache[require.resolve('../routes/market')];
  delete require.cache[require.resolve('../routes/analysis')];
  delete require.cache[require.resolve('../server')];

  const { app, parseCorsOrigins } = require('../server');
  const backend = await startServer(app);

  t.after(async () => {
    await backend.close();
    await mockMarket.close();
    if (prevMarketUrl === undefined) delete process.env.MARKET_SERVICE_URL;
    else process.env.MARKET_SERVICE_URL = prevMarketUrl;
    if (prevCors === undefined) delete process.env.CORS_ORIGIN;
    else process.env.CORS_ORIGIN = prevCors;
    if (prevGnani === undefined) delete process.env.GNANI_API_KEY;
    else process.env.GNANI_API_KEY = prevGnani;
  });

  await t.test('parseCorsOrigins normalizes comma-separated origins', () => {
    assert.deepEqual(
      parseCorsOrigins('https://a.vercel.app/, https://b.netlify.app '),
      ['https://a.vercel.app', 'https://b.netlify.app']
    );
  });

  await t.test('CORS allows configured Vercel and Netlify origins', async () => {
    const netlifyRes = await fetch(`${backend.url}/api/health/live`, {
      headers: { Origin: 'https://signalguard.netlify.app' },
    });
    assert.equal(
      netlifyRes.headers.get('access-control-allow-origin'),
      'https://signalguard.netlify.app'
    );

    const vercelRes = await fetch(`${backend.url}/api/health/live`, {
      headers: { Origin: 'https://signalguard-ai-nu.vercel.app' },
    });
    assert.equal(
      vercelRes.headers.get('access-control-allow-origin'),
      'https://signalguard-ai-nu.vercel.app'
    );

    const blockedRes = await fetch(`${backend.url}/api/health/live`, {
      headers: { Origin: 'https://evil.example.com' },
    });
    assert.equal(blockedRes.headers.get('access-control-allow-origin'), null);
  });

  await t.test('Express liveness succeeds independently even when market-service is down', async () => {
    mockMarketOnline = false;
    const liveRes = await fetch(`${backend.url}/api/health/live`);
    assert.equal(liveRes.status, 200);
    assert.equal(liveRes.headers.get('cache-control'), 'no-store');
    const liveJson = await liveRes.json();
    assert.equal(liveJson.status, 'ok');
    assert.equal(liveJson.marketService, undefined);

    const marketHealthRes = await fetch(`${backend.url}/api/health/market`);
    assert.equal(marketHealthRes.status, 200);
    assert.equal(marketHealthRes.headers.get('cache-control'), 'no-store');
    const marketHealthJson = await marketHealthRes.json();
    assert.equal(marketHealthJson.status, 'degraded');
    assert.equal(marketHealthJson.marketService.status, 'degraded');
  });

  await t.test('Market readiness recovers to online when market-service becomes ready', async () => {
    mockMarketOnline = true;
    const res = await fetch(`${backend.url}/api/health/market`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.status, 'ok');
    assert.equal(json.marketService.status, 'online');
  });

  await t.test('Missing or blank GNANI_API_KEY reports configured:false and blocks debate without AI calls', async () => {
    process.env.GNANI_API_KEY = '   ';
    const statusRes = await fetch(`${backend.url}/api/analysis/status`);
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.headers.get('cache-control'), 'no-store');
    const statusJson = await statusRes.json();
    assert.equal(statusJson.provider, 'Gnani AI');
    assert.equal(statusJson.configured, false);

    const callsBefore = mockEvidenceCalls;
    const debateRes = await fetch(`${backend.url}/api/analysis/debate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        symbol: 'RELIANCE.NS',
        eventTitle: 'Quarterly results review',
      }),
    });
    assert.equal(debateRes.status, 503);
    const debateJson = await debateRes.json();
    assert.equal(debateJson.code, 'GNANI_NOT_CONFIGURED');
    assert.equal(mockEvidenceCalls, callsBefore);
    delete process.env.GNANI_API_KEY;
  });

  await t.test('Market data endpoints work normally without GNANI_API_KEY', async () => {
    const res = await fetch(`${backend.url}/api/market/history?symbol=RELIANCE.NS`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.symbol, 'RELIANCE.NS');
  });
});
