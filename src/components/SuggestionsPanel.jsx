const TYPE_META = {
  QUESTION:      { label: "Question to ask", color: "#6366f1" },
  TALKING_POINT: { label: "Talking point",   color: "#10b981" },
  ANSWER:        { label: "Answer",           color: "#3b82f6" },
  FACT_CHECK:    { label: "Fact-check",       color: "#f59e0b" },
  CLARIFY:       { label: "Clarify",          color: "#8b5cf6" },
};

function SuggestionCard({ item, onClick }) {
  const meta = TYPE_META[item.type] || TYPE_META.TALKING_POINT;
  return (
    <button className="suggestion-card" onClick={() => onClick(item)}>
      <span className="suggestion-type" style={{ color: meta.color }}>{meta.label}</span>
      <p className="suggestion-preview">{item.preview}</p>
    </button>
  );
}

export default function SuggestionsPanel({ batches, loading, countdown, onRefresh, onSuggestionClick }) {
  return (
    <div className="panel panel--mid">
      <div className="panel-header">
        <div className="panel-header-left">
          <span className="panel-num">2.</span>
          <span className="panel-title">LIVE SUGGESTIONS</span>
        </div>
        <div className="panel-header-right">
          <span className="batch-count">{batches.length} BATCH{batches.length !== 1 ? "ES" : ""}</span>
        </div>
      </div>

      <div className="suggestions-toolbar">
        <button className="refresh-btn" onClick={onRefresh} disabled={loading}>
          <span className={loading ? "spin" : ""}>↻</span>
          {loading ? " Generating…" : " Reload suggestions"}
        </button>
        {countdown > 0 && !loading && (
          <span className="countdown">auto-refresh in {countdown}s</span>
        )}
      </div>

      <div className="panel-body suggestions-body">
        {batches.length === 0 && !loading && (
          <div className="suggestions-empty-box">
            <p>
              On reload (or auto every ~30s), generate <strong>3 fresh suggestions</strong> from recent
              transcript context. New batch appears at the top; older batches push down (faded).
              Each is a tappable card: a <span style={{color:"#6366f1"}}>question to ask</span>,{" "}
              a <span style={{color:"#10b981"}}>talking point</span>, an{" "}
              <span style={{color:"#3b82f6"}}>answer</span>, or a{" "}
              <span style={{color:"#f59e0b"}}>fact-check</span>. The preview alone should already be useful.
            </p>
          </div>
        )}

        {loading && batches.length === 0 && (
          <div className="loading-pulse">Generating suggestions…</div>
        )}

        {batches.map((batch, bi) => (
          <div key={bi} className={`batch-group ${bi > 0 ? "batch-group--faded" : ""}`}>
            {bi === 0 && loading ? (
              <div className="loading-pulse">Refreshing…</div>
            ) : (
              batch.items.map((item, ii) => (
                <SuggestionCard key={ii} item={item} onClick={onSuggestionClick} />
              ))
            )}
            {bi < batches.length - 1 && (
              <div className="batch-divider">— BATCH {batches.length - bi} · {batch.time} —</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
