/**
 * End-to-End (E2E) Testing Script — Chatbot Akademika (Week 15)
 * Menguji alur utama aplikasi secara nyata melalui HTTP terhadap server yang berjalan.
 *
 * Cara pakai:
 *   npm start            (di terminal 1)
 *   npm run test:e2e     (di terminal 2)
 */

const TARGET = process.env.E2E_TARGET || 'http://localhost:3000';

const results = [];

async function runCase(name, fn) {
  const t0 = performance.now();
  try {
    const detail = await fn();
    const ms = Math.round(performance.now() - t0);
    results.push({ name, passed: true, ms, detail: detail || 'OK' });
    console.log(`  [PASS] ${name} (${ms}ms) - ${detail || 'OK'}`);
  } catch (err) {
    const ms = Math.round(performance.now() - t0);
    results.push({ name, passed: false, ms, detail: err.message });
    console.error(`  [FAIL] ${name} (${ms}ms) - ${err.message}`);
  }
}

async function httpReq(path, options = {}) {
  const res = await fetch(`${TARGET}${path}`, options);
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = null;
  }
  return { status: res.status, headers: res.headers, text, json };
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  console.log(`\n=== E2E TESTING CHATBOT AKADEMIKA (${TARGET}) ===\n`);

  await runCase('GET /health mengembalikan 200 OK & X-Request-Id', async () => {
    const r = await httpReq('/health');
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(r.json && r.json.status === 'ok', 'Body status bukan ok');
    assert(r.headers.get('x-request-id'), 'Header X-Request-Id tidak ditemukan');
    return `X-Request-Id=${r.headers.get('x-request-id')}`;
  });

  await runCase('GET /ready memverifikasi koneksi PostgreSQL (200 ready)', async () => {
    const r = await httpReq('/ready');
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(r.json && r.json.status === 'ready', 'Status readiness bukan ready');
    return `db=${r.json.dependencies.database}`;
  });

  await runCase('GET / merender halaman Beranda HTML (200)', async () => {
    const r = await httpReq('/');
    assert(r.status === 200, `Expected 200, got ${r.status}`);
    assert(r.text.includes('Chatbot Akademika'), 'HTML beranda tidak memuat judul aplikasi');
    return `HTML ${r.text.length} bytes`;
  });

  await runCase('GET /login dan GET /admin merender portal admin (200)', async () => {
    const loginRes = await httpReq('/login');
    const adminRes = await httpReq('/admin');
    assert(loginRes.status === 200 && adminRes.status === 200, 'Halaman login/admin gagal dimuat');
    return 'login=200, admin=200';
  });

  await runCase('GET /api/status mengembalikan status online (200)', async () => {
    const r = await httpReq('/api/status');
    assert(r.status === 200 && r.json && r.json.status === 'online', 'API status tidak online');
    return `uptime=${r.json.serverUptime}`;
  });

  const failed = results.filter((x) => !x.passed);
  console.log(`\n=== RINGKASAN E2E: ${results.length - failed.length}/${results.length} LULUS ===\n`);
  if (failed.length > 0) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[E2E FATAL]:', err.message);
  process.exit(1);
});
