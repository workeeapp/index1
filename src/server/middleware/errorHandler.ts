import type { NextFunction, Request, Response } from "express";
import { DatabaseError } from "pg";
import { AppError } from "../errors.ts";

function isDatabaseUnavailable(error: unknown): boolean {
  if (error instanceof DatabaseError) {
    return true;
  }

  if (typeof error === "object" && error !== null && "code" in error) {
    const code = String((error as { code?: unknown }).code);
    return ["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "57P01", "57P03"].includes(code);
  }

  return false;
}

export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof AppError) {
    console.warn(`Request rejected (${error.statusCode}): ${error.message}`);
    res.status(error.statusCode).json({ error: error.message });
    return;
  }

  console.error("Request failed");
  console.error(error);

  if (isDatabaseUnavailable(error)) {
    res.status(503).json({
      error: "Service temporarily unavailable. Please try again later.",
    });
    return;
  }

  res.status(500).json({
    error: "Something went wrong. Please try again later.",
  });
}
