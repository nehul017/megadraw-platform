import type { Server as HttpServer } from "node:http";
import { Server as SocketIOServer } from "socket.io";
import { allowedOrigins } from "../config/env";
import { drawSnapshot, getIO, setIO, socketUser, tableSnapshot } from "./emit";

export type MegaDrawSocketServer = SocketIOServer;

function roomId(value: unknown) {
  return typeof value === "string" && /^[a-f\d]{24}$/i.test(value) ? value.toLowerCase() : null;
}

export function createSocketServer(httpServer: HttpServer): MegaDrawSocketServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
    allowRequest(req, callback) {
      const origin = req.headers.origin;
      callback(null, !origin || allowedOrigins.includes(origin));
    },
    path: "/socket.io",
    serveClient: false,
    maxHttpBufferSize: 16_384,
  });

  io.use(async (socket, next) => {
    try {
      socket.data.userId = socket.handshake.auth.publicOnly === true ? null : await socketUser(socket);
      next();
    } catch {
      next(new Error("Session expired"));
    }
  });

  io.on("connection", (socket) => {
    if (socket.data.userId) void socket.join(`user:${socket.data.userId}`);
    socket.emit("server:time", { serverTime: Date.now() });
    const pending = new Map<string, symbol>();
    let attempts = 0;
    let windowStart = Date.now();
    for (const kind of ["table", "draw"] as const) {
      socket.on(`subscribe:${kind}`, async (payload, ack) => {
        const reply = (ok: boolean) => {
          if (typeof ack === "function") ack({ ok });
        };
        const id = roomId(payload?.[`${kind}Id`]);
        if (Date.now() - windowStart >= 60_000) {
          attempts = 0;
          windowStart = Date.now();
        }
        if (!id || ++attempts > 60 || socket.rooms.size + pending.size >= 22) return reply(false);
        const room = `${kind}:${id}`;
        const attempt = Symbol();
        pending.set(room, attempt);
        try {
          const draw = kind === "draw" ? await drawSnapshot(id) : null;
          const table = await tableSnapshot(draw?.tableId ?? id);
          if (!table || (kind === "draw" && !draw) ||
              !socket.connected || pending.get(room) !== attempt) return reply(false);
          await socket.join(room);
          socket.emit(`${kind}:snapshot`, draw ?? table);
          reply(true);
        } catch {
          reply(false);
        } finally {
          if (pending.get(room) === attempt) pending.delete(room);
        }
      });
      socket.on(`unsubscribe:${kind}`, (payload) => {
        const id = roomId(payload?.[`${kind}Id`]);
        if (!id) return;
        const room = `${kind}:${id}`;
        pending.delete(room);
        void socket.leave(room);
      });
    }
  });

  const clock = setInterval(() => {
    io.volatile.emit("server:time", { serverTime: Date.now() });
  }, 30_000);
  clock.unref();
  httpServer.once("close", () => {
    clearInterval(clock);
    if (getIO() === io) setIO(null);
  });
  setIO(io);
  return io;
}
