import dns from 'node:dns';
import mongoose from 'mongoose';
import { getDatabaseConfig } from '../config.js';

mongoose.connection.on('error', () => {
  console.error('MongoDB connection error.');
});

export async function connect() {
  const { mongoUri, connectTimeoutMs, dnsServers } = getDatabaseConfig();
  if (dnsServers) {
    dns.setServers(dnsServers);
  }

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: connectTimeoutMs,
    connectTimeoutMS: connectTimeoutMs,
  });
  return mongoose.connection;
}