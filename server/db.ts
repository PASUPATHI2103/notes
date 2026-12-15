import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let memoryServer: MongoMemoryServer | null = null;
let connectionPromise: Promise<typeof mongoose> | null = null;

export async function connectDatabase(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }
  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = (async () => {
    const configuredUri = process.env.MONGODB_URI?.trim();

    if (configuredUri) {
      return mongoose.connect(configuredUri, {
        serverSelectionTimeoutMS: 10000,
      });
    }

    try {
      const dbPath = path.resolve(process.cwd(), '.data', 'mongo');
      fs.mkdirSync(dbPath, { recursive: true });
      memoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'notenest',
          dbPath,
          storageEngine: 'wiredTiger',
        },
      });
    } catch {
      // Fallback to ephemeral in-memory MongoDB if wiredTiger lock or filesystem init fails
      memoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'notenest',
        },
      });
    }

    const uri = memoryServer.getUri('notenest');
    return mongoose.connect(uri);
  })();

  try {
    return await connectionPromise;
  } catch (err) {
    connectionPromise = null;
    throw err;
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  connectionPromise = null;
}
