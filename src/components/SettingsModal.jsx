import { useState } from "react";
import { DEFAULT_SETTINGS } from "../lib/defaults";

export default function SettingsModal({ apiKey, settings, onSaveApiKey, onSaveSettings, onClose }) {
  const [localKey, setLocalKey] = useState(apiKey);
  const [local, setLocal] = useState({ ...settings });
  const [tab, setTab] = useState("api");

  const save = () => {
    onSaveApiKey(localKey.trim());
    onSaveSettings(local);
    onClose();
  };

  const reset = () => setLocal({ ...DEFAULT_SETTINGS });

  const field = (key, label, type = "text", rows = 1) => (
    <div className="setting-row" key={key}>
      <label className="setting-label">{label}</label>
      {rows > 1 ? (
        <textarea
          className="setting-input setting-textarea"
          value={local[key]}
          rows={rows}
          onChange={e => setLocal(p => ({ ...p, [key]: e.target.value }))}
        />
      ) : (
        <input
          className="setting-input"
          type={type}
          value={local[key]}
          onChange={e => setLocal(p => ({ ...p, [key]: type === "number" ? Number(e.target.value) : e.target.value }))}
        />
      )}
    </div>
  );

  return (
    <div className="modal-overlay">
      <div className="modal">
        <div className="modal-header">
          <span className="modal-title">Settings</span>
          {apiKey && <button className="modal-close" onClick={onClose}>✕</button>}
        </div>

        <div className="modal-tabs">
          {["api", "model", "prompts"].map(t => (
            <button key={t} className={`tab-btn ${tab === t ? "tab-btn--active" : ""}`} onClick={() => setTab(t)}>
              {t === "api" ? "API Key" : t === "model" ? "Model & Context" : "Prompts"}
            </button>
          ))}
        </div>

        <div className="modal-body">
          {tab === "api" && (
            <div>
              <p className="setting-hint">
                Paste your <a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">Groq API key</a>.
                It's stored only in your browser's localStorage.
              </p>
              <div className="setting-row">
                <label className="setting-label">Groq API Key</label>
                <input
                  className="setting-input"
                  type="password"
                  value={localKey}
                  placeholder="gsk_..."
                  onChange={e => setLocalKey(e.target.value)}
                />
              </div>
            </div>
          )}

          {tab === "model" && (
            <div>
              {field("model", "Model ID")}
              {field("refreshInterval", "Auto-refresh interval (seconds)", "number")}
              {field("suggestionContextLines", "Suggestion context (recent transcript lines)", "number")}
              {field("chatContextLines", "Chat context (recent transcript lines)", "number")}
            </div>
          )}

          {tab === "prompts" && (
            <div>
              {field("suggestionPrompt", "Live Suggestions System Prompt", "text", 12)}
              {field("chatPrompt", "Chat System Prompt", "text", 8)}
              {field("detailPrompt", "Suggestion Click Detail Prompt", "text", 8)}
              <button className="btn-ghost" style={{marginTop: 8}} onClick={reset}>Reset to defaults</button>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="save-btn" onClick={save} disabled={!localKey.trim()}>
            Save & Close
          </button>
        </div>
      </div>
    </div>
  );
}
