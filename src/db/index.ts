import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";
import { env } from "@/lib/env";

type Db = PostgresJsDatabase<typeof schema>;

const globalForDb = globalThis as unknown as {
  conn: postgres.Sql | undefined;
  db: Db | undefined;
};

function getConnection(): postgres.Sql {
  if (!env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not defined");
  }
  if (!globalForDb.conn) {
    globalForDb.conn = postgres(env.DATABASE_URL, {
      prepare: false,
      max: 5,
    });
  }
  return globalForDb.conn;
}

function getDb(): Db {
  if (!globalForDb.db) {
    globalForDb.db = drizzle(getConnection(), { schema });
  }
  return globalForDb.db;
}

/** Lazy DB — avoids throwing at import time during `next build` when env is unset. */
export const db = new Proxy({} as Db, {
  get(_target, prop, receiver) {
    const real = getDb();
    const value = Reflect.get(real as object, prop, receiver);
    return typeof value === "function"
      ? (value as (...args: unknown[]) => unknown).bind(real)
      : value;
  },
});
