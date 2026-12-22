import type { ClientSession } from "mongoose";
import { Table } from "../models/table.model";
import { AppError } from "../utils/app-error";

const transactionSupport = new WeakMap<object, boolean>();

export async function transactionsSupported() {
  const db = Table.db.db;
  if (!db) throw new AppError("Database unavailable", 503);
  if (!transactionSupport.has(db)) {
    const hello = await db.admin().command({ hello: 1 });
    transactionSupport.set(db, Boolean(hello.setName || hello.msg === "isdbgrid"));
  }
  return transactionSupport.get(db) === true;
}

export async function withTableTransaction<T>(write: (session: ClientSession | null) => Promise<T>) {
  // Don't silently retry a failed transaction without its guarantees.
  if (!await transactionsSupported()) return write(null);
  return Table.db.transaction(write, {
    readConcern: { level: "snapshot" },
    writeConcern: { w: "majority" },
  });
}
