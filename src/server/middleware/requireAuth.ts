import type { NextFunction, Request, Response } from "express";
import { isAuthenticatedSession } from "../auth/session.ts";

function wantsJson(req: Request): boolean {
  if (req.path.startsWith("/api") || req.originalUrl.startsWith("/api")) {
    return true;
  }

  const accept = req.headers.accept ?? "";
  return accept.includes("application/json") && !accept.includes("text/html");
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (isAuthenticatedSession(req)) {
    next();
    return;
  }

  if (wantsJson(req)) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }

  res.redirect("/login");
}
