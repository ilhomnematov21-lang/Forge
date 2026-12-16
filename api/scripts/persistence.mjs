import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
const base = process.env.BASE_URL ?? 'http://127.0.0.1:8080';
const folder = process.env.EVIDENCE_DIR ?? 'evidence';
const path = `${folder}/persistence.json`;
if (process.argv[2] === 'create') {
  const { items } = await (await fetch(base + '/exercises')).json();
  const response = await fetch(base + '/workouts', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Restart persistence check', exercises: [{ exerciseId: items[0].id, sets: 2, reps: 12, weight: 0 }] }),
  });
  assert.equal(response.status, 201);
  const workout = await response.json();
  await writeFile(path, JSON.stringify({ id: workout.id, createdAt: workout.createdAt }, null, 2));
} else if (process.argv[2] === 'verify') {
  const record = JSON.parse(await readFile(path, 'utf8'));
  let health;
  for (let attempt = 0; attempt < 30; attempt++) {
    try { health = await fetch(base + '/health'); if (health.ok) break; } catch { /* Wait for restart. */ }
    await delay(1000);
  }
  assert.ok(health?.ok, 'API must recover after restart');
  assert.ok((await (await fetch(base + '/workouts')).json()).items.some(item => item.id === record.id));
  assert.equal((await fetch(base + `/workouts/${record.id}`, { method: 'DELETE' })).status, 204);
  await writeFile(path, JSON.stringify({ ...record, verifiedAt: new Date().toISOString(), passed: true }, null, 2) + '\n');
  console.log('Workout persisted across container restart');
} else throw new Error('Use create or verify');
