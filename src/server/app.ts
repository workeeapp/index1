import fs from "node:fs/promises";
import path from "node:path";
import express from "express";
import helmet from "helmet";
import { config } from "./config.ts";
import { sessionMiddleware } from "./auth/session.ts";
import { requireAuth } from "./middleware/requireAuth.ts";
import { errorHandler } from "./middleware/errorHandler.ts";
import { authRouter } from "./routes/auth.ts";
import { newsRouter } from "./news/news.routes.ts";
import { chatRouter } from "./routes/chat.ts";

const clientDistDir = path.join(config.projectRoot, "dist/client");

async function sendClientApp(_req: express.Request, res: express.Response, next: express.NextFunction) {
  try {
    const indexPath = path.join(clientDistDir, "index.html");
    await fs.access(indexPath);
    res.sendFile(indexPath);
  } catch {
    next();
  }
}

export function createApp() {
  const app = express();

  app.disable("x-powered-by");

  if (config.isProduction) {
    app.set("trust proxy", 1);
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
          fontSrc: ["'self'", "https://fonts.gstatic.com"],
          imgSrc: ["'self'", "data:"],
          connectSrc: ["'self'"],
        },
      },
    }),
  );

  app.use(express.json({ limit: "256kb" }));
  app.use(sessionMiddleware);

  app.use("/api/auth", authRouter);
  app.use("/api/news", requireAuth, newsRouter);
  app.use("/api/chat", requireAuth, chatRouter);

  app.use("/api", (_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  if (config.isProduction) {
    app.use(express.static(clientDistDir));
    app.get("/login", sendClientApp);
    app.get("/main", requireAuth, sendClientApp);
    app.get("/", requireAuth, (_req, res) => {
      res.redirect("/main");
    });
    app.get("*", requireAuth, sendClientApp);
  }

  app.use(errorHandler);

  return app;
}
