import { ObjectId } from 'mongodb';

const sortOrders = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  title: { title: 1, _id: 1 },
};

const taskFilter = (userId, id) => ({ owner: new ObjectId(userId), _id: new ObjectId(id) });

export function createTasksModel(collection) {
  return {
    createIndexes: () => collection.createIndexes([
      { key: { owner: 1, createdAt: -1, _id: -1 } },
      { key: { owner: 1, status: 1, createdAt: -1, _id: -1 } },
      { key: { owner: 1, title: 1, _id: 1 } },
    ]),
    async list(userId, options) {
      const owner = new ObjectId(userId);
      const { page, limit, status, sort } = options;
      const filter = status ? { owner, status } : { owner };
      const [tasks, total, grouped] = await Promise.all([
        collection.find(filter).sort(sortOrders[sort]).skip((page - 1) * limit).limit(limit).toArray(),
        collection.countDocuments(filter),
        collection.aggregate([
          { $match: { owner } },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]).toArray(),
      ]);
      const counts = { pending: 0, 'in-progress': 0, completed: 0 };
      for (const { _id, count } of grouped) counts[_id] = count;
      return { tasks, counts, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
    },
    async insert(userId, changes) {
      const now = new Date();
      const task = {
        owner: new ObjectId(userId),
        description: '',
        status: 'pending',
        dueDate: null,
        ...changes,
        createdAt: now,
        updatedAt: now,
      };
      const { insertedId } = await collection.insertOne(task);
      return { ...task, _id: insertedId };
    },
    find: (userId, id) => collection.findOne(taskFilter(userId, id)),
    update: (userId, id, changes) => collection.findOneAndUpdate(
      taskFilter(userId, id),
      { $set: { ...changes, updatedAt: new Date() } },
      { returnDocument: 'after' },
    ),
    remove: (userId, id) => collection.deleteOne(taskFilter(userId, id)),
  };
}
