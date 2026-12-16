import { createServer } from 'node:http';
import { randomUUID, createHash } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Buffer } from 'node:buffer';
// eslint-disable-next-line import/no-unresolved -- generated from lib/exercise-data.ts by api:build
import { EXERCISES } from './catalog.mjs';
import { createMetrics } from './metrics.mjs';

const version = JSON.parse(readFileSync(new URL('./version.json', import.meta.url), 'utf8'));
const exercises = EXERCISES.map(exercise => ({
  id: createHash('sha256').update(exercise.nameEn).digest('hex').slice(0, 16), ...exercise,
}));
const exerciseIds = new Set(exercises.map(exercise => exercise.id));

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

async function readJson(request) {
  if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    throw new HttpError(415, 'Use Content-Type: application/json');
  }
  const chunks = [];
  let length = 0;
  await new Promise((resolve, reject) => {
    request.on('data', chunk => {
      length += chunk.length;
      if (length <= 65536) chunks.push(chunk);
    });
    request.once('end', resolve);
    request.once('error', reject);
  });
  if (length > 65536) throw new HttpError(413, 'Body exceeds 64 KiB');
  try { return JSON.parse(Buffer.concat(chunks).toString()); }
  catch { throw new HttpError(400, 'Invalid JSON'); }
}

function validateWorkout(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
    typeof body.title !== 'string' || !body.title.trim() || body.title.trim().length > 120 ||
    !Array.isArray(body.exercises) || body.exercises.length < 1 || body.exercises.length > 30) {
    throw new HttpError(400, 'Provide title (1–120 chars) and exercises (1–30 items)');
  }
  const items = body.exercises.map(item => {
    if (!item || !exerciseIds.has(item.exerciseId) || !Number.isInteger(item.sets) || item.sets < 1 || item.sets > 20 ||
      !Number.isInteger(item.reps) || item.reps < 1 || item.reps > 200 ||
      typeof item.weight !== 'number' || !Number.isFinite(item.weight) || item.weight < 0 || item.weight > 1000) {
      throw new HttpError(400, 'Invalid exerciseId, sets (1–20), reps (1–200) or weight (0–1000 kg)');
    }
    return { exerciseId: item.exerciseId, sets: item.sets, reps: item.reps, weight: item.weight };
  });
  return { title: body.title.trim(), exercises: items };
}

export function createApp({ databasePath = ':memory:', log = console.log } = {}) {
  if (databasePath !== ':memory:') mkdirSync(dirname(databasePath), { recursive: true });
  const db = new DatabaseSync(databasePath);
  db.exec(`PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS workouts (id TEXT PRIMARY KEY, title TEXT NOT NULL, exercises TEXT NOT NULL, created_at TEXT NOT NULL);`);
  const metrics = createMetrics();
  const server = createServer(async (request, response) => {
    const started = performance.now();
    const requestId = randomUUID();
    let path;
    try { path = new URL(request.url, 'http://localhost').pathname; }
    catch { path = '/__invalid_url__'; }
    const route = ['/health', '/exercises', '/workouts', '/metrics'].includes(path) ? path :
      /^\/workouts\/[a-f0-9-]{36}$/.test(path) ? '/workouts/:id' : 'unmatched';
    response.setHeader('X-Request-Id', requestId);
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Cache-Control', 'no-store');
    const json = (status, data) => {
      response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      response.end(JSON.stringify(data));
    };
    response.once('finish', () => {
      const seconds = (performance.now() - started) / 1000;
      if (route !== '/metrics') {
        metrics.observe(request.method, route, response.statusCode, seconds);
        log(JSON.stringify({ requestId, method: request.method, route, status: response.statusCode, durationMs: Math.round(seconds * 100000) / 100 }));
      }
    });
    try {
      if (request.method === 'GET' && path === '/health') {
        db.prepare('SELECT 1').get();
        return json(200, { status: 'ok', service: 'forge-api', ...version });
      }
      if (request.method === 'GET' && path === '/metrics') {
        response.writeHead(200, { 'Content-Type': 'text/plain; version=0.0.4; charset=utf-8' });
        return response.end(metrics.render());
      }
      if (request.method === 'GET' && path === '/exercises') return json(200, { items: exercises });
      if (request.method === 'GET' && path === '/workouts') {
        const items = db.prepare('SELECT * FROM workouts ORDER BY created_at DESC, id LIMIT 1000').all();
        return json(200, { items: items.map(row => ({ id: row.id, title: row.title, exercises: JSON.parse(row.exercises), createdAt: row.created_at })) });
      }
      if (request.method === 'POST' && path === '/workouts') {
        const data = validateWorkout(await readJson(request));
        if (db.prepare('SELECT COUNT(*) AS count FROM workouts').get().count >= 1000) throw new HttpError(409, 'Local demo limit: 1000 workouts. Delete an old workout first.');
        const workout = { id: randomUUID(), ...data, createdAt: new Date().toISOString() };
        db.prepare('INSERT INTO workouts VALUES (?, ?, ?, ?)').run(workout.id, workout.title, JSON.stringify(workout.exercises), workout.createdAt);
        response.setHeader('Location', `/workouts/${workout.id}`);
        return json(201, workout);
      }
      if (request.method === 'DELETE' && route === '/workouts/:id') {
        const result = db.prepare('DELETE FROM workouts WHERE id = ?').run(path.split('/')[2]);
        if (!result.changes) throw new HttpError(404, 'Workout not found');
        response.writeHead(204);
        return response.end();
      }
      throw new HttpError(404, 'Route not found');
    } catch (error) {
      const status = error instanceof HttpError ? error.status : path === '/health' ? 503 : 500;
      if (status >= 500) log(JSON.stringify({ level: 'error', requestId, message: 'Database or internal operation failed' }));
      json(status, { error: status >= 500 ? 'Service unavailable' : error.message, requestId });
    }
  });
  server.requestTimeout = 10000;
  server.headersTimeout = 10000;
  server.once('close', () => db.close());
  return server;
}
