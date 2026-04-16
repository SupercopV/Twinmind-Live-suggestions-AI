const GROQ_BASE = "https://api.groq.com/openai/v1";

async function groqChat(apiKey, model, messages, temperature = 0.7, maxTokens = 1024) {
  const res = await fetch(`${GROQ_BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages, temperature, max_tokens: maxTokens }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Groq API error ${res.status}: ${err}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content || "";
}

export async function generateSuggestions(apiKey, transcript, settings) {
  if (!transcript.length) return null;

  const recentLines = transcript
    .slice(-settings.suggestionContextLines)
    .map(l => `[${l.time}] ${l.text}`)
    .join("\n");

  const messages = [
    { role: "system", content: settings.suggestionPrompt },
    { role: "user", content: `Recent transcript:\n\n${recentLines}\n\nGenerate 3 suggestions now.` },
  ];

  const raw = await groqChat(apiKey, settings.model, messages, 0.7, 800);

  // Parse JSON robustly
  const jsonMatch = raw.match(/\[[\s\S]*\]/);
  if (!jsonMatch) throw new Error("No JSON array in response: " + raw);
  const parsed = JSON.parse(jsonMatch[0]);

  // Normalize and validate
  return parsed.slice(0, 3).map(item => ({
    type: (item.type || "TALKING_POINT").toUpperCase(),
    preview: item.preview || "",
    detail: item.detail || "",
  }));
}

export async function generateChatAnswer(apiKey, transcript, chatHistory, clickedSuggestion, settings) {
  const recentTranscript = transcript
    .slice(-settings.chatContextLines)
    .map(l => `[${l.time}] ${l.text}`)
    .join("\n");

  const transcriptBlock = recentTranscript
    ? `\n\n--- LIVE TRANSCRIPT ---\n${recentTranscript}\n--- END TRANSCRIPT ---`
    : "";

  const systemPrompt = clickedSuggestion
    ? settings.detailPrompt + transcriptBlock
    : settings.chatPrompt + transcriptBlock;

  // Build message history (exclude suggestion detail from display messages)
  const historyMessages = chatHistory
    .filter(m => m.role === "user" || m.role === "assistant")
    .slice(-10) // keep last 10 exchanges for context
    .map(m => ({
      role: m.role,
      content: m.isSuggestion
        ? `Tell me more about: ${m.content}`
        : m.content,
    }));

  const messages = [
    { role: "system", content: systemPrompt },
    ...historyMessages,
  ];

  return await groqChat(apiKey, settings.model, messages, 0.6, 1024);
}
