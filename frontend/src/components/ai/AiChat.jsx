import { useEffect, useRef, useState } from "react";
import { Send, Sparkles, AlertTriangle } from "lucide-react";
import api from "../../services/api";

/**
 * Reusable AI assistant chat.
 *
 * Props:
 *   context     — { company?, symbol?, market? } passed to the backend for grounding
 *   suggestions — quick-prompt chips shown above the input when no messages yet
 *   placeholder — input placeholder text
 *   storageKey  — optional localStorage key; if set, persists the conversation
 *   compact     — tighter layout (used in the FAB)
 */
export default function AiChat({
  context,
  suggestions = [],
  placeholder = "Ask a quick question…",
  storageKey,
  compact = false,
}) {
  const [messages, setMessages] = useState(() => {
    if (!storageKey) return [];
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const scrollerRef = useRef(null);

  useEffect(() => {
    if (storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(messages.slice(-30)));
      } catch {
        /* ignore quota */
      }
    }
    scrollerRef.current?.scrollTo({
      top: scrollerRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, storageKey]);

  const send = async (text) => {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    setError(null);
    const next = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await api.post("/api/ai/chat", { messages: next, context });
      const reply = res.data?.reply || "(no reply)";
      setMessages((m) => [...m, { role: "assistant", content: reply }]);
    } catch (err) {
      setError(err.response?.data?.error || "Couldn't reach the assistant.");
    } finally {
      setLoading(false);
    }
  };

  const clear = () => {
    setMessages([]);
    setError(null);
  };

  return (
    <div className="ai-chat-wrap" style={{ fontSize: compact ? "13px" : "14px" }}>
      <div ref={scrollerRef} className="ai-chat-messages">
        {messages.length === 0 ? (
          <div className="ai-chat-empty">
            <Sparkles size={18} style={{ display: "block", margin: "0 auto 8px", color: "var(--accent-light)" }} />
            <div style={{ fontSize: "12px" }}>
              {context?.company
                ? `Ask anything about ${context.company}.`
                : "Ask a quick trading or markets question."}
            </div>
            {suggestions.length > 0 && (
              <div className="ai-chat-suggestions">
                {suggestions.map((s) => (
                  <button key={s} onClick={() => send(s)} className="ai-chat-suggestion-btn">
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          messages.map((m, i) => (
            <div key={i} className={`ai-chat-bubble-row ${m.role === "user" ? "user" : "assistant"}`}>
              <div className={`ai-chat-bubble ${m.role === "user" ? "user" : "assistant"}`}>
                {m.content}
              </div>
            </div>
          ))
        )}
        {loading && (
          <div className="ai-chat-bubble-row assistant">
            <div className="ai-chat-loading">
              <span className="ai-chat-loading-dot" />
              processing...
            </div>
          </div>
        )}
        {error && (
          <div className="ai-chat-bubble-row assistant">
            <div className="ai-chat-error">
              <AlertTriangle size={14} style={{ marginTop: "1px", flexShrink: 0 }} />
              {error}
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="ai-chat-input-row"
      >
        {messages.length > 0 && (
          <button type="button" onClick={clear} className="ai-chat-clear-btn">
            Clear
          </button>
        )}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={placeholder}
          className="ai-chat-input"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading}
          className="ai-chat-send-btn"
          aria-label="Send"
        >
          <Send size={14} />
        </button>
      </form>
    </div>
  );
}
