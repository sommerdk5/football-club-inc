import type { ErrorRequestHandler, RequestHandler } from "express";

/**
 * Baseline security headers for a JSON-only API. Implemented by hand (no helmet
 * dependency). The API never serves HTML, so it may refuse to be framed or to
 * load any sub-resources at all.
 */
export const securityHeaders: RequestHandler = (_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  next();
};

/** JSON 404 for anything that no route handled (instead of Express' HTML page). */
export const jsonNotFound: RequestHandler = (_req, res) => {
  res.status(404).json({ error: "Not found." });
};

type ErrorLogger = { error(obj: object, msg: string): void };

const CLIENT_ERROR_MESSAGES: Record<number, string> = {
  400: "Invalid request.",
  401: "Unauthorized.",
  403: "Forbidden.",
  404: "Not found.",
  405: "Method not allowed.",
  413: "Request body too large.",
  415: "Unsupported content type.",
};

function firstLine(value: unknown, max = 300) {
  if (typeof value !== "string") return undefined;
  // DrizzleQueryError messages are "Failed query: <sql>\nparams: <values>".
  // Only ever keep the first line, and never anything after "params:".
  const line = value.split("\n", 1)[0].split(/\bparams:/i, 1)[0];
  return line.slice(0, max);
}

/**
 * Returns a log-safe summary of an error: name, codes, first message line and
 * stack *frames* only. Never includes SQL parameters, pg `detail`/`where`
 * (which can contain row values such as token hashes), request bodies or
 * headers.
 */
export function describeErrorForLog(err: unknown) {
  const e = (err ?? {}) as Record<string, unknown>;
  const cause = (e.cause ?? undefined) as Record<string, unknown> | undefined;
  const stack =
    typeof e.stack === "string"
      ? e.stack
          .split("\n")
          .filter((line) => /^\s+at\s/.test(line))
          .slice(0, 15)
          .join("\n")
      : undefined;
  return {
    name: typeof e.name === "string" ? e.name : "Error",
    message: firstLine(e.message),
    code: typeof e.code === "string" ? e.code : undefined,
    type: typeof e.type === "string" ? e.type : undefined,
    cause: cause
      ? {
          name: typeof cause.name === "string" ? cause.name : undefined,
          code: typeof cause.code === "string" ? cause.code : undefined,
          message: firstLine(cause.message),
        }
      : undefined,
    stack,
  };
}

function errorStatus(err: unknown) {
  const e = (err ?? {}) as { status?: unknown; statusCode?: unknown };
  const status = Number(e.status ?? e.statusCode);
  return Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500;
}

/**
 * Final error handler: always answers `{ error }` JSON without stack traces,
 * SQL or parameters, and logs a sanitized summary server-side.
 */
export function createJsonErrorHandler(fallbackLogger: ErrorLogger): ErrorRequestHandler {
  return (err, req, res, next) => {
    if (res.headersSent) return next(err);
    const status = errorStatus(err);
    const log = ((req as { log?: ErrorLogger }).log ?? fallbackLogger);
    if (status >= 500) {
      log.error({ err: describeErrorForLog(err), status }, "Unhandled request error");
    }
    res
      .status(status)
      .json({ error: status >= 500 ? "Internal server error." : CLIENT_ERROR_MESSAGES[status] ?? "Request rejected." });
  };
}
