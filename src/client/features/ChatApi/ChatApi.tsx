import { useEffect, useState } from "react";
import { fetchChatStatus } from "../../lib/chat.ts";
import { ApiError } from "../../lib/client.ts";
import "./ChatApi.css";

export function ChatApi() {
  const [message, setMessage] = useState("Chat API functionality will be implemented here.");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const payload = await fetchChatStatus();
        if (!cancelled) {
          setMessage(payload.message);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof ApiError
              ? loadError.message
              : "Unable to load Chat API right now.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="feature-panel" aria-labelledby="chat-heading">
      <h2 id="chat-heading">Chat API</h2>
      {loading ? (
        <p className="feature-panel__status">Loading Chat API...</p>
      ) : error ? (
        <p className="feature-panel__status feature-panel__status--error" role="alert">
          {error}
        </p>
      ) : (
        <p>{message}</p>
      )}
    </section>
  );
}
