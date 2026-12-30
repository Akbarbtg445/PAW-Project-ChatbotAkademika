/**
 * HTTP Load Testing Script — Chatbot Akademika (Week 15)
 * Mengirim banyak HTTP request secara concurrent terhadap server aplikasi yang berjalan
 * untuk mengukur latency (p50, p95, p99), throughput (RPS), dan distribusi HTTP status.
 *
 * Contoh pemakaian:
 *   node scripts/load-test.js --requests=200 --concurrency=20 --target=http://localhost:3000
 */

const fs = require('fs');
const http = require('http');
const https = require('https');
const { calculatePercentile } = require('../services/metrics.service');

function parseCliArgs(argv) {
  const config = {
    target: 'http://localhost:3000',
    requests: 200,
    concurrency: 20,
    timeout: 5000,
    endpoints: ['/health', '/', '/api/status'],
    jsonOut: null
  };

  for (const arg of argv) {
    if (arg.startsWith('--target=')) config.target = arg.slice('--target='.length).replace(/\/$/, '');
    else if (arg.startsWith('--requests=')) config.requests = Math.max(1, Number(arg.slice('--requests='.length)) || 200);
    else if (arg.startsWith('--concurrency=')) config.concurrency = Math.max(1, Number(arg.slice('--concurrency='.length)) || 20);
    else if (arg.startsWith('--timeout=')) config.timeout = Math.max(500, Number(arg.slice('--timeout='.length)) || 5000);
    else if (arg.startsWith('--endpoints=')) {
      config.endpoints = arg.slice('--endpoints='.length).split(',').map((e) => e.trim()).filter(Boolean);
    } else if (arg.startsWith('--json-out=')) {
      config.jsonOut = arg.slice('--json-out='.length).trim() || null;
    }
  }

  return config;
}

function sendSingleRequest(urlStr, timeoutMs) {
  return new Promise((resolve) => {
    const start = performance.now();
    const parsed = new URL(urlStr);
    const client = parsed.protocol === 'https:' ? https : http;

    const req = client.get(parsed, { timeout: timeoutMs }, (res) => {
      res.resume();
      res.on('end', () => {
        resolve({
          status: res.statusCode,
          durationMs: performance.now() - start,
          errorType: null
        });
      });
    });

    req.on('timeout', () => {
      req.destroy();
      resolve({
        status: 0,
        durationMs: performance.now() - start,
        errorType: 'timeout'
      });
    });

    req.on('error', () => {
      resolve({
        status: 0,
        durationMs: performance.now() - start,
        errorType: 'network_error'
      });
    });
  });
}

async function runEndpointLoadTest(target, endpoint, totalRequests, concurrency, timeoutMs) {
  const fullUrl = `${target}${endpoint}`;
  const durations = [];
  const statusCounts = {};
  let timeouts = 0;
  let networkErrors = 0;
  let nextIndex = 0;

  const startedAt = performance.now();

  async function worker() {
    while (true) {
      const current = nextIndex;
      nextIndex += 1;
      if (current >= totalRequests) break;

      const result = await sendSingleRequest(fullUrl, timeoutMs);
      durations.push(result.durationMs);

      if (result.errorType === 'timeout') {
        timeouts += 1;
      } else if (result.errorType === 'network_error') {
        networkErrors += 1;
      } else {
        const key = String(result.status);
        statusCounts[key] = (statusCounts[key] || 0) + 1;
      }
    }
  }

  const workerCount = Math.min(concurrency, totalRequests);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  const elapsedSec = Math.max(0.001, (performance.now() - startedAt) / 1000);
  const rps = Number((totalRequests / elapsedSec).toFixed(2));

  return {
    endpoint,
    totalRequests,
    concurrency: workerCount,
    elapsedSec: Number(elapsedSec.toFixed(3)),
    p50: calculatePercentile(durations, 50),
    p95: calculatePercentile(durations, 95),
    p99: calculatePercentile(durations, 99),
    rps,
    statusCounts,
    timeouts,
    networkErrors
  };
}

function formatStatusSummary(row) {
  const parts = Object.entries(row.statusCounts)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([code, count]) => `${code}: ${count}`);
  if (row.timeouts > 0) parts.push(`timeout: ${row.timeouts}`);
  if (row.networkErrors > 0) parts.push(`error: ${row.networkErrors}`);
  return parts.join(', ') || '-';
}

async function main() {
  const config = parseCliArgs(process.argv.slice(2));
  console.log('\n=== HTTP LOAD TESTING — CHATBOT AKADEMIKA (WEEK 15) ===');
  console.log(`Target      : ${config.target}`);
  console.log(`Requests    : ${config.requests} per endpoint`);
  console.log(`Concurrency : ${config.concurrency}`);
  console.log(`Endpoints   : ${config.endpoints.join(', ')}\n`);

  const summaryRows = [];
  for (const ep of config.endpoints) {
    const row = await runEndpointLoadTest(
      config.target,
      ep,
      config.requests,
      config.concurrency,
      config.timeout
    );
    summaryRows.push(row);
  }

  console.table(
    summaryRows.map((r) => ({
      Endpoint: r.endpoint,
      p50: `${r.p50} ms`,
      p95: `${r.p95} ms`,
      p99: `${r.p99} ms`,
      RPS: r.rps,
      'HTTP Status': formatStatusSummary(r)
    }))
  );

  if (config.jsonOut) {
    fs.writeFileSync(
      config.jsonOut,
      JSON.stringify({ config, timestamp: new Date().toISOString(), results: summaryRows }, null, 2)
    );
    console.log(`Laporan JSON disimpan ke: ${config.jsonOut}`);
  }
}

if (require.main === module) {
  main().catch((err) => {
    console.error('[LOAD TEST FATAL]:', err.message);
    process.exit(1);
  });
}

module.exports = {
  parseCliArgs,
  sendSingleRequest,
  runEndpointLoadTest,
  formatStatusSummary
};
