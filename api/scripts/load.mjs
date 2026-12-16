import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
const base = process.env.BASE_URL ?? 'http://127.0.0.1:8080';
const rps = Number(process.env.LOAD_RPS ?? 20);
const duration = Number(process.env.LOAD_SECONDS ?? 30);
if (!Number.isInteger(rps) || rps < 1 || rps > 200 || !Number.isInteger(duration) || duration < 1 || duration > 600) {
  throw new Error('LOAD_RPS: integer 1–200; LOAD_SECONDS: integer 1–600');
}
const evidence = process.env.EVIDENCE_DIR ?? 'evidence';
await mkdir(evidence, { recursive: true });
const startedAt = new Date().toISOString();
const started = performance.now();
const rows = [];
let inFlight = 0;
let peakInFlight = 0;
let dropped = 0;
const pending = [];
for (let index = 0; index < rps * duration; index++) {
  await delay(Math.max(0, started + index * 1000 / rps - performance.now()));
  // Open-loop pacing with bounded concurrency, so a slow server cannot exhaust the client.
  if (inFlight >= 100) { dropped++; continue; }
  const path = index % 20 === 0 ? '/not-found' : index % 5 === 0 ? '/health' : '/exercises';
  const expected = path === '/not-found' ? 404 : 200;
  pending.push((async () => {
    inFlight++; peakInFlight = Math.max(peakInFlight, inFlight);
    const start = performance.now();
    let status = 0;
    try { const response = await fetch(base + path, { signal: AbortSignal.timeout(5000) }); await response.arrayBuffer(); status = response.status; }
    catch { /* Network failures remain status 0 and fail the run. */ }
    finally { inFlight--; }
    rows.push({ index, path, status, expected, latencyMs: performance.now() - start });
  })());
}
await Promise.all(pending);
const elapsedSeconds = (performance.now() - started) / 1000;
const latencies = rows.map(row => row.latencyMs).sort((a, b) => a - b);
const percentile = p => latencies[Math.max(0, Math.ceil(latencies.length * p) - 1)] ?? 0;
const unexpected = rows.filter(row => row.status !== row.expected).length;
const result = {
  startedAt, base, configuredRps: rps, configuredSeconds: duration, elapsedSeconds,
  scheduled: rps * duration, completed: rows.length, dropped, peakInFlight,
  achievedRps: rows.length / elapsedSeconds, unexpected, expected404: rows.filter(row => row.status === 404 && row.expected === 404).length,
  p50Ms: percentile(0.5), p95Ms: percentile(0.95), p99Ms: percentile(0.99), maxMs: percentile(1),
  thresholds: { unexpected: 0, dropped: 0, p95Ms: 1000 },
};
result.passed = unexpected === 0 && dropped === 0 && result.p95Ms < 1000;
await writeFile(`${evidence}/load.json`, JSON.stringify(result, null, 2) + '\n');
await writeFile(`${evidence}/load.csv`, 'index,path,status,expected,latencyMs\n' + rows.sort((a, b) => a.index - b.index).map(row => `${row.index},${row.path},${row.status},${row.expected},${row.latencyMs.toFixed(3)}`).join('\n') + '\n');
await writeFile(`${evidence}/LOAD_REPORT.md`, `# Forge load result\n\nStarted: ${startedAt}\n\nScenario: 80% GET /exercises, 15% GET /health, 5% intentional GET /not-found (404 expected).\n\n| Metric | Value |\n|---|---:|\n| Configured rate | ${rps} requests/s |\n| Duration | ${duration} s |\n| Completed / scheduled | ${rows.length} / ${rps * duration} |\n| Achieved rate | ${result.achievedRps.toFixed(2)} requests/s |\n| Unexpected responses | ${unexpected} |\n| Dropped requests | ${dropped} |\n| Expected 404 | ${result.expected404} |\n| p50 / p95 / p99 | ${result.p50Ms.toFixed(2)} / ${result.p95Ms.toFixed(2)} / ${result.p99Ms.toFixed(2)} ms |\n| Result | ${result.passed ? 'PASS' : 'FAIL'} |\n\nAcceptance: zero unexpected responses and dropped requests, p95 < 1000 ms. This is a basic local demonstration, not production capacity certification.\n`);
console.log(JSON.stringify(result, null, 2));
if (!result.passed) process.exitCode = 1;
