import * as Sentry from "@sentry/node";
import { env } from "./environment";

export const initSentry = () => {
  Sentry.init({
    dsn: env.SENTRY_DSN,
    tracesSampleRate: 1.0,
    sendDefaultPii: true,
  });
};
