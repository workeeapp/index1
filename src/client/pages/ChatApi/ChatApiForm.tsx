import { useState, type FormEvent, type ReactNode } from "react";
import type { ChatCompletionRequest } from "@shared/types/chat";
import { ParamExamples, ParamHint } from "./ParamHint.tsx";

export interface ChatFormValues {
  model: string;
  systemMessage: string;
  userMessage: string;
  temperature: string;
  topP: string;
  n: string;
  maxTokens: string;
  maxCompletionTokens: string;
  frequencyPenalty: string;
  presencePenalty: string;
  stop: string;
  seed: string;
  user: string;
  logitBias: string;
  logprobs: boolean;
  topLogprobs: string;
  responseFormat: "" | "text" | "json_object" | "json_schema";
  jsonSchema: string;
  store: boolean;
  reasoningEffort: "" | "none" | "low" | "medium" | "high";
  serviceTier: "" | "auto" | "default" | "flex";
  tools: string;
  toolChoice: string;
  metadata: string;
}

interface ChatApiFormProps {
  values: ChatFormValues;
  submitting: boolean;
  formError: string | null;
  onChange: (name: keyof ChatFormValues, value: string | boolean) => void;
  onSubmit: (request: ChatCompletionRequest) => Promise<void>;
}

function optionalNumber(value: string): number | undefined {
  const trimmed = value.trim();
  return trimmed === "" ? undefined : Number(trimmed);
}

