import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongoServer;

// A throwaway MongoDB in memory, so the real database is never touched.
export async function startTestDB() {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  // Build the unique indexes now, otherwise duplicate tests could pass by luck.
  await mongoose.connection.syncIndexes();
}

// Empties every collection but keeps the indexes.
export async function clearTestDB() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

export async function stopTestDB() {
  await mongoose.disconnect();
  await mongoServer?.stop();
}

export function validUser(overrides = {}) {
  return {
    username: "test_user",
    email: "test@example.com",
    password: "password123",
    ...overrides,
  };
}
