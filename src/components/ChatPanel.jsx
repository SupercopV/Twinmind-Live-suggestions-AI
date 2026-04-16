import { useState, useEffect, useRef } from "react";

function MessageBubble({ msg }) {
  const isUser = msg.role === "user";
  return (
    <div className={`chat-msg ${isUser ? "chat-msg--user" : "chat-msg--assistant"}`}>
      <div className="chat-bubble">
        {msg.content.split("\n").map((line, i) => (
          <span key={i}>{line}{i < msg.content.split("\n").length - 1 && <br />}</span>
        ))}
      </div>
      <span className="chat-time">{msg.time}</span>
    </div>
  );
}

export default function ChatPanel({ messages, loading, onSend }) {
  const [input, setInput] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = () => {
    if (!input.trim()) return;
    onSend(input.trim());
    setInput("");
  };

  const handleKey = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="panel panel--chat">
      <div className="panel-header">
        <div className="panel-header-left">
          <span className="panel-num">3.</span>
          <span className="panel-title">CHAT (DETAILED ANSWERS)</span>
        </div>
        <div className="panel-header-right">
          <span className="status-label">SESSION-ONLY</span>
        </div>
      </div>

      <div className="panel-body chat-body">
        {messages.length === 0 && !loading && (
          <div className="chat-empty-box">
            Clicking a suggestion adds it to this chat and streams a detailed answer
            (separate prompt, more context). You can also type questions directly.
            One continuous chat per session — no login, no persistence.
            <br /><br />
            <em>Click a suggestion or type a question below.</em>
          </div>
        )}

        {messages.map((msg, i) => (
          <MessageBubble key={i} msg={msg} />
        ))}

        {loading && (
          <div className="chat-msg chat-msg--assistant">
            <div className="chat-bubble typing-indicator">
              <span /><span /><span />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      <div className="chat-input-bar">
        <textarea
          className="chat-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Ask anything…"
          rows={1}
        />
        <button className="send-btn" onClick={handleSend} disabled={loading || !input.trim()}>
          Send
        </button>
      </div>
    </div>
  );
}
