import { createApp } from './app.mjs';
const port = Number(process.env.PORT ?? 8080);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
const server = createApp({ databasePath: process.env.DATABASE_PATH ?? './data/forge.sqlite' });
server.listen(port, process.env.HOST ?? '127.0.0.1', () => console.log(JSON.stringify({ event: 'listening', port })));
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => { server.closeAllConnections(); process.exit(1); }, 10000).unref();
  });
}
