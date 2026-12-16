import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { writeFile, readFile, mkdir } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
const prometheus = process.env.PROMETHEUS_URL ?? 'http://127.0.0.1:9090';
const grafana = process.env.GRAFANA_URL ?? 'http://127.0.0.1:3000';
const password = process.env.GRAFANA_PASSWORD;
if (!password) throw new Error('GRAFANA_PASSWORD is required; read it from the local Grafana volume');
const evidence = process.env.EVIDENCE_DIR ?? 'evidence';
await mkdir(evidence, { recursive: true });
const headers = { Authorization: 'Basic ' + Buffer.from(`admin:${password}`).toString('base64') };
const query = async expr => {
  const response = await fetch(`${prometheus}/api/v1/query?query=${encodeURIComponent(expr)}`);
  assert.equal(response.status, 200);
  const result = await response.json();
  assert.equal(result.status, 'success');
  return result.data.result;
};
let ready = false;
let minimumRequests = 1;
try { minimumRequests = JSON.parse(await readFile(`${evidence}/load.json`, 'utf8')).completed; }
catch (error) { if (error.code !== 'ENOENT') throw error; }
for (let attempt = 0; attempt < 30; attempt++) {
  const result = await query('up{job="forge-api"}');
  const counts = await query('sum(forge_http_requests_total)');
  if (result.some(row => row.value[1] === '1') && counts.some(row => Number(row.value[1]) >= minimumRequests)) { ready = true; break; }
  await delay(2000);
}
assert.ok(ready, 'Prometheus must scrape Forge and observe completed load requests');
const response = await fetch(`${grafana}/api/dashboards/uid/forge-overview`, { headers });
assert.equal(response.status, 200);
const dashboard = await response.json();
assert.equal(dashboard.dashboard.panels.length, 6);
const panels = [];
for (const panel of dashboard.dashboard.panels) {
  const result = await query(panel.targets[0].expr);
  assert.ok(result.length > 0, `No series for ${panel.title}`);
  assert.ok(result.every(row => Number.isFinite(Number(row.value[1]))), `Non-numeric result for ${panel.title}`);
  panels.push({ title: panel.title, expression: panel.targets[0].expr, result });
}
const datasource = await fetch(`${grafana}/api/datasources/uid/forge-prometheus/health`, { headers });
assert.equal(datasource.status, 200);
assert.equal((await datasource.json()).status, 'OK');
await writeFile(`${evidence}/monitoring.json`, JSON.stringify({ checkedAt: new Date().toISOString(), panels, datasource: 'OK' }, null, 2) + '\n');
await writeFile(`${evidence}/dashboard.json`, JSON.stringify(dashboard.dashboard, null, 2) + '\n');
console.log('Monitoring passed: scrape UP, six populated panel queries, provisioned dashboard and datasource');
