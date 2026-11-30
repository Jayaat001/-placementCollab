import mongoose from "mongoose";
import { beforeAll, afterEach, afterAll } from "vitest";

process.env.JWT_SECRET ||= "test-secret";

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI_TEST, { serverSelectionTimeoutMS: 10000 });
});

// Each test starts with empty collections
afterEach(async () => {
  const collections = await mongoose.connection.db.collections();
  await Promise.all(collections.map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.disconnect();
});
