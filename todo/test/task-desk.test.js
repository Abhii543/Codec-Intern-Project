import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';
import { MongoClient } from 'mongodb';
import { createApp } from '../server/app.js';
import { createTasksModel } from '../server/models/tasks.js';
import { createUsersModel } from '../server/models/users.js';
import { hashPassword, verifyPassword } from '../server/session.js';
import { validateCredentials, validateListQuery, validateTask } from '../server/validation.js';

test('React runtime can load the browser renderer', async () => {
  const { createRoot } = await import('react-dom/client');
  assert.equal(typeof createRoot, 'function');
});

test('task validation trims text, checks dates and limits updates to public fields', () => {
  assert.deepEqual(validateTask({ title: '  Finish report  ', dueDate: '2028-02-29' }, true), {
    title: 'Finish report', dueDate: '2028-02-29',
  });
  for (const body of [{ status: 'done' }, { title: '  ' }, { dueDate: '2026-02-29' }, { owner: 'user-2' }, {}]) {
    assert.throws(() => validateTask(body), { code: 'VALIDATION_ERROR' });
  }
});

test('list validation accepts supported status and order with bounded numeric paging', () => {
  assert.deepEqual(validateListQuery({ page: '2', limit: '5', status: 'in-progress', sort: 'title' }), {
    page: 2, limit: 5, status: 'in-progress', sort: 'title',
  });
  for (const query of [{ page: '0' }, { limit: '51' }, { page: ['1', '2'] }, { sort: 'owner' }]) {
    assert.throws(() => validateListQuery(query), { code: 'VALIDATION_ERROR' });
  }
});

test('credentials normalize email and use a unique salt for each password hash', async () => {
  const password = 'quality work takes care';
  const normalized = validateCredentials({ name: ' Reviewer ', email: 'reviewer@Example.com ', password }, true);
  assert.equal(normalized.name, 'Reviewer');
  assert.equal(normalized.email, 'reviewer@example.com');
  const [one, two] = await Promise.all([hashPassword(password), hashPassword(password)]);
  assert.notEqual(one, two);
  assert.equal(await verifyPassword(password, one), true);
  assert.equal(await verifyPassword('some other value', one), false);
});

test('HTTP API reports readiness and rejects unauthenticated access and invalid JSON', async t => {
  let ready = true;
  const app = createApp({
    users: {}, tasks: {},
    ping: () => { if (!ready) throw new Error('Unavailable'); },
    config: { jwtSecret: randomBytes(32).toString('hex'), secureCookie: false },
  });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  const healthy = await fetch(`${base}/health`);
  assert.equal(healthy.status, 200);
  assert.deepEqual(await healthy.json(), { status: 'ok' });

  ready = false;
  const unavailable = await fetch(`${base}/health`);
  assert.equal(unavailable.status, 503);
  assert.equal((await unavailable.json()).error.code, 'DATABASE_UNAVAILABLE');

  const unauthorized = await fetch(`${base}/tasks`);
  assert.equal(unauthorized.status, 401);
  assert.equal((await unauthorized.json()).error.code, 'UNAUTHORIZED');

  const invalid = await fetch(`${base}/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{broken JSON',
  });
  assert.equal(invalid.status, 400);
  assert.equal((await invalid.json()).error.code, 'INVALID_JSON');
});

const uri = process.env.MONGODB_TEST_URI;
test('authenticated REST CRUD persists tasks and isolates accounts', { skip: !uri }, async t => {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  const db = client.db(`codec_todo_test_${randomBytes(6).toString('hex')}`);
  t.after(async () => {
    try {
      await db.dropDatabase();
    } finally {
      await client.close();
    }
  });
  await client.connect();
  const users = createUsersModel(db.collection('users'));
  const tasks = createTasksModel(db.collection('tasks'));
  await Promise.all([users.createIndex(), tasks.createIndexes()]);
  const app = createApp({
    users, tasks, ping: () => db.command({ ping: 1 }),
    config: { jwtSecret: randomBytes(32).toString('hex'), secureCookie: false },
  });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise(resolve => server.close(resolve)));
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  function request(path, { method = 'GET', body, cookie, headers } = {}) {
    return fetch(base + path, {
      method,
      headers: {
        ...(cookie ? { Cookie: cookie } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  }
  const password = 'integration test password';
  async function register(name, email) {
    const response = await request('/auth/register', { method: 'POST', body: { name, email, password } });
    assert.equal(response.status, 201);
    const setCookie = response.headers.get('set-cookie');
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Strict/);
    assert.equal((await response.json()).user.name, name);
    return setCookie.split(';')[0];
  }
  async function createTask(cookie, title, status) {
    const response = await request('/tasks', { method: 'POST', cookie, body: { title, status } });
    assert.equal(response.status, 201);
    return (await response.json()).task;
  }
  assert.equal((await request('/health')).status, 200);
  assert.equal((await request('/tasks')).status, 401);
  const a = await register('Account A', 'a@example.com');
  const b = await register('Account B', 'b@example.com');
  const login = await request('/auth/login', { method: 'POST', body: { email: 'A@example.com', password } });
  assert.equal(login.status, 200);
  assert.deepEqual((await login.json()).user.email, 'a@example.com');

  const first = await createTask(a, 'Draft outline', 'pending');
  await createTask(a, 'Publish notes', 'pending');
  await createTask(b, 'Private task', 'completed');
  const listing = await request('/tasks?status=pending&sort=title&limit=1&page=2', { cookie: a });
  const page = await listing.json();
  assert.equal(listing.status, 200);
  assert.equal(page.tasks[0].title, 'Publish notes');
  assert.equal(page.pagination.total, 2);
  assert.equal(page.pagination.pages, 2);
  assert.equal(page.counts.pending, 2);
  assert.equal(page.counts.completed, 0);

  const path = `/tasks/${first.id}`;
  for (const method of ['GET', 'PATCH', 'DELETE']) {
    const denied = await request(path, {
      method, cookie: b, body: method === 'PATCH' ? { status: 'completed' } : undefined,
    });
    assert.equal(denied.status, 404);
    assert.equal((await denied.json()).error.code, 'TASK_NOT_FOUND');
  }
  const update = await request(path, { method: 'PATCH', cookie: a, body: { status: 'completed', dueDate: '2026-12-04' } });
  assert.equal(update.status, 200);
  assert.equal((await update.json()).task.status, 'completed');
  assert.equal((await (await request(path, { cookie: a })).json()).task.dueDate, '2026-12-04');
  assert.equal((await request(path, { method: 'DELETE', cookie: a })).status, 204);
  assert.equal((await request(path, { cookie: a })).status, 404);
});
