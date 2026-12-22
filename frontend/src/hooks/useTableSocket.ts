"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { getApiBaseUrl } from "@/services/api";
import type { NotificationItem } from "@/types/auth";
import type { DrawStatus, TableStatus } from "@/types/table";

function connect(publicOnly = false) {
  const origin = new URL(getApiBaseUrl(), window.location.href).origin;
  return io(origin, { withCredentials: true, autoConnect: false, auth: { publicOnly } });
}

export interface TableParticipantEvent {
  tableId: string;
  currentParticipants: number;
  maxParticipants: number;
  status: TableStatus;
  registrationOpen: boolean;
  drawScheduledAt: string;
  serverTime: number;
  clockOffsetMs: number;
  /** Aggregate demo-credit figures; never per-player. */
  bidCount?: number;
  estimatedPool?: string;
}

export interface DrawEvent {
  drawId: string;
  tableId: string;
  status: DrawStatus;
  scheduledAt: string;
  publishedAt: string | null;
  serverTime: number;
  clockOffsetMs: number;
}

function useRoom(kind: "table" | "draw", id: string | null) {
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<TableParticipantEvent | DrawEvent | null>(null);

  useEffect(() => {
    if (!id) return;
    const socket = connect(true);
    const key = { [`${kind}Id`]: id };
    let refresh: ReturnType<typeof setTimeout>;
    let previous: TableParticipantEvent | DrawEvent | undefined;
    function refreshDetails() {
      clearTimeout(refresh);
      refresh = setTimeout(() => router.refresh(), 150);
    }
    socket.on("connect", () => {
      socket.emit(`subscribe:${kind}`, key);
      if (previous) refreshDetails();
    });
    socket.on("server:time", ({ serverTime }: { serverTime: number }) => {
      const clockOffsetMs = serverTime - Date.now();
      setSnapshot(prev => prev && { ...prev, serverTime, clockOffsetMs });
    });
    socket.onAny((event, value: DrawEvent | TableParticipantEvent) => {
      if (event === "table:unavailable" || event === "draw:unavailable") {
        setSnapshot(null);
        refreshDetails();
        return;
      }
      if (event.startsWith("draw:") && event !== "draw:snapshot") refreshDetails();
      if (!event.startsWith(`${kind}:`)) return;
      if (previous && (previous.status !== value.status || event === "table:updated")) {
        refreshDetails();
      }
      previous = value;
      setSnapshot({ ...value, clockOffsetMs: value.serverTime - Date.now() });
    });
    socket.connect();
    return () => {
      clearTimeout(refresh);
      socket.emit(`unsubscribe:${kind}`, key);
      socket.disconnect();
    };
  }, [kind, id, router]);

  return snapshot;
}

export function useTableSocket(tableId: string | null) {
  const state = useRoom("table", tableId);
  return state && "currentParticipants" in state && state.tableId === tableId ? state : null;
}

export function useDrawSocket(drawId: string | null) {
  const state = useRoom("draw", drawId);
  return state && "drawId" in state && state.drawId === drawId ? state : null;
}

interface NotificationEvent {
  unread: number;
  item?: NotificationItem;
  readId?: string;
}

// The shell bell and the inbox share one connection while both are mounted.
let privateSocket: Socket | undefined;
let subscribers = 0;

export function useUserSocket(
  onNotification: (payload: NotificationEvent) => void,
  onSync?: () => void | Promise<void>,
) {
  const receive = useEffectEvent(onNotification);
  const sync = useEffectEvent(() => onSync?.());
  useEffect(() => {
    const socket = privateSocket ??= connect();
    subscribers++;
    const message = (event: NotificationEvent) => receive(event);
    const reconcile = () => sync();
    let mounted = true;
    const focus = async () => {
      // A protected HTTP read can refresh expired session cookies. Only then
      // start a fresh handshake; the old socket cannot pick up rotated cookies.
      await reconcile();
      if (mounted && !socket.connected) socket.connect();
    };
    const reconnect = (reason: string) => {
      if (reason === "io server disconnect") focus();
    };
    socket.on("user:notification", message);
    socket.on("connect", reconcile);
    socket.on("disconnect", reconnect);
    window.addEventListener("focus", focus);
    void focus();
    return () => {
      mounted = false;
      socket.off("user:notification", message);
      socket.off("connect", reconcile);
      socket.off("disconnect", reconnect);
      window.removeEventListener("focus", focus);
      if (--subscribers === 0) {
        socket.disconnect();
        privateSocket = undefined;
      }
    };
  }, []);
}
