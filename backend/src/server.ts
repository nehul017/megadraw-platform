import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { createServer, type Server } from "node:http";
import { connectDatabase, disconnectDatabase } from "./config/database";
import { allowedOrigins, env } from "./config/env";
import { csrfProtection } from "./middleware/csrf";
import { errorHandler } from "./middleware/error-handler";
import { notFoundHandler } from "./middleware/not-found";
import { generalRateLimit } from "./middleware/rate-limit";
import { sanitizeRequest } from "./middleware/sanitize";
import { apiRouter } from "./routes";
import { seedCasinoTables, seedSampleCatalog } from "./services/seed.service";
import { ensureCryptoAssets } from "./models/crypto-asset.model";
import { startDrawWorker } from "./services/draw-worker.service";
import { startNotificationWorker } from "./services/notify.service";
import { User } from "./models/user.model";
import { createSocketServer } from "./sockets";

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY_HOPS === "1" ? 1 : false);
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  }),
);
app.use(express.json({ limit: "64kb" }));
app.use(cookieParser());
app.use(sanitizeRequest);
app.use(generalRateLimit);
app.use(csrfProtection);
app.use("/api", apiRouter);
app.use(notFoundHandler);
app.use(errorHandler);

function shutdown(server: Server, signal: string) {
  console.log(`Received ${signal}. Shutting down.`);

  const forceExit = setTimeout(() => {
    process.exit(1);
  }, 10_000);
  forceExit.unref();

  server.close(() => {
    void disconnectDatabase()
      .catch((error: unknown) => {
        const message = error instanceof Error ? error.message : "Unknown error";
        console.error(`MongoDB disconnect failed: ${message}`);
      })
      .finally(() => {
        clearTimeout(forceExit);
        process.exit(0);
      });
  });
}

async function start() {
  await connectDatabase();
  if (env.NODE_ENV === "production" && await User.exists({email:"admin@aether.local",isActive:true})) {
    console.error("Disable the legacy demo administrator before deployment.");
    throw new Error("Legacy demo account present");
  }
  await ensureCryptoAssets();
  if (env.NODE_ENV === "development") {
    await seedSampleCatalog();
    await seedCasinoTables();
  }

  const httpServer = createServer(app);
  const io = createSocketServer(httpServer);
  const stopSchedule = startDrawWorker();
  const stopReminders = startNotificationWorker();

  const server = httpServer.listen(env.PORT, () => {
    console.log(`API listening on http://localhost:${env.PORT}`);
    console.log(`Socket.IO ready on ws://localhost:${env.PORT}/socket.io`);
  });

  server.on("error", (error: NodeJS.ErrnoException) => {
    console.error(`Failed to start API: ${error.message}`);
    void disconnectDatabase().finally(() => {
      process.exit(1);
    });
  });

  function stop(signal: string) {
    stopSchedule();
    stopReminders();
    io.disconnectSockets(true);
    shutdown(server, signal);
  }
  process.once("SIGINT", () => stop("SIGINT"));
  process.once("SIGTERM", () => stop("SIGTERM"));
}

if (process.env.NODE_ENV !== "test") {
  void start().catch(() => {
    process.exit(1);
  });
}

export { app };
