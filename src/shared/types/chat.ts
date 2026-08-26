export type ChatResponseFormat = "text" | "json_object" | "json_schema";

export type ChatReasoningEffort = "none" | "low" | "medium" | "high";

export type ChatServiceTier = "auto" | "default" | "flex";

export interface ChatCompletionRequest {
  model: string;
  systemMessage?: string | null;
  userMessage: string;
  temperature?: number | null;
  topP?: number | null;
  n?: number | null;
  maxTokens?: number | null;
  maxCompletionTokens?: number | null;
  frequencyPenalty?: number | null;
  presencePenalty?: number | null;
  stop?: string | null;
  seed?: number | null;
  user?: string | null;
  logitBias?: string | null;
  logprobs?: boolean | null;
  topLogprobs?: number | null;
  responseFormat?: ChatResponseFormat | null;
  jsonSchema?: string | null;
  store?: boolean | null;
  reasoningEffort?: ChatReasoningEffort | null;
  serviceTier?: ChatServiceTier | null;
  tools?: string | null;
  toolChoice?: string | null;
  metadata?: string | null;
}

export interface ChatDefaults {
  model: string;
  configured: boolean;
}

export interface ChatCompletionResult {
  request: Record<string, unknown>;
  response: unknown;
  httpStatus: number;
}
