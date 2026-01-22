import helmet from "helmet";
import hpp from "hpp";
// import { rateLimit } from "express-rate-limit"; // Temporarily disabled

export const applySecurity = (app: any) => {
  app.use(helmet());
  app.use(hpp());
  // Rate limit temporarily disabled
  // app.use(
  //   rateLimit({
  //     windowMs: 5 * 60 * 1000,
  //     max: 300,
  //   })
  // );
};
