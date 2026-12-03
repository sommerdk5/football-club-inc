import express, { type Express } from "express";
import cors from "cors";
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
// CORS is intentionally left open: restricting origins is an owner decision.
app.use(cors());
// All clients (app + RevenueCat) send JSON; AdMob SSV is a GET. No form bodies.
app.use(express.json());

app.use("/api", router);

app.use(jsonNotFound);
app.use(createJsonErrorHandler(logger));

export default app;
