import { z } from "zod";
import { config } from "../config.ts";
import { AppError } from "../errors.ts";
import type { ChatCompletionRequest, ChatCompletionResult, ChatDefaults } from "../../shared/types/chat.ts";

const OPENAI_TIMEOUT_MS = 120_000;
const USER_MESSAGE_MAX = 32_000;
const SYSTEM_MESSAGE_MAX = 16_000;
const MODEL_MAX = 200;
const JSON_FIELD_MAX = 16_000;

const optionalTrimmed = (max: number, label: string) =>
  z
    .union([z.string(), z.null(), z.undefined()])
    .transform((value) => {
      if (value == null) {
        return undefined;
      }
      const trimmed = value.trim();
      return trimmed === "" ? undefined : trimmed;
    })
    .refine((value) => value === undefined || value.length <= max, {
      message: `${label} must be ${max} characters or fewer.`,
    });

const optionalNumber = (min: number, max: number, label: string, integer = false) =>
  z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .transform((value, ctx) => {
      if (value == null || value === "") {
        return undefined;
      }
      const parsed = typeof value === "number" ? value : Number(value);
      if (!Number.isFinite(parsed)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} must be a number.` });
        return z.NEVER;
      }
      if (integer && !Number.isInteger(parsed)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${label} must be a whole number.` });
        return z.NEVER;
      }
      if (parsed < min || parsed > max) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `${label} must be between ${min} and ${max}.`,
        });
        return z.NEVER;
      }
      return parsed;
    });

const optionalBoolean = z
  .union([z.boolean(), z.null(), z.undefined()])
  .transform((value) => (value == null ? undefined : value));

const chatRequestSchema = z.object({
  model: z.string().trim().min(1, "Model is required.").max(MODEL_MAX),
  systemMessage: optionalTrimmed(SYSTEM_MESSAGE_MAX, "System message"),
  userMessage: z
    .string()
    .trim()
    .min(1, "User message is required.")
    .max(USER_MESSAGE_MAX, `User message must be ${USER_MESSAGE_MAX} characters or fewer.`),
  temperature: optionalNumber(0, 2, "Temperature"),
  topP: optionalNumber(0, 1, "Top P"),
  n: optionalNumber(1, 16, "N", true),
  maxTokens: optionalNumber(1, 128_000, "Max tokens", true),
  maxCompletionTokens: optionalNumber(1, 128_000, "Max completion tokens", true),
  frequencyPenalty: optionalNumber(-2, 2, "Frequency penalty"),
  presencePenalty: optionalNumber(-2, 2, "Presence penalty"),
  stop: optionalTrimmed(500, "Stop"),
  seed: optionalNumber(-2_147_483_648, 2_147_483_647, "Seed", true),
  user: optionalTrimmed(256, "User"),
  logitBias: optionalTrimmed(JSON_FIELD_MAX, "Logit bias"),
  logprobs: optionalBoolean,
  topLogprobs: optionalNumber(0, 20, "Top logprobs", true),
  responseFormat: z
    .union([
      z.literal("text"),
      z.literal("json_object"),
      z.literal("json_schema"),
      z.null(),
      z.undefined(),
      z.literal(""),
    ])
    .transform((value) => (value === "" || value == null ? undefined : value)),
  jsonSchema: optionalTrimmed(JSON_FIELD_MAX, "JSON schema"),
  store: optionalBoolean,
  reasoningEffort: z
    .union([
      z.literal("none"),
      z.literal("low"),
      z.literal("medium"),
      z.literal("high"),
      z.null(),
      z.undefined(),
      z.literal(""),
    ])
    .transform((value) => (value === "" || value == null ? undefined : value)),
  serviceTier: z
    .union([
      z.literal("auto"),
      z.literal("default"),
      z.literal("flex"),
      z.null(),
      z.undefined(),
      z.literal(""),
    ])
    .transform((value) => (value === "" || value == null ? undefined : value)),
  tools: optionalTrimmed(JSON_FIELD_MAX, "Tools"),
  toolChoice: optionalTrimmed(500, "Tool choice"),
  metadata: optionalTrimmed(JSON_FIELD_MAX, "Metadata"),
});

function parseJsonField(value: string | undefined, label: string): unknown {
  if (value === undefined) {
    return undefined;
  }
  try {
    return JSON.parse(value);
  } catch {
    throw new AppError(400, `${label} must be valid JSON.`);
  }
}