function optionalText(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

export function toChatRequest(values: ChatFormValues): ChatCompletionRequest {
  return {
    model: values.model.trim(),
    systemMessage: optionalText(values.systemMessage),
    userMessage: values.userMessage.trim(),
    temperature: optionalNumber(values.temperature),
    topP: optionalNumber(values.topP),
    n: optionalNumber(values.n),
    maxTokens: optionalNumber(values.maxTokens),
    maxCompletionTokens: optionalNumber(values.maxCompletionTokens),
    frequencyPenalty: optionalNumber(values.frequencyPenalty),
    presencePenalty: optionalNumber(values.presencePenalty),
    stop: optionalText(values.stop),
    seed: optionalNumber(values.seed),
    user: optionalText(values.user),
    logitBias: optionalText(values.logitBias),
    logprobs: values.logprobs ? true : undefined,
    topLogprobs: optionalNumber(values.topLogprobs),
    responseFormat: values.responseFormat || undefined,
    jsonSchema: optionalText(values.jsonSchema),
    store: values.store ? true : undefined,
    reasoningEffort: values.reasoningEffort || undefined,
    serviceTier: values.serviceTier || undefined,
    tools: optionalText(values.tools),
    toolChoice: optionalText(values.toolChoice),
    metadata: optionalText(values.metadata),
  };
}

export function ChatApiForm({ values, submitting, formError, onChange, onSubmit }: ChatApiFormProps) {
  const [fieldError, setFieldError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFieldError(null);

    if (!values.model.trim()) {
      setFieldError("Model is required.");
      return;
    }
    if (!values.userMessage.trim()) {
      setFieldError("User message is required.");
      return;
    }
    if (values.responseFormat === "json_schema" && !values.jsonSchema.trim()) {
      setFieldError("JSON schema is required when Response format is json_schema.");
      return;
    }
    if (
      values.jsonSchema.trim() &&
      (values.responseFormat === "text" || values.responseFormat === "json_object")
    ) {
      setFieldError("JSON schema is only sent when Response format is json_schema.");
      return;
    }

    await onSubmit(toChatRequest(values));
  }

  return (
    <section className="chat-api-card" aria-labelledby="chat-form-heading">
      <h3 id="chat-form-heading">Request</h3>
      <p className="chat-api-lead">
        Fill in the prompt and any Chat Completions parameters. Empty optional fields are omitted from
        the request.
      </p>

      <form className="chat-api-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <Field
          id="chat-model"
          label="Model"
          hint="The model ID sent to OpenAI, for example gpt-4.1-mini."
        >
          <input
            id="chat-model"
            name="model"
            type="text"
            value={values.model}
            onChange={(event) => onChange("model", event.target.value)}
            required
            disabled={submitting}
          />
        </Field>

        <Field
          id="chat-system"
          label="System message"
          hint="Optional system instruction. Sent as a messages entry with role system."
          examples={["You are a concise assistant.", "You are a Hebrew-speaking news editor."]}
        >
          <textarea
            id="chat-system"
            name="systemMessage"
            rows={3}
            value={values.systemMessage}
            onChange={(event) => onChange("systemMessage", event.target.value)}
            disabled={submitting}
          />
        </Field>

        <Field
          id="chat-user"
          label="User message"
          hint="The user prompt. Sent as a messages entry with role user. Required."
        >
          <textarea
            id="chat-user"
            name="userMessage"
            rows={6}
            value={values.userMessage}
            onChange={(event) => onChange("userMessage", event.target.value)}
            required
            disabled={submitting}
          />
        </Field>

        {fieldError || formError ? (
          <p className="form-error" role="alert">
            {fieldError ?? formError}
          </p>
        ) : null}

        <div className="chat-api-form__actions">
          <button className="button button--primary" type="submit" disabled={submitting}>
            {submitting ? (
              <>
                <span className="spinner spinner--on-dark" aria-hidden="true" />
                Sending...
              </>
            ) : (
              "Send to LLM"
            )}
          </button>
        </div>

        <div className="chat-api-form__row">
          <Field
            id="chat-temperature"
            label="Temperature"
            hint="Sampling temperature from 0 to 2. Higher values make output more random; lower values make it more focused."
            examples={["0", "0.7"]}
          >
            <input
              id="chat-temperature"
              name="temperature"
              type="number"
              min={0}
              max={2}
              step="0.1"
              value={values.temperature}
              onChange={(event) => onChange("temperature", event.target.value)}
              disabled={submitting}
              placeholder="omit"
            />
          </Field>

          <Field
            id="chat-top-p"
            label="Top P"
            hint="Nucleus sampling. The model considers tokens with top_p probability mass. Use this or temperature, not both aggressively."
            examples={["0.1", "0.9"]}
          >
            <input
              id="chat-top-p"
              name="topP"
              type="number"
              min={0}
              max={1}
              step="0.05"
              value={values.topP}
              onChange={(event) => onChange("topP", event.target.value)}
              disabled={submitting}
              placeholder="omit"
            />
          </Field>
        </div>

        <div className="chat-api-form__row">
          <Field
            id="chat-n"
            label="N"
            hint="How many chat completion choices to generate for this prompt."
            examples={["1", "3"]}
          >
            <input
              id="chat-n"
              name="n"
              type="number"
              min={1}
              max={16}
              step={1}
              value={values.n}
              onChange={(event) => onChange("n", event.target.value)}
              disabled={submitting}
              placeholder="omit"
            />
          </Field>

          <Field
            id="chat-max-tokens"
            label="Max tokens"
            hint="Maximum tokens in the completion for models that still accept max_tokens. Leave empty to use the model default."
            examples={["256", "1024"]}
          >
            <input
              id="chat-max-tokens"
              name="maxTokens"
              type="number"
              min={1}
              step={1}
              value={values.maxTokens}
              onChange={(event) => onChange("maxTokens", event.target.value)}
              disabled={submitting}
              placeholder="omit"
            />
          </Field>
        </div>

        <div className="chat-api-form__row">
          <Field
            id="chat-max-completion"
            label="Max completion tokens"
            hint="Upper bound for generated tokens, including visible output and reasoning tokens. Preferred by newer models over max_tokens."
            examples={["256", "4096"]}
          >
            <input
              id="chat-max-completion"
              name="maxCompletionTokens"
              type="number"
              min={1}
              step={1}
              value={values.maxCompletionTokens}
              onChange={(event) => onChange("maxCompletionTokens", event.target.value)}
              disabled={submitting}
              placeholder="omit"
            />
          </Field>

          <Field
            id="chat-seed"
            label="Seed"
            hint="Integer seed for best-effort deterministic sampling. OpenAI does not guarantee bit-identical results."
            examples={["42", "123456"]}
          >
            <input
              id="chat-seed"
              name="seed"
              type="number"
              step={1}
              value={values.seed}
              onChange={(event) => onChange("seed", event.target.value)}
              disabled={submitting}
              placeholder="omit"
            />
          </Field>
        </div>

        <div className="chat-api-form__row">
          <Field
            id="chat-frequency"
            label="Frequency penalty"
            hint="Number from -2.0 to 2.0. Positive values penalize tokens based on how often they already appeared, reducing repetition."
            examples={["0", "0.8"]}
          >
            <input
              id="chat-frequency"
              name="frequencyPenalty"
              type="number"
              min={-2}
              max={2}
              step="0.1"
              value={values.frequencyPenalty}
              onChange={(event) => onChange("frequencyPenalty", event.target.value)}
              disabled={submitting}
              placeholder="omit"
            />
          </Field>

          <Field
            id="chat-presence"
            label="Presence penalty"
            hint="Number from -2.0 to 2.0. Positive values penalize tokens that have appeared at all, encouraging new topics."
            examples={["0", "0.6"]}
          >
            <input
              id="chat-presence"
              name="presencePenalty"
              type="number"
              min={-2}
              max={2}
              step="0.1"
              value={values.presencePenalty}
              onChange={(event) => onChange("presencePenalty", event.target.value)}
              disabled={submitting}
              placeholder="omit"
            />
          </Field>
        </div>

        <Field
          id="chat-stop"
          label="Stop"
          hint="Up to a few stop sequences. Separate with commas or new lines. Generation stops if the model emits one of them."
          examples={["END", "###, STOP"]}
        >
          <input
            id="chat-stop"
            name="stop"
            type="text"
            value={values.stop}
            onChange={(event) => onChange("stop", event.target.value)}
            disabled={submitting}
            placeholder="END, STOP"
          />
        </Field>

        <div className="chat-api-form__row">
          <Field
            id="chat-response-format"
            label="Response format"
            hint="text is the default. json_object returns any valid JSON object. json_schema locks the result to the JSON schema you provide below."
            examples={["json_object", "json_schema"]}
          >
            <select
              id="chat-response-format"
              name="responseFormat"
              value={values.responseFormat}
              onChange={(event) => onChange("responseFormat", event.target.value)}
              disabled={submitting}
            >
              <option value="">omit</option>
              <option value="text">text</option>
              <option value="json_object">json_object</option>
              <option value="json_schema">json_schema</option>
            </select>
          </Field>

          <Field
            id="chat-reasoning"
            label="Reasoning effort"
            hint="For reasoning models: how much internal reasoning to use (none, low, medium, high). Ignored by models that do not support it."
            examples={["low", "high"]}
          >
            <select
              id="chat-reasoning"
              name="reasoningEffort"
              value={values.reasoningEffort}
              onChange={(event) => onChange("reasoningEffort", event.target.value)}
              disabled={submitting}
            >
              <option value="">omit</option>
              <option value="none">none</option>
              <option value="low">low</option>
              <option value="medium">medium</option>
              <option value="high">high</option>
            </select>
          </Field>
        </div>

        <Field
          id="chat-json-schema"
          label="JSON schema"
          hint="Used when Response format is json_schema. Paste a JSON Schema object, or a wrapper with name, strict, and schema. Strict structured output is enabled by default."
          examples={[
            '{"type":"object","properties":{"summary":{"type":"string"},"keywords":{"type":"array","items":{"type":"string"}}},"required":["summary","keywords"],"additionalProperties":false}',
            '{"name":"article","strict":true,"schema":{"type":"object","properties":{"title":{"type":"string"},"score":{"type":"number"}},"required":["title","score"],"additionalProperties":false}}',
          ]}
        >
          <textarea
            id="chat-json-schema"
            name="jsonSchema"
            rows={8}
            value={values.jsonSchema}
            onChange={(event) => onChange("jsonSchema", event.target.value)}
            disabled={submitting}
            placeholder='{"type":"object","properties":{"summary":{"type":"string"}},"required":["summary"],"additionalProperties":false}'
          />
        </Field>

        <div className="chat-api-form__row">
          <Field
            id="chat-service-tier"
            label="Service tier"
            hint="auto lets OpenAI choose. default is the standard scale tier. flex can be cheaper with higher latency where supported."
            examples={["auto", "default"]}
          >
            <select
              id="chat-service-tier"
              name="serviceTier"
              value={values.serviceTier}
              onChange={(event) => onChange("serviceTier", event.target.value)}
              disabled={submitting}
            >
              <option value="">omit</option>
              <option value="auto">auto</option>
              <option value="default">default</option>
              <option value="flex">flex</option>
            </select>
          </Field>

          <Field
            id="chat-end-user"
            label="User"
            hint="A unique identifier for the end user. OpenAI can use this for abuse detection and monitoring."
            examples={["user-123", "session-abc"]}
          >
            <input
              id="chat-end-user"
              name="user"
              type="text"
              value={values.user}
              onChange={(event) => onChange("user", event.target.value)}
              disabled={submitting}
            />
          </Field>
        </div>

        <div className="chat-api-form__checks">
          <label className="chat-api-check">
            <input
              type="checkbox"
              checked={values.logprobs}
              onChange={(event) => onChange("logprobs", event.target.checked)}
              disabled={submitting}
            />
            <span>Logprobs</span>
            <ParamHint
              id="hint-logprobs"
              label="Logprobs"
              text="When enabled, the response includes log probabilities of output tokens."
            />
            <ParamExamples
              id="examples-logprobs"
              label="Logprobs"
              examples={["true", "omit / false"]}
            />
          </label>
          <label className="chat-api-check">
            <input
              type="checkbox"
              checked={values.store}
              onChange={(event) => onChange("store", event.target.checked)}
              disabled={submitting}
            />
            <span>Store</span>
            <ParamHint
              id="hint-store"
              label="Store"
              text="When true, OpenAI may store the request for distillation or evals, depending on organization settings."
            />
            <ParamExamples id="examples-store" label="Store" examples={["true", "omit / false"]} />
          </label>
        </div>

        <Field
          id="chat-top-logprobs"
          label="Top logprobs"
          hint="Number from 0 to 20. Requires logprobs. Returns the most likely tokens at each position with their log probabilities."
          examples={["2", "5"]}
        >
          <input
            id="chat-top-logprobs"
            name="topLogprobs"
            type="number"
            min={0}
            max={20}
            step={1}
            value={values.topLogprobs}
            onChange={(event) => onChange("topLogprobs", event.target.value)}
            disabled={submitting}
            placeholder="omit"
          />
        </Field>

        <Field
          id="chat-logit-bias"
          label="Logit bias"
          hint='JSON object mapping token IDs to bias values from -100 to 100, for example {"50256": -100}.'
          examples={['{"50256": -100}', '{"11": 5}']}
        >
          <textarea
            id="chat-logit-bias"
            name="logitBias"
            rows={3}
            value={values.logitBias}
            onChange={(event) => onChange("logitBias", event.target.value)}
            disabled={submitting}
            placeholder='{"50256": -100}'
          />
        </Field>

        <Field
          id="chat-tools"
          label="Tools"
          hint="JSON array of tool definitions in OpenAI Chat Completions format. Leave empty if you are not using tools."
          examples={[
            '[{"type":"function","function":{"name":"get_weather","parameters":{"type":"object","properties":{"city":{"type":"string"}}}}}]',
            '[{"type":"function","function":{"name":"search_news","parameters":{"type":"object","properties":{"query":{"type":"string"}}}}}]',
          ]}
        >
          <textarea
            id="chat-tools"
            name="tools"
            rows={4}
            value={values.tools}
            onChange={(event) => onChange("tools", event.target.value)}
            disabled={submitting}
            placeholder='[{"type":"function","function":{"name":"...","parameters":{}}}]'
          />
        </Field>

        <Field
          id="chat-tool-choice"
          label="Tool choice"
          hint='none, auto, required, or a JSON object such as {"type":"function","function":{"name":"my_tool"}}.'
          examples={["auto", '{"type":"function","function":{"name":"get_weather"}}']}
        >
          <input
            id="chat-tool-choice"
            name="toolChoice"
            type="text"
            value={values.toolChoice}
            onChange={(event) => onChange("toolChoice", event.target.value)}
            disabled={submitting}
            placeholder="auto"
          />
        </Field>

        <Field
          id="chat-metadata"
          label="Metadata"
          hint="JSON object of string key/value pairs attached to the request for your own tracking."
          examples={['{"source":"chat-api-tab"}', '{"userId":"42"}']}
        >
          <textarea
            id="chat-metadata"
            name="metadata"
            rows={3}
            value={values.metadata}
            onChange={(event) => onChange("metadata", event.target.value)}
            disabled={submitting}
            placeholder='{"source":"chat-api-tab"}'
          />
        </Field>

      </form>
    </section>
  );
}

function Field({
  id,
  label,
  hint,
  examples,
  children,
}: {
  id: string;
  label: string;
  hint: string;
  examples?: [string, string];
  children: ReactNode;
}) {
  return (
    <div className="field">
      <div className="field__label-row">
        <label htmlFor={id}>{label}</label>
        <ParamHint id={`hint-${id}`} label={label} text={hint} />
        {examples ? (
          <ParamExamples id={`examples-${id}`} label={label} examples={examples} />
        ) : null}
      </div>
      {children}
    </div>
  );
}
