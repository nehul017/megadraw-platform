"use client";

import { useEffect, useState } from "react";
import { getApiBaseUrl } from "@/services/api";
import { getHealth } from "@/services/health";

type ConnectionState = "loading" | "online" | "degraded" | "offline";

export function ApiStatus() {
  const [state, setState] = useState<ConnectionState>("loading");
  const [message, setMessage] = useState("Checking the API");
  const [detail, setDetail] = useState("Waiting for the health check");
  const endpoint = `${getApiBaseUrl()}/health`;

  useEffect(() => {
    const controller = new AbortController();

    getHealth(controller.signal)
      .then((health) => {
        const { api, server, mongodb, environment } = health.data;
        setDetail(`API ${api} · Server ${server} · MongoDB ${mongodb} · ${environment}`);

        if (
          health.success &&
          api === "ok" &&
          server === "up" &&
          mongodb === "connected"
        ) {
          setState("online");
          setMessage("Connected");
          return;
        }

        setState("degraded");
        setMessage("API is up, database is not connected");
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === "AbortError") {
          return;
        }

        setState("offline");
        setMessage("Unreachable");
        setDetail("The health check did not respond");
      });

    return () => controller.abort();
  }, []);

  const tone =
    state === "online"
      ? "bg-emerald-600"
      : state === "offline"
        ? "bg-red-600"
        : "bg-amber-500";

  return (
    <section className="w-full max-w-md rounded-2xl border border-[#e7e0d4] bg-white p-5 shadow-[0_20px_50px_-32px_rgba(28,25,23,0.45)]">
      <div className="flex items-start gap-3">
        <span
          className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${tone}`}
          aria-hidden="true"
        />
        <div>
          <h2 className="text-sm font-medium text-[#1c1917]">Backend API</h2>
          <p className="mt-1 text-sm text-[#57534e]">{message}</p>
          <p className="mt-2 text-sm text-[#57534e]">{detail}</p>
          <p className="mt-3 break-all text-xs text-[#a8a29e]">{endpoint}</p>
        </div>
      </div>
    </section>
  );
}
