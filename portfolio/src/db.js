import { MongoClient } from 'mongodb';

export async function connectDatabase(uri) {
  const client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 8000,
    waitQueueTimeoutMS: 5000,
  });
  try {
    await client.connect();
    return { client, db: client.db() };
  } catch (error) {
    await client.close();
    throw error;
  }
}
