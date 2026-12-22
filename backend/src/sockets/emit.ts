import type { Server as SocketIOServer, Socket } from "socket.io";
import { env } from "../config/env";
import { Draw } from "../models/draw.model";
import { Notification } from "../models/notification.model";
import { Session } from "../models/session.model";
import { Table } from "../models/table.model";
import { User } from "../models/user.model";
import { verifyAccessToken } from "../services/token.service";
import { tableEconomyStats } from "../services/table-stats";

let io: SocketIOServer | null = null;

export function setIO(instance: SocketIOServer | null) {
  io = instance;
}

export function getIO(): SocketIOServer | null {
  return io;
}

export async function socketUser(socket: Socket) {
  const { auth, headers } = socket.handshake;
  const cookie = headers.cookie?.split(/;\s*/).find(c => c.startsWith(`${env.COOKIE_NAME}=`));
  const token = auth.token ?? (cookie && decodeURIComponent(cookie.slice(env.COOKIE_NAME.length + 1)));
  if (!token) return null;
  if (typeof token !== "string") throw new Error("Invalid session");
  const { sub, jti } = verifyAccessToken(token);
  const [user, session] = await Promise.all([
    User.exists({ _id: sub, isActive: true }),
    Session.exists({ userId: sub, jti, revokedAt: null, expiresAt: { $gt: new Date() } }),
  ]);
  if (!user || !session) throw new Error("Expired session");
  return user._id.toString();
}

export async function emitUserNotification(userId: string, item?: unknown, readId?: string) {
  const server = io;
  const room = `user:${userId}`;
  if (!server?.sockets.adapter.rooms.has(room)) return;
  try {
    const unread = await Notification.countDocuments({ userId, readAt: null });
    // Recheck each open session: a tab may outlive its token or a remote logout.
    await Promise.all([...server.sockets.adapter.rooms.get(room) ?? []].map(async id => {
      const socket = server.sockets.sockets.get(id);
      if (!socket) return;
      if (await socketUser(socket).catch(() => null) !== userId) {
        socket.disconnect(true);
        return;
      }
      socket.emit("user:notification", { unread, item, readId });
    }));
  } catch {
    console.error("Unable to refresh notification badges.");
  }
}

export async function tableSnapshot(tableId: string) {
  const table = await Table.findOne({
    _id: tableId, visibility: "public", participationMode: "free",
    status: { $nin: ["draft", "cancelled"] },
  }).select("status registrationOpen currentParticipants maxParticipants drawScheduledAt").lean();
  if (!table) return null;
  const economy = await tableEconomyStats(table._id);
  return {
    tableId,
    // Aggregates only. Individual balances and stakes are never broadcast.
    bidCount: economy.bidCount,
    estimatedPool: economy.estimatedPool,
    status: table.status,
    registrationOpen: table.registrationOpen,
    currentParticipants: table.currentParticipants,
    maxParticipants: table.maxParticipants,
    drawScheduledAt: table.drawScheduledAt.toISOString(),
    serverTime: Date.now(),
  };
}

export async function drawSnapshot(drawId: string) {
  const draw = await Draw.findById(drawId).select("tableId status scheduledAt publishedAt").lean();
  if (!draw) return null;
  return {
    drawId, tableId: draw.tableId.toString(), status: draw.status,
    scheduledAt: draw.scheduledAt.toISOString(), publishedAt: draw.publishedAt?.toISOString() ?? null,
    serverTime: Date.now(),
  };
}

// Re-read public fields rather than forwarding arbitrary lifecycle payloads or
// unpublished results. A visibility change also revokes existing subscriptions.
export async function emitTableEvent(tableId: string, event: string, _payload?: unknown) {
  const server = io;
  const room = `table:${tableId}`;
  if (!server?.sockets.adapter.rooms.has(room)) return;
  try {
    const snapshot = await tableSnapshot(tableId);
    if (!snapshot) {
      server.to(room).emit("table:unavailable", { tableId });
      server.in(room).socketsLeave(room);
      return;
    }
    server.to(room).emit(event, snapshot);
  } catch {
    console.error("Unable to refresh table room.");
  }
}

export async function emitDrawEvent(drawId: string, tableId: string, event: string, _payload?: unknown) {
  const server = io;
  const rooms = [`table:${tableId}`, `draw:${drawId}`];
  if (!server || !rooms.some(room => server.sockets.adapter.rooms.has(room))) return;
  try {
    const [table, draw] = await Promise.all([tableSnapshot(tableId), drawSnapshot(drawId)]);
    if (!draw || draw.tableId !== tableId) return;
    if (!table) {
      server.to(rooms[1]).emit("draw:unavailable", { drawId });
      server.in(rooms[1]).socketsLeave(rooms[1]);
      return;
    }
    if (event === "draw:published" && draw.status !== "published") return;
    server.to(rooms).emit(event, draw);
  } catch {
    console.error("Unable to refresh draw room.");
  }
}
