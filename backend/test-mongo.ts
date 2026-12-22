import { MongoMemoryReplSet, MongoMemoryServer } from "mongodb-memory-server";

// Single disposable process per Vitest run. Never fall back to an external URI.
export default async function setup(project: {provide(key:string,value:string):void}) {
  const instance = { launchTimeout: 120_000 };
  const mongo = process.env.DRAW_REPLICA === "1"
    ? await MongoMemoryReplSet.create({ replSet: { count: 1 }, instanceOpts: [instance] })
    : await MongoMemoryServer.create({ instance });
  project.provide("testMongo",mongo.getUri("megadraw_test"));
  return async () => { await mongo.stop(); };
}
