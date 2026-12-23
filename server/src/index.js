import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import mongoose from 'mongoose';
import { config } from './config.js';
import { createApp } from './app.js';
import { connect } from './utils/connect.js';

export const app = createApp();

export function startServer() {
  const server = app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
  });

  connect().catch(() => {
    console.error('MongoDB connection failed; database routes are unavailable.');
  });

  const shutdown = () => {
    server.close(async () => {
      try {
        await mongoose.disconnect();
      } catch {
        console.error('MongoDB disconnect failed during shutdown.');
      }
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  return server;
}

const isMain = process.argv[1]
  && pathToFileURL(resolve(process.argv[1])).href === import.meta.url;

if (isMain) {
  startServer();
}