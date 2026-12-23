import { afterAll, describe, test, expect } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../app.js';

const app = createApp();
const originalReadyState = mongoose.connection.readyState;

describe('GET /api/health', () => {
  test('returns OK without starting a server or connecting to MongoDB', async () => {
    mongoose.connection.readyState = 0;
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body).toHaveProperty('status', 'OK');
    expect(response.body.timestamp).toBeTypeOf('string');
  });

  test('reports database readiness separately from health', async () => {
    mongoose.connection.readyState = 0;
    const response = await request(app).get('/api/ready');
    expect(response.status).toBe(503);
    expect(response.body).toMatchObject({ status: 'NOT_READY', database: 'disconnected' });
  });

  test('reports ready only when MongoDB is connected', async () => {
    mongoose.connection.readyState = 1;
    const response = await request(app).get('/api/ready');
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'READY', database: 'connected' });
  });

  test('does not run database routes while MongoDB is disconnected', async () => {
    mongoose.connection.readyState = 0;
    const response = await request(app).get('/api/domains');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ error: 'Database is not ready.' });
  });

  test('returns a JSON 404 for unknown paths', async () => {
    const response = await request(app).get('/api/missing');
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Not Found' });
  });

  test('reports malformed JSON as a client error', async () => {
    const response = await request(app)
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{');
    expect(response.status).toBe(400);
    expect(response.body.error).toBeTruthy();
  });
});

afterAll(() => {
  mongoose.connection.readyState = originalReadyState;
});
