import { requireMongoUri } from './config.js';
import { connectDatabase } from './db.js';
import { createContentModel } from './models/content.js';

const { client, db } = await connectDatabase(requireMongoUri());
try {
  const result = await createContentModel(db).seed();
  console.log(result.upsertedCount ? 'Portfolio content created.' : 'Portfolio content already exists.');
} finally {
  await client.close();
}
