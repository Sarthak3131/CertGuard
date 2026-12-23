import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { config } from './config.js';
import { createApp } from './app.js';
import { connect } from './utils/connect.js';

export const app = createApp();

export function startServer() {
  const server = app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
  });

  connect().catch((err) => console.warn('MongoDB not available:', err.message));
  return server;
}

const isMain = process.argv[1]
  && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  startServer();
}