import mongoose from "mongoose";
import { env } from "./env";

export type MongoConnectionStatus =
  "connected" | "connecting" | "disconnecting" | "disconnected";

const statusByReadyState: Record<number, MongoConnectionStatus> = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting",
};

function redactConnectionDetails(message: string) {
  return message.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, "[redacted-mongodb-uri]");
}

let handlersRegistered = false;

function registerConnectionHandlers() {
  if (handlersRegistered) {
    return;
  }

  handlersRegistered = true;

  mongoose.connection.on("connected", () => {
    console.log("MongoDB connected");
  });

  mongoose.connection.on("disconnected", () => {
    console.log("MongoDB disconnected");
  });

  mongoose.connection.on("error", (error: Error) => {
    console.error(`MongoDB connection error: ${redactConnectionDetails(error.message)}`);
  });
}

export function getMongoConnectionStatus(): MongoConnectionStatus {
  return statusByReadyState[mongoose.connection.readyState] ?? "disconnected";
}

export async function connectDatabase() {
  registerConnectionHandlers();

  try {
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 10_000,
    });
    // Do not accept registrations or start workers until MongoDB enforces
    // unique memberships, live draws, placements and token constraints.
    // init() waits for declared indexes; unlike syncIndexes it drops nothing.
    await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown database error";
    console.error(`MongoDB connection failed: ${redactConnectionDetails(message)}`);
    await mongoose.disconnect().catch(() => undefined);
    throw new Error("Unable to connect to MongoDB", { cause: error });
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState === 0) {
    return;
  }

  await mongoose.disconnect();
}
