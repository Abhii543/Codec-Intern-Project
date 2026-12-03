import { ObjectId } from 'mongodb';

export function createUsersModel(collection) {
  return {
    createIndex: () => collection.createIndex({ email: 1 }, { unique: true }),
    findByEmail: email => collection.findOne({ email }),
    findById: id => collection.findOne({ _id: new ObjectId(id) }),
    async insert(user) {
      const { insertedId } = await collection.insertOne(user);
      return { ...user, _id: insertedId };
    },
  };
}