function parseStop(value: string | undefined): string | string[] | undefined {
  if (value === undefined) {
    return undefined;
  }
  const parts = value
    .split(/[\n,]/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) {
    return undefined;
  }
  return parts.length === 1 ? parts[0] : parts;
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function buildJsonSchemaFormat(jsonSchemaText: string | undefined): Record<string, unknown> {
  const parsed = parseJsonField(jsonSchemaText, "JSON schema");
  if (!isJsonObject(parsed)) {
    throw new AppError(400, "JSON schema must be a JSON object.");
  }

  if (isJsonObject(parsed.schema)) {
    const name = typeof parsed.name === "string" && parsed.name.trim() ? parsed.name.trim() : "result";
    const jsonSchema: Record<string, unknown> = {
      name,
      strict: parsed.strict !== false,
      schema: parsed.schema,
    };
    if (typeof parsed.description === "string" && parsed.description.trim()) {
      jsonSchema.description = parsed.description.trim();
    }
    return { type: "json_schema", json_schema: jsonSchema };
  }

  return {
    type: "json_schema",
    json_schema: {
      name: "result",
      strict: true,
      schema: parsed,
    },
  };
}

function buildResponseFormat(
  format: ChatCompletionRequest["responseFormat"],
  jsonSchemaText: string | undefined,
): Record<string, unknown> | undefined {
  if (format === "json_schema" || (jsonSchemaText && !format)) {
    if (!jsonSchemaText) {
      throw new AppError(400, "JSON schema is required when Response format is json_schema.");
    }
    return buildJsonSchemaFormat(jsonSchemaText);
  }

  if (jsonSchemaText && (format === "text" || format === "json_object")) {
    throw new AppError(400, "JSON schema is only sent when Response format is json_schema.");
  }

  if (format === "text" || format === "json_object") {
    return { type: format };
  }

  return undefined;
}

function parseToolChoice(value: string | undefined): unknown {
  if (value === undefined) {
    return undefined;
  }
  if (value === "none" || value === "auto" || value === "required") {
    return value;
  }
  return parseJsonField(value, "Tool choice");
}

function buildOpenAiBody(input: ChatCompletionRequest): Record<string, unknown> {
  const messages: Array<{ role: "system" | "user"; content: string }> = [];
  if (input.systemMessage) {
    messages.push({ role: "system", content: input.systemMessage });
  }
  messages.push({ role: "user", content: input.userMessage });

  const body: Record<string, unknown> = {
    model: input.model,
    messages,
    stream: false,
  };

  if (input.temperature !== undefined) {
    body.temperature = input.temperature;
  }
  if (input.topP !== undefined) {
    body.top_p = input.topP;
  }
  if (input.n !== undefined) {
    body.n = input.n;
  }
  if (input.maxTokens !== undefined) {
    body.max_tokens = input.maxTokens;
  }
  if (input.maxCompletionTokens !== undefined) {
    body.max_completion_tokens = input.maxCompletionTokens;
  }
  if (input.frequencyPenalty !== undefined) {
    body.frequency_penalty = input.frequencyPenalty;
  }
  if (input.presencePenalty !== undefined) {
    body.presence_penalty = input.presencePenalty;
  }
  const stop = parseStop(input.stop ?? undefined);
  if (stop !== undefined) {
    body.stop = stop;
  }
  if (input.seed !== undefined) {
    body.seed = input.seed;
  }
  if (input.user) {
    body.user = input.user;
  }
  const logitBias = parseJsonField(input.logitBias ?? undefined, "Logit bias");
  if (logitBias !== undefined) {
    body.logit_bias = logitBias;
  }
  if (input.logprobs !== undefined) {
    body.logprobs = input.logprobs;
  }
  if (input.topLogprobs !== undefined) {
    body.top_logprobs = input.topLogprobs;
  }
  const responseFormat = buildResponseFormat(input.responseFormat, input.jsonSchema ?? undefined);
  if (responseFormat) {
    body.response_format = responseFormat;
  }
  if (input.store !== undefined) {
    body.store = input.store;
  }
  if (input.reasoningEffort) {
    body.reasoning_effort = input.reasoningEffort;
  }
  if (input.serviceTier) {
    body.service_tier = input.serviceTier;
  }
  const tools = parseJsonField(input.tools ?? undefined, "Tools");
  if (tools !== undefined) {
    body.tools = tools;
  }
  const toolChoice = parseToolChoice(input.toolChoice ?? undefined);
  if (toolChoice !== undefined) {
    body.tool_choice = toolChoice;
  }
  const metadata = parseJsonField(input.metadata ?? undefined, "Metadata");
  if (metadata !== undefined) {
    body.metadata = metadata;
  }

  return body;
}

export function getChatDefaults(): ChatDefaults {
  return {
    model: config.openaiModel,
    configured: Boolean(config.openaiApiKey),
  };
}

export async function completeChat(input: unknown): Promise<ChatCompletionResult> {
  const parsed = chatRequestSchema.safeParse(input);
  if (!parsed.success) {
    throw new AppError(400, parsed.error.issues[0]?.message ?? "Invalid chat request.");
  }

  const apiKey = config.openaiApiKey;
  if (!apiKey) {
    throw new AppError(503, "OpenAI is not configured.");
  }

  const request = buildOpenAiBody(parsed.data);

  let response: Response;
  try {
    response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      signal: AbortSignal.timeout(OPENAI_TIMEOUT_MS),
      body: JSON.stringify(request),
    });
  } catch (error) {
    console.error("OpenAI chat request failed");
    console.error(error);
    throw new AppError(502, "Unable to reach OpenAI. Please try again.");
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    payload = { error: "OpenAI returned a non-JSON response." };
  }

  return {
    request,
    response: payload,
    httpStatus: response.status,
  };
}
