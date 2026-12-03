import { pool } from "@workspace/db";
import app from "./app";
import { logger } from "./lib/logger";
import { createShutdownHandler } from "./lib/shutdown";
import { purgeExpiredAdNonces, revenueCatSecretsShareValue } from "./routes/shop";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

if (revenueCatSecretsShareValue()) {
  logger.warn(
    "REVENUECAT_WEBHOOK_SECRET and REVENUECAT_PRODUCTION_WEBHOOK_SECRET are identical; use distinct secrets",
  );
}

const server = app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});

// Hourly housekeeping of long-expired ad reward nonces. Failures are logged only.
const nonceCleanup = setInterval(() => {
  purgeExpiredAdNonces()
    .then((deleted) => {
      if (deleted > 0) logger.info({ deleted }, "Purged expired ad reward nonces");
    })
    .catch((err: unknown) => {
      logger.warn({ err: { message: (err as Error)?.message?.split("\n", 1)[0] } }, "Nonce cleanup failed");
    });
}, 60 * 60 * 1000);
nonceCleanup.unref();

const shutdown = createShutdownHandler({
  server,
  pool,
  logger,
  beforePoolEnd: () => clearInterval(nonceCleanup),
});
process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));
