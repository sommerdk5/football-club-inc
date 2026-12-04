import express, { type Express } from "express";
import cors from "cors";
import { corsOptions } from "./middlewares/cors";
import { createTrustProxy, describeForwardingChain, trustProxyConfig } from "./middlewares/rate-limit";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import {
  createJsonErrorHandler,
  jsonNotFound,
  securityHeaders,
} from "./middlewares/security";

const app: Express = express();

app.disable("x-powered-by");
// req.ip (used as the rate-limit key) only honours X-Forwarded-For entries
// appended by trusted proxies; see createTrustProxy / TRUST_PROXY_HOPS.
const trustProxy = trustProxyConfig();
app.set("trust proxy", createTrustProxy(trustProxy));

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(securityHeaders);
// Log the shape of the forwarding chain (never addresses) once per process so
// the trust proxy configuration can be verified on staging.
let forwardingChainLogged = false;
app.use((req, _res, next) => {
  if (!forwardingChainLogged && req.headers["x-forwarded-for"] !== undefined) {
    forwardingChainLogged = true;
    logger.info({ forwardingChain: describeForwardingChain(req), trustProxyHops: trustProxy.hops,
      trustProxyCidrs: trustProxy.cidrs.length }, "Client IP derivation");
  }
  next();
});
// Cross-origin browser access only for CORS_ALLOWED_ORIGINS (default: none).
// Native apps and server-to-server webhooks send no Origin and are unaffected.
app.use(cors(corsOptions()));
// All clients (app + RevenueCat) send JSON; AdMob SSV is a GET. No form bodies.
app.use(express.json());

app.use("/api", router);

app.use(jsonNotFound);
app.use(createJsonErrorHandler(logger));

export default app;
