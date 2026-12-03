import type { Server } from "node:http";

type ShutdownLogger = {
  info(obj: object, msg: string): void;
  error(obj: object, msg: string): void;
};

export type ShutdownOptions = {
  server: Server;
  /** Anything with an async end(), normally the pg pool. */
  pool: { end(): Promise<void> };
  logger: ShutdownLogger;
  exit?: (code: number) => void;
  /** Hard deadline for in-flight requests before forcing exit. */
  timeoutMs?: number;
  /** Extra cleanup run before the pool is closed (timers, etc.). */
  beforePoolEnd?: () => void;
};

/**
 * Graceful shutdown for SIGTERM/SIGINT: stop accepting connections, let
 * in-flight requests finish (closing idle keep-alive sockets), then end the
 * DB pool and exit. A second signal while shutting down is ignored; a hard
 * timeout forces exit(1) so a stuck request can never block a redeploy.
 */
export function createShutdownHandler({
  server,
  pool,
  logger,
  exit = (code) => process.exit(code),
  timeoutMs = 10_000,
  beforePoolEnd,
}: ShutdownOptions) {
  let shuttingDown = false;
  return (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, "Shutting down");
    const forced = setTimeout(() => {
      logger.error({ signal, timeoutMs }, "Forced shutdown after timeout");
      server.closeAllConnections();
      exit(1);
    }, timeoutMs);
    forced.unref();
    server.close(async (closeError) => {
      let code = 0;
      if (closeError) {
        code = 1;
        logger.error({ err: { message: closeError.message } }, "Error closing HTTP server");
      }
      try {
        beforePoolEnd?.();
        await pool.end();
      } catch (err) {
        code = 1;
        logger.error({ err: { message: (err as Error)?.message } }, "Error closing database pool");
      }
      clearTimeout(forced);
      logger.info({ signal, code }, "Shutdown complete");
      exit(code);
    });
    server.closeIdleConnections();
  };
}
