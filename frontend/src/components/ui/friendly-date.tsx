"use client";

import { useSyncExternalStore } from "react";
import { formatDateTime, friendlyDateTime } from "@/lib/format";

const subscribe = () => () => {};

// The server has no viewer time zone, so it renders UTC and the client swaps in local wording.
export function FriendlyDate({ value, className }: { value: string; className?: string }) {
  const client = useSyncExternalStore(subscribe, () => true, () => false);
  if (!value) return <span className={className}>To be announced</span>;
  return (
    <time dateTime={value} className={className} title={formatDateTime(value)}>
      {client ? friendlyDateTime(value) : formatDateTime(value)}
    </time>
  );
}
