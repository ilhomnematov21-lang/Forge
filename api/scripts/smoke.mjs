import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
const base = process.env.BASE_URL ?? 'http://127.0.0.1:8080';
const evidence = process.env.EVIDENCE_DIR ?? 'evidence';
await mkdir(evidence, { recursive: true });
const health = await (await fetch(base + '/health')).json();
assert.equal(health.status, 'ok');
if (process.env.VCS_REF) assert.equal(health.revision, process.env.VCS_REF);
const { items } = await (await fetch(base + '/exercises')).json();
assert.ok(items.length > 10);
const response = await fetch(base + '/workouts', {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: 'DevOps smoke', exercises: [{ exerciseId: items[0].id, sets: 3, reps: 10, weight: 20 }] }),
});
assert.equal(response.status, 201);
const workout = await response.json();
try {
  assert.ok((await (await fetch(base + '/workouts')).json()).items.some(item => item.id === workout.id));
} finally {
  assert.equal((await fetch(base + `/workouts/${workout.id}`, { method: 'DELETE' })).status, 204);
}
assert.equal((await fetch(base + '/not-found')).status, 404);
const metrics = await (await fetch(base + '/metrics')).text();
assert.match(metrics, /forge_http_requests_total/);
await writeFile(`${evidence}/health.json`, JSON.stringify(health, null, 2) + '\n');
await writeFile(`${evidence}/metrics.prom`, metrics);
await writeFile(`${evidence}/smoke.json`, JSON.stringify({ checkedAt: new Date().toISOString(), health, catalogSize: items.length, crud: 'passed', expected404: 'passed' }, null, 2) + '\n');
console.log(`Smoke passed: ${items.length} exercises, CRUD, health, metrics, expected 404`);
