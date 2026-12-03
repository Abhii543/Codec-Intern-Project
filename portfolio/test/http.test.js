import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { createApp } from '../src/app.js';

const message = {
  name: ' Sample Sender ',
  email: 'sender@example.test',
  message: 'A test message for the portfolio contact form.',
};

async function start(t, dependencies = {}) {
  const contacts = [];
  const profile = { name: 'Portfolio author' };
  const app = createApp({
    content: {
      getProfile: async () => profile,
      getProjects: async () => [{ slug: 'portfolio' }],
      getSkills: async () => [{ name: 'JavaScript' }],
    },
    contacts: {
      create: async (contact) => {
        contacts.push(contact);
        return 'test-message-id';
      },
      setNotificationStatus: async (_id, status) => { contacts[0].notification = status; },
    },
    notify: async () => {},
    checkDatabase: async () => {},
    logger: { error() {} },
    ...dependencies,
  });
  const server = app.listen(0, '127.0.0.1');
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  await once(server, 'listening');
  const fetchApi = (path, options) => fetch(`http://127.0.0.1:${server.address().port}${path}`, options);
  return { contacts, fetchApi, profile };
}

const post = (body) => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

test('serves live profile, projects, and skills through their REST resources', async (t) => {
  const { fetchApi, profile } = await start(t);
  profile.name = 'Updated author';
  for (const [resource, data] of Object.entries({
    profile,
    projects: [{ slug: 'portfolio' }],
    skills: [{ name: 'JavaScript' }],
  })) {
    const response = await fetchApi(`/api/${resource}`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { data });
  }
});

test('rejects invalid input before creating a contact or calling SMTP', async (t) => {
  let notified = false;
  const { contacts, fetchApi } = await start(t, {
    notify: async () => { notified = true; },
  });
  const response = await fetchApi('/api/contact', post({ name: [], email: 'bad', message: 'hi' }));
  assert.equal(response.status, 400);
  const { error } = await response.json();
  assert.deepEqual(Object.keys(error.fields), ['name', 'email', 'message']);
  assert.equal(contacts.length, 0);
  assert.equal(notified, false);
});

test('stores normalized contact data before invoking SMTP', async (t) => {
  const { contacts, fetchApi } = await start(t, {
    notify: async (contact) => { assert.deepEqual(contact, contacts[0]); },
  });
  const response = await fetchApi('/api/contact', post(message));
  assert.equal(response.status, 201);
  assert.deepEqual(await response.json(), { data: { id: 'test-message-id' } });
  assert.equal(contacts[0].name, 'Sample Sender');
  assert.equal(contacts[0].notification, 'sent');
});

test('retains the saved contact and records failed notification when SMTP fails', async (t) => {
  const { contacts, fetchApi } = await start(t, {
    notify: async () => { throw new Error('SMTP unavailable'); },
  });
  const response = await fetchApi('/api/contact', post(message));
  assert.equal(response.status, 201);
  assert.equal(contacts[0].notification, 'failed');
});

test('reports database outages with a readiness error', async (t) => {
  const { fetchApi } = await start(t, {
    checkDatabase: async () => { throw new Error('Database unavailable'); },
  });
  assert.equal((await fetchApi('/api/health')).status, 200);
  const response = await fetchApi('/api/ready');
  assert.equal(response.status, 503);
  assert.equal((await response.json()).status, 'unavailable');
});
