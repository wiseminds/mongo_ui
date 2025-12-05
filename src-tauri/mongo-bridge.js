#!/usr/bin/env node
const { MongoClient } = require('mongodb');

const args = process.argv.slice(2);
const command = args[0];
const payload = args[1] ? JSON.parse(args[1]) : {};

async function execute() {
  const connStr = payload.connectionString;
  if (!connStr && command !== 'connect') {
    throw new Error('Connection string required');
  }

  let client;
  try {
    const clientOptions = {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
    };

    if (command === 'connect') {
      client = new MongoClient(connStr, clientOptions);
      await client.connect();
      await client.db('admin').command({ ping: 1 });
      return { success: true };
    }

    client = new MongoClient(connStr, clientOptions);
    await client.connect();

    switch (command) {
      case 'listDatabases':
        const dbs = await client.db().admin().listDatabases();
        return dbs.databases;

      case 'listCollections':
        const colls = await client.db(payload.database).listCollections().toArray();
        return colls;

      case 'findDocuments':
        const coll = client.db(payload.database).collection(payload.collection);
        const skip = payload.options?.skip || 0;
        const limit = payload.options?.limit || 20;
        const [docs, total] = await Promise.all([
          coll.find(payload.filter).skip(skip).limit(limit).toArray(),
          coll.countDocuments(payload.filter)
        ]);
        return { documents: docs, total, page: Math.floor(skip / limit) + 1, limit };

      case 'insertDocument':
        const insertRes = await client.db(payload.database).collection(payload.collection).insertOne(payload.document);
        return insertRes.insertedId;

      case 'updateDocument':
        const updateRes = await client.db(payload.database).collection(payload.collection).updateOne(payload.filter, payload.update);
        return updateRes.modifiedCount;

      case 'deleteDocument':
        const deleteRes = await client.db(payload.database).collection(payload.collection).deleteOne(payload.filter);
        return deleteRes.deletedCount;

      case 'createCollection':
        await client.db(payload.database).createCollection(payload.name);
        return { success: true };

      case 'dropCollection':
        await client.db(payload.database).dropCollection(payload.collection);
        return { success: true };

      case 'listUsers':
        const users = await client.db(payload.database).command({ usersInfo: 1 });
        return users.users || [];

      case 'createUser':
        await client.db(payload.database).command({
          createUser: payload.username,
          pwd: payload.password,
          roles: payload.roles
        });
        return { success: true };

      case 'dropUser':
        await client.db(payload.database).command({ dropUser: payload.username });
        return { success: true };

      case 'grantRolesToUser':
        await client.db(payload.database).command({ grantRolesToUser: payload.username, roles: payload.roles });
        return { success: true };

      case 'revokeRolesFromUser':
        await client.db(payload.database).command({ revokeRolesFromUser: payload.username, roles: payload.roles });
        return { success: true };

      case 'listIndexes':
        const indexes = await client.db(payload.database).collection(payload.collection).indexes();
        return indexes;

      case 'createIndex':
        const indexName = await client.db(payload.database).collection(payload.collection).createIndex(payload.keys, payload.options || {});
        return indexName;

      case 'dropIndex':
        await client.db(payload.database).collection(payload.collection).dropIndex(payload.name);
        return { success: true };

      case 'runAggregation':
        const aggResult = await client.db(payload.database).collection(payload.collection).aggregate(payload.pipeline).toArray();
        return aggResult;

      case 'getCollectionStats':
        const stats = await client.db(payload.database).command({ collStats: payload.collection });
        return stats;

      default:
        throw new Error('Unknown command: ' + command);
    }
  } finally {
    if (client) {
      await client.close();
    }
  }
}

(async () => {
  try {
    const result = await execute();
    console.log(JSON.stringify({ success: true, data: result }));
    process.exit(0);
  } catch (error) {
    console.error(JSON.stringify({ success: false, error: error.message }));
    process.exit(1);
  }
})();
