import type { ChatCompletionResult } from "@shared/types/chat";

interface ChatApiResultProps {
  result: ChatCompletionResult | null;
  loading: boolean;
}

function prettyJson(value: unknown): string {
  return JSON.stringify(value, null, 2);
}

export function ChatApiResult({ result, loading }: ChatApiResultProps) {
  return (
    <section className="chat-api-card" aria-labelledby="chat-result-heading">
      <h3 id="chat-result-heading">LLM result</h3>
      {loading ? (
        <p className="chat-api-status">
          <span className="spinner" aria-hidden="true" />
          Waiting for the model...
        </p>
      ) : null}

      {!loading && !result ? (
        <p className="chat-api-status">Send a request to see the full model response here.</p>
      ) : null}

      {result ? (
        <div className="chat-api-result">
          <p
            className={`chat-api-result__status ${
              result.httpStatus >= 400 ? "chat-api-result__status--error" : ""
            }`}
            role="status"
          >
            OpenAI HTTP status: {result.httpStatus}
          </p>

          <div className="chat-api-result__block">
            <h4>Assistant text</h4>
            <pre className="chat-api-result__pre">{assistantText(result.response)}</pre>
          </div>

          <div className="chat-api-result__block">
            <h4>Full response</h4>
            <pre className="chat-api-result__pre">{prettyJson(result.response)}</pre>
          </div>

          <div className="chat-api-result__block">
            <h4>Request sent to OpenAI</h4>
            <pre className="chat-api-result__pre">{prettyJson(result.request)}</pre>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function assistantText(response: unknown): string {
  if (!response || typeof response !== "object") {
    return "(no assistant content)";
  }

  const choices = (response as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) {
    const error = (response as { error?: { message?: unknown } }).error;
    if (error && typeof error === "object" && typeof error.message === "string") {
      return error.message;
    }
    return "(no assistant content)";
  }

  return choices
    .map((choice, index) => {
      const message = choice && typeof choice === "object" ? (choice as { message?: unknown }).message : null;
      const content =
        message && typeof message === "object" ? (message as { content?: unknown }).content : undefined;
      const text =
        typeof content === "string"
          ? content
          : content == null
            ? "(empty content)"
            : JSON.stringify(content, null, 2);
      return choices.length > 1 ? `--- choice ${index} ---\n${text}` : text;
    })
    .join("\n\n");
}
