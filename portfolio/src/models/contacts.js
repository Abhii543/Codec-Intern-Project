export function createContactModel(db) {
  const collection = db.collection('contacts');
  return {
    async create(contact) {
      const { insertedId } = await collection.insertOne({
        ...contact,
        createdAt: new Date(),
        notification: 'pending',
      });
      return insertedId;
    },
    setNotificationStatus(id, notification) {
      return collection.updateOne({ _id: id }, {
        $set: { notification, notificationUpdatedAt: new Date() },
      });
    },
  };
}
