import { Router, type Response } from "express";
import { createNewsArticle, deleteAllNewsArticles, deleteNewsArticle, listNews, runNewsUpdate } from "./news.service.ts";
import { beginNewsUpdate, finishNewsUpdate, stopNewsUpdate } from "./newsUpdateControl.ts";
import type { NewsUpdateStreamEvent } from "../../shared/types/news.ts";

export const newsRouter = Router();

function readUpdateId(body: unknown): string | undefined {
  if (!body || typeof body !== "object" || !("updateId" in body)) {
    return undefined;
  }
  const updateId = (body as { updateId?: unknown }).updateId;
  return typeof updateId === "string" && updateId.trim() ? updateId.trim() : undefined;
}

function writeUpdateEvent(res: Response, event: NewsUpdateStreamEvent): void {
  if (res.writableEnded || res.destroyed) {
    return;
  }

  res.write(`${JSON.stringify(event)}\n`);
  const flushable = res as Response & { flush?: () => void };
  flushable.flush?.();
}

newsRouter.get("/", async (_req, res, next) => {
  try {
    const news = await listNews();
    res.status(200).json({ news });
  } catch (error) {
    next(error);
  }
});

newsRouter.post("/", async (req, res, next) => {
  try {
    const news = await createNewsArticle(req.body);
    res.status(201).json({ news });
  } catch (error) {
    next(error);
  }
});

newsRouter.post("/update/stop", (req, res) => {
  stopNewsUpdate(readUpdateId(req.body));
  res.status(200).json({ success: true });
});

newsRouter.post("/update", async (req, res) => {
  const updateId = readUpdateId(req.body) ?? crypto.randomUUID();
  const signal = beginNewsUpdate(updateId);

  const abortOnDisconnect = () => {
    if (!res.writableEnded) {
      stopNewsUpdate(updateId);
    }
  };
  res.on("close", abortOnDisconnect);

  res.status(200);
  res.setHeader("Content-Type", "application/x-ndjson; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();
  res.socket?.setNoDelay(true);

  try {
    const keywords =
      req.body && typeof req.body === "object" && "keywords" in req.body
        ? (req.body as { keywords?: unknown }).keywords
        : undefined;
    const result = await runNewsUpdate(keywords, signal, (progress) => {
      writeUpdateEvent(res, { type: "progress", progress });
    });

    writeUpdateEvent(res, { type: "result", result });
  } catch (error) {
    if (signal.aborted) {
      writeUpdateEvent(res, {
        type: "result",
        result: { success: true, stopped: true },
      });
    } else {
      console.error("News update failed");
      console.error(error);
      writeUpdateEvent(res, {
        type: "result",
        result: {
          success: false,
          error: "Unable to update news. Please try again.",
        },
      });
    }
  } finally {
    res.off("close", abortOnDisconnect);
    finishNewsUpdate(updateId);
    if (!res.writableEnded) {
      res.end();
    }
  }
});

newsRouter.delete("/", async (_req, res, next) => {
  try {
    await deleteAllNewsArticles();
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

newsRouter.delete("/:id", async (req, res, next) => {
  try {
    await deleteNewsArticle(req.params.id);
    res.status(204).send();
  } catch (error) {
    next(error);
  }
});
