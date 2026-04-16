export function exportSession({ transcript, suggestionBatches, chatMessages }) {
  const session = {
    exported_at: new Date().toISOString(),
    transcript: transcript.map(l => ({ time: l.time, text: l.text })),
    suggestion_batches: suggestionBatches.map(b => ({
      time: b.time,
      suggestions: b.items.map(s => ({
        type: s.type,
        preview: s.preview,
        detail: s.detail,
      })),
    })),
    chat_history: chatMessages.map(m => ({
      time: m.time,
      role: m.role,
      content: m.content,
    })),
  };

  const blob = new Blob([JSON.stringify(session, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `twinmind-session-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
