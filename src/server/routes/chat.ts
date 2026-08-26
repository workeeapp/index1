import { Router } from "express";
import { completeChat, getChatDefaults } from "../services/chatService.ts";

export const chatRouter = Router();

chatRouter.get("/", (_req, res) => {
  res.json(getChatDefaults());
});

chatRouter.post("/", async (req, res, next) => {
  try {
    const result = await completeChat(req.body);
    res.status(200).json(result);
  } catch (error) {
    next(error);
  }
});
