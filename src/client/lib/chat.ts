import type { ChatPayload } from "@shared/types";
import { apiFetch } from "./client.ts";

export async function fetchChatStatus(): Promise<ChatPayload> {
  return apiFetch<ChatPayload>("/api/chat");
}
