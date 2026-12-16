import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
// eslint-disable-next-line import/no-unresolved -- api:test builds this module before running tests
import { createApp } from '../dist/app.mjs';

async function fixture(t, databasePath) {
  const server = createApp({ databasePath, log: () => {} });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const close = () => new Promise(resolve => server.close(resolve));
  t.after(close);
  const base = `http://127.0.0.1:${server.address().port}`;
  return { get: (path, init) => fetch(base + path, init), close };
}
const post = body => ({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
async function validWorkout(api) {
  const { items } = await (await api.get('/exercises')).json();
  return { title: 'Тренировка A', exercises: [{ exerciseId: items[0].id, sets: 3, reps: 10, weight: 20 }] };
}

test('health identifies service and source revision', async t => {
  const api = await fixture(t);
  const response = await api.get('/health');
  assert.equal(response.status, 200);
  assert.ok(response.headers.get('x-request-id'));
  const health = await response.json();
  assert.equal(health.status, 'ok');
  assert.equal(health.service, 'forge-api');
  assert.ok(health.version && health.revision);
});
test('API exposes the shared Forge catalog with unique stable IDs', async t => {
  const api = await fixture(t);
  const { items } = await (await api.get('/exercises')).json();
  assert.ok(items.length > 10);
  assert.equal(new Set(items.map(item => item.id)).size, items.length);
  assert.ok(items.some(item => item.nameEn === 'Barbell Bench Press'));
});
test('create, list and delete workout', async t => {
  const api = await fixture(t);
  const payload = await validWorkout(api);
  const response = await api.get('/workouts', post(payload));
  assert.equal(response.status, 201);
  const created = await response.json();
  assert.equal(response.headers.get('location'), `/workouts/${created.id}`);
  assert.deepEqual((await (await api.get('/workouts')).json()).items, [created]);
  assert.equal((await api.get(`/workouts/${created.id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await api.get(`/workouts/${created.id}`, { method: 'DELETE' })).status, 404);
  assert.deepEqual((await (await api.get('/workouts')).json()).items, []);
});
test('SQLite persists workouts after process recreation', async t => {
  const folder = await mkdtemp(join(tmpdir(), 'forge-'));
  const path = join(folder, 'forge.sqlite');
  const first = await fixture(t, path);
  const created = await (await first.get('/workouts', post(await validWorkout(first)))).json();
  await first.close();
  const second = await fixture(t, path);
  t.after(() => rm(folder, { recursive: true, force: true }));
  assert.equal((await (await second.get('/workouts')).json()).items[0].id, created.id);
});
test('invalid input, unknown exercise and invalid numeric ranges are rejected', async t => {
  const api = await fixture(t);
  for (const body of [null, [], {}, { title: '   ', exercises: [] },
    { title: 'x', exercises: [{ exerciseId: 'missing', sets: 3, reps: 10, weight: 20 }] }]) {
    assert.equal((await api.get('/workouts', post(body))).status, 400);
  }
  const body = await validWorkout(api);
  for (const [key, value] of [['sets', 0], ['reps', 201], ['weight', -1], ['weight', '20']]) {
    const invalid = structuredClone(body); invalid.exercises[0][key] = value;
    assert.equal((await api.get('/workouts', post(invalid))).status, 400);
  }
  assert.equal((await api.get('/workouts', post({ ...body, title: 'x'.repeat(121) }))).status, 400);
});
test('malformed, oversized and non-JSON bodies return meaningful statuses', async t => {
  const api = await fixture(t);
  assert.equal((await api.get('/workouts', { ...post({}), body: '{' })).status, 400);
  assert.equal((await api.get('/workouts', { ...post({}), body: 'x'.repeat(65537) })).status, 413);
  assert.equal((await api.get('/workouts', { method: 'POST', body: '{}' })).status, 415);
});
test('SQL-like text is stored as data', async t => {
  const api = await fixture(t);
  const body = await validWorkout(api);
  body.title = "'); DROP TABLE workouts; --";
  assert.equal((await api.get('/workouts', post(body))).status, 201);
  assert.equal((await (await api.get('/workouts')).json()).items[0].title, body.title);
});
test('metrics count statuses, use cumulative buckets and avoid ID cardinality', async t => {
  const api = await fixture(t);
  await api.get('/health');
  await api.get('/private-user-input');
  await api.get('/workouts/00000000-0000-0000-0000-000000000000', { method: 'DELETE' });
  const metrics = await (await api.get('/metrics')).text();
  assert.match(metrics, /forge_http_requests_total\{method="GET",route="\/health",status="200"\} 1/);
  assert.match(metrics, /route="unmatched",status="404"/);
  assert.match(metrics, /route="\/workouts\/:id",status="404"/);
  assert.match(metrics, /le="\+Inf"\} 1/);
  assert.doesNotMatch(metrics, /private-user-input|"00000000|route="\/metrics"/);
  assert.equal(await (await api.get('/metrics')).text().then(text => text.split('forge_process_uptime_seconds')[0]), metrics.split('forge_process_uptime_seconds')[0]);
});
test('unknown HTTP routes and methods do not mutate data', async t => {
  const api = await fixture(t);
  assert.equal((await api.get('/unknown')).status, 404);
  assert.equal((await api.get('/workouts', { method: 'PUT' })).status, 404);
  assert.deepEqual((await (await api.get('/workouts')).json()).items, []);
});
