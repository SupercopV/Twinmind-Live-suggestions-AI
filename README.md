# TwinMind — Live Suggestions

A web app that listens to live audio from your mic and continuously surfaces 3 useful, context-aware AI suggestions based on what's being said — built as a TwinMind engineering assessment submission.

## Live Demo

> Deploy URL goes here after Vercel deploy

## Stack

- **Frontend**: React 18 + Vite (single-page, no backend)
- **Transcription**: Groq Whisper Large V3 (`whisper-large-v3`)
- **AI**: Groq `meta-llama/llama-4-maverick-17b-128e-instruct` for suggestions and chat
- **Styling**: Pure CSS, dark theme matching the reference mockup
- **Deployment**: Vercel

No backend — all Groq API calls are made directly from the browser using the user's own API key stored in `localStorage`.

## Setup

```bash
npm install
npm run dev
```

Open `http://localhost:3000`, paste your Groq API key in the Settings screen (⚙), and start recording.

## How it works

### Mic & Transcript (left)
- `getUserMedia` captures microphone audio as a `MediaRecorder` stream
- Audio data is collected in 3-second chunks, then flushed every 30 seconds
- Each flush sends the audio blob to Groq's Whisper endpoint → appends timestamped text to the transcript

### Live Suggestions (middle)
- Every ~30 seconds (configurable), the app takes the last N transcript lines (default: 12) and sends them to `llama-4-maverick` with a structured prompt
- The model returns exactly 3 suggestions as a JSON array: `[{type, preview, detail}]`
- Types: `QUESTION`, `TALKING_POINT`, `ANSWER`, `FACT_CHECK`, `CLARIFY`
- New batches prepend at the top; older batches fade below with dividers

### Chat (right)
- Clicking a suggestion sends both the suggestion and the full recent transcript to the model for a long-form detailed answer
- Users can also type freeform questions
- Chat history is maintained as a message thread for the session

## Prompt Strategy

The suggestions prompt is deliberately structured to:
1. **Constrain output format** — JSON only, exactly 3 items, validates and slices the array
2. **Force type diversity** — the 3 types can mix: e.g. a `FACT_CHECK` + `QUESTION` + `ANSWER` when someone makes a claim then asks a follow-up
3. **Make previews self-contained** — the prompt explicitly says "the preview alone should deliver value even without clicking"
4. **Be context-sensitive** — recent transcript lines (not the whole session) keep the model focused on what's happening *right now*

The chat/detail prompt uses a larger context window and a different system prompt to give longer, richer answers — treated as a separate reasoning task from suggestion generation.

## Settings (all editable in-app)

| Setting | Default | Description |
|---|---|---|
| Model | `meta-llama/llama-4-maverick-17b-128e-instruct` | Groq model for suggestions + chat |
| Refresh interval | 30s | Auto-refresh cadence |
| Suggestion context | 12 lines | Recent transcript lines for suggestions |
| Chat context | 30 lines | Recent transcript lines for chat |
| Suggestion prompt | See `defaults.js` | System prompt for the 3 suggestions |
| Chat prompt | See `defaults.js` | System prompt for freeform chat |
| Detail prompt | See `defaults.js` | System prompt for suggestion deep-dives |

## Tradeoffs

- **No backend**: All API calls happen in the browser. This means the Groq key is in localStorage — fine for a personal tool, not for production multi-user SaaS.
- **Audio chunking**: MediaRecorder collects 3-second data slices, flushed every 30s to Whisper. This means up to 30s of latency for transcript updates — matching the spec. Shorter chunks = more API calls.
- **JSON parsing**: The suggestion model sometimes wraps output in markdown fences — the parser extracts the JSON array with a regex before `JSON.parse`, making it robust.
- **Context window**: Using 12 lines for suggestions (not the full transcript) keeps the model focused on *current* context and reduces token cost. Chat uses 30 lines for richer answers.

## Export Format

Clicking "⬇ Export" downloads a JSON file:

```json
{
  "exported_at": "2026-04-16T...",
  "transcript": [{ "time": "5:04:36 PM", "text": "..." }],
  "suggestion_batches": [{ "time": "5:05:06 PM", "suggestions": [...] }],
  "chat_history": [{ "time": "...", "role": "user|assistant", "content": "..." }]
}
```
