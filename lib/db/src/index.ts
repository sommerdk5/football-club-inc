import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error(
    "DATABASE_URL must be set. Did you forget to provision a database?",
  );
}

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

/**
 * Without an 'error' listener, an error emitted by an *idle* pooled client
 * (database restart, failover, pg_terminate_backend, network drop) is an
 * unhandled EventEmitter error and terminates the whole API process. The pool
 * already discards the broken client and opens a new one on the next query,
 * so the only thing needed here is to observe and log the event.
 *
 * Only non-sensitive fields are logged: never connection strings, query text,
 * parameters or `detail` (which can contain row values).
 */
export function describePoolError(err: unknown) {
  const e = (err ?? {}) as { name?: unknown; code?: unknown; message?: unknown };
  return {
    name: typeof e.name === "string" ? e.name : "Error",
    code: typeof e.code === "string" ? e.code : undefined,
    message:
      typeof e.message === "string" ? e.message.split("\n", 1)[0].slice(0, 200) : undefined,
  };
}

export const poolErrorListener = (err: Error) => {
  console.error(
    JSON.stringify({ level: "error", msg: "pg pool idle client error", err: describePoolError(err) }),
  );
};

pool.on("error", poolErrorListener);

export const db = drizzle(pool, { schema });

export * from "./schema";
