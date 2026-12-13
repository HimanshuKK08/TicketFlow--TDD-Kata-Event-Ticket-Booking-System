const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

let mongoServer;

/**
 * Start an in-memory MongoDB replica set (required for multi-document transactions)
 * and connect Mongoose to it.
 */
const connectTestDB = async () => {
  mongoServer = await MongoMemoryReplSet.create({
    replSet: {
      count: 1,
      storageEngine: 'wiredTiger',
    },
  });
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
};

/**
 * Remove all documents from every collection in the test database.
 */
const clearTestDB = async () => {
  if (mongoose.connection.readyState !== 1) return;
  const { collections } = mongoose.connection;
  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({}))
  );
};

/**
 * Drop the database, close Mongoose connection, and stop the in-memory replica set.
 */
const disconnectTestDB = async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
};

module.exports = {
  connectTestDB,
  clearTestDB,
  disconnectTestDB,
};
