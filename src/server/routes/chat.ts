import { Router } from "express";
import { getChatPlaceholder } from "../services/chatService.ts";

export const chatRouter = Router();

chatRouter.get("/", (_req, res) => {
  res.json(getChatPlaceholder());
});
