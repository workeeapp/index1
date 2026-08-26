import { useEffect, useState } from "react";
import type { ChatCompletionRequest, ChatCompletionResult } from "@shared/types/chat";
import { ApiError } from "../../lib/client.ts";
import { fetchChatDefaults, sendChatCompletion } from "./chatApi.ts";
import { ChatApiForm, type ChatFormValues } from "./ChatApiForm.tsx";
import { ChatApiResult } from "./ChatApiResult.tsx";
import "./ChatApi.css";

const DEFAULT_MODEL = "gpt-4.1-mini";
const DEFAULT_USER_MESSAGE = "Explain what a REST API is in two sentences.";

function emptyForm(model = DEFAULT_MODEL): ChatFormValues {
  return {
    model,
    systemMessage: "",
    userMessage: DEFAULT_USER_MESSAGE,
    temperature: "",
    topP: "",
    n: "",
    maxTokens: "",
    maxCompletionTokens: "",
    frequencyPenalty: "",
    presencePenalty: "",
    stop: "",
    seed: "",
    user: "",
    logitBias: "",
    logprobs: false,
    topLogprobs: "",
    responseFormat: "",
    jsonSchema: "",
    store: false,
    reasoningEffort: "",
    serviceTier: "",
    tools: "",
    toolChoice: "",
    metadata: "",
  };
}

export function ChatApiPage() {
  const [values, setValues] = useState<ChatFormValues>(emptyForm());
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<ChatCompletionResult | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDefaults() {
      try {
        const defaults = await fetchChatDefaults();
        if (cancelled) {
          return;
        }
        setConfigured(defaults.configured);
        setValues((current) => ({
          ...current,
          model: defaults.model || current.model || DEFAULT_MODEL,
        }));
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error instanceof ApiError ? error.message : "Unable to load Chat API defaults.",
          );
        }
      }
    }

    void loadDefaults();
    return () => {
      cancelled = true;
    };
  }, []);

  function updateField(name: keyof ChatFormValues, value: string | boolean) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(request: ChatCompletionRequest) {
    setFormError(null);
    setSubmitting(true);

    try {
      const payload = await sendChatCompletion(request);
      setResult(payload);
    } catch (error) {
      setFormError(
        error instanceof ApiError
          ? error.status >= 500 || error.status === 0
            ? "Unable to send the request. Please try again."
            : error.message
          : "Unable to send the request. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="chat-api-page">
      <section className="chat-api-card chat-api-card--intro" aria-labelledby="chat-heading">
        <h2 id="chat-heading">Chat API</h2>
        <p>
          Send a Chat Completions request to the configured OpenAI model. The full JSON response is
          shown below the form.
        </p>
        {configured === false ? (
          <p className="form-error" role="status">
            OpenAI is not configured. Set OPENAI_API_KEY on the server before sending requests.
          </p>
        ) : null}
        {loadError ? (
          <p className="form-error" role="alert">
            {loadError}
          </p>
        ) : null}
      </section>

      <div className="chat-api-layout">
        <ChatApiForm
          values={values}
          submitting={submitting}
          formError={formError}
          onChange={updateField}
          onSubmit={handleSubmit}
        />
        <ChatApiResult result={result} loading={submitting} />
      </div>
    </div>
  );
}
