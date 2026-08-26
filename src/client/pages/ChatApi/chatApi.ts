import type { ChatCompletionRequest, ChatCompletionResult, ChatDefaults } from "@shared/types/chat";
import { apiFetch } from "../../lib/client.ts";

export async function fetchChatDefaults(): Promise<ChatDefaults> {
  return apiFetch<ChatDefaults>("/api/chat");
}

export async function sendChatCompletion(body: ChatCompletionRequest): Promise<ChatCompletionResult> {
  return apiFetch<ChatCompletionResult>("/api/chat", {
    method: "POST",
    body: JSON.stringify(body),
  });
}
