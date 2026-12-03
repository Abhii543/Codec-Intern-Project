import { defaultContent } from '../data/default-content.js';

const site = { _id: 'site' };

export function createContentModel(db) {
  const collection = db.collection('portfolio_content');

  async function read(field) {
    const document = await collection.findOne(site, { projection: { [field]: 1, _id: 0 } });
    return document?.[field] ?? null;
  }

  return {
    seed: () => collection.updateOne(site, { $setOnInsert: defaultContent }, { upsert: true }),
    getProfile: () => read('profile'),
    getProjects: async () => (await read('projects')) ?? [],
    getSkills: async () => (await read('skills')) ?? [],
  };
}
