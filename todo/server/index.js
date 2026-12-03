import { MongoClient } from 'mongodb';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createTasksModel } from './models/tasks.js';
import { createUsersModel } from './models/users.js';

async function main() {
  const config = loadConfig();
  const client = new MongoClient(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const db = client.db(config.mongoDb);
    const users = createUsersModel(db.collection('users'));
    const tasks = createTasksModel(db.collection('tasks'));
    await Promise.all([users.createIndex(), tasks.createIndexes()]);
    const app = createApp({ users, tasks, ping: () => db.command({ ping: 1 }), config });
    const server = app.listen(config.port);
    server.once('error', async error => {
      console.error('Task Desk could not listen:', error.code || error.name);
      process.exitCode = 1;
      await client.close();
    });
    server.once('listening', () => console.log(`Task Desk listening on port ${config.port}`));
    const shutdown = () => server.close(() => client.close().catch(() => { process.exitCode = 1; }));
    process.once('SIGTERM', shutdown);
    process.once('SIGINT', shutdown);
  } catch (error) {
    await client.close();
    throw error;
  }
}

main().catch(error => {
  console.error('Task Desk could not start:', error instanceof Error && error.message.startsWith('Set JWT_SECRET')
    ? error.message
    : error.name === 'Error' && error.message.startsWith('PORT')
      ? error.message : error.name);
  process.exitCode = 1;
});
