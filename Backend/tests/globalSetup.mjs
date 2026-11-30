// Starts one in-memory MongoDB for the whole test run (no Atlas / local Mongo needed)
import { MongoMemoryServer } from "mongodb-memory-server";

export default async function () {
  const mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI_TEST = mongo.getUri("career-portal-test");
  return async () => {
    await mongo.stop();
  };
}
