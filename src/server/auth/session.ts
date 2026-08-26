import type { Request } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { config } from "../config.ts";
import { pool } from "../database/connection.ts";

const PgSession = connectPgSimple(session);

export const sessionMiddleware = session({
  name: "sid",
  secret: config.sessionSecret,
  resave: false,
  saveUninitialized: false,
  rolling: true,
  store: new PgSession({
    pool,
    tableName: "session",
    createTableIfMissing: false,
  }),
  cookie: {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: "lax",
    maxAge: 1000 * 60 * 60 * 24 * 7,
  },
});

export function createAuthenticatedSession(
  req: Request,
  user: { id: number; username: string },
): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((regenerateError) => {
      if (regenerateError) {
        reject(regenerateError);
        return;
      }

      req.session.userId = user.id;
      req.session.username = user.username;
      req.session.authenticated = true;

      req.session.save((saveError) => {
        if (saveError) {
          reject(saveError);
          return;
        }
        resolve();
      });
    });
  });
}

export function destroySession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.destroy((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

export function isAuthenticatedSession(req: Request): boolean {
  return Boolean(req.session.authenticated && req.session.userId && req.session.username);
}
