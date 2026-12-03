import { once } from 'node:events';
import { createApp } from './app.js';
import { readConfig } from './config.js';
import { connectDatabase } from './db.js';
import { createContentModel } from './models/content.js';
import { createContactModel } from './models/contacts.js';
import { createNotifier } from './services/mailer.js';

let client;

try {
  const config = readConfig();
  const connection = await connectDatabase(config.mongoUri);
  client = connection.client;
  const { db } = connection;
  const content = createContentModel(db);
  await content.seed();

  const app = createApp({
    trustProxy: config.trustProxy,
    content,
    contacts: createContactModel(db),
    notify: createNotifier(config.smtp),
    checkDatabase: () => db.command({ ping: 1 }),
  });
  const server = app.listen(config.port);
  await once(server, 'listening');
  console.log(`Portfolio is serving on port ${config.port}.`);

  function stop() {
    const timeout = setTimeout(() => {
      server.closeAllConnections();
      process.exit(1);
    }, 15000).unref();
    server.close(async (error) => {
      try {
        await client.close();
      } finally {
        clearTimeout(timeout);
        if (error) process.exitCode = 1;
      }
    });
  }

  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
} catch (error) {
  console.error('Portfolio could not start.', error.message);
  await client?.close();
  process.exitCode = 1;
}
