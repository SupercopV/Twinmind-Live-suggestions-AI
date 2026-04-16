import { useState, useEffect, useRef, useCallback } from "react";
import TranscriptPanel from "./components/TranscriptPanel";
import SuggestionsPanel from "./components/SuggestionsPanel";
import ChatPanel from "./components/ChatPanel";
import SettingsModal from "./components/SettingsModal";
import { generateSuggestions, generateChatAnswer } from "./lib/groq";
import { exportSession } from "./lib/export";
import { DEFAULT_SETTINGS } from "./lib/defaults";

export default function App() {
  const [apiKey, setApiKey] = useState(() => localStorage.getItem("groq_api_key") || "");
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem("twinmind_settings");
      return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch { return DEFAULT_SETTINGS; }
  });
  const [showSettings, setShowSettings] = useState(!localStorage.getItem("groq_api_key"));

  // Transcript state
  const [transcript, setTranscript] = useState([]); // [{time, text}]
  const [isRecording, setIsRecording] = useState(false);

  // Suggestions state
  const [suggestionBatches, setSuggestionBatches] = useState([]); // [{time, items:[{type,preview,detail}]}]
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [nextRefresh, setNextRefresh] = useState(null);

  // Chat state
  const [chatMessages, setChatMessages] = useState([]); // [{role,content,time}]
  const [chatLoading, setChatLoading] = useState(false);

  // Refs
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const streamRef = useRef(null);
  const refreshTimerRef = useRef(null);
  const countdownRef = useRef(null);
  const [countdown, setCountdown] = useState(0);

  const saveSettings = useCallback((newSettings) => {
    setSettings(newSettings);
    localStorage.setItem("twinmind_settings", JSON.stringify(newSettings));
  }, []);

  const saveApiKey = useCallback((key) => {
    setApiKey(key);
    localStorage.setItem("groq_api_key", key);
  }, []);

  // Transcribe a blob using Groq Whisper
  const transcribeChunk = useCallback(async (blob) => {
    if (!apiKey || blob.size < 1000) return null;
    const formData = new FormData();
    formData.append("file", blob, "audio.webm");
    formData.append("model", "whisper-large-v3");
    formData.append("response_format", "json");

    try {
      const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}` },
        body: formData,
      });
      if (!res.ok) throw new Error(await res.text());
      const data = await res.json();
      return data.text?.trim() || null;
    } catch (err) {
      console.error("Transcription error:", err);
      return null;
    }
  }, [apiKey]);

  // Flush current audio buffer to transcript
  const flushAudioChunk = useCallback(async () => {
    if (!audioChunksRef.current.length) return;
    const chunks = [...audioChunksRef.current];
    audioChunksRef.current = [];
    const blob = new Blob(chunks, { type: "audio/webm" });
    const text = await transcribeChunk(blob);
    if (text) {
      setTranscript(prev => [...prev, { time: new Date().toLocaleTimeString(), text }]);
    }
  }, [transcribeChunk]);

  // Refresh: flush audio → transcribe → generate suggestions
  const doRefresh = useCallback(async () => {
    if (!apiKey) return;
    await flushAudioChunk();
    setLoadingSuggestions(true);
    try {
      const currentTranscript = transcript;
      const newBatch = await generateSuggestions(apiKey, currentTranscript, settings);
      if (newBatch && newBatch.length) {
        setSuggestionBatches(prev => [{
          time: new Date().toLocaleTimeString(),
          items: newBatch
        }, ...prev]);
      }
    } catch (err) {
      console.error("Suggestions error:", err);
    } finally {
      setLoadingSuggestions(false);
    }
  }, [apiKey, transcript, settings, flushAudioChunk]);

  // Auto-refresh loop
  const startAutoRefresh = useCallback(() => {
    if (refreshTimerRef.current) return;
    const interval = settings.refreshInterval * 1000;
    let remaining = interval;

    countdownRef.current = setInterval(() => {
      remaining -= 1000;
      setCountdown(Math.ceil(remaining / 1000));
      if (remaining <= 0) {
        remaining = interval;
      }
    }, 1000);

    refreshTimerRef.current = setInterval(() => {
      remaining = interval;
      doRefresh();
    }, interval);
  }, [settings.refreshInterval, doRefresh]);

  const stopAutoRefresh = useCallback(() => {
    clearInterval(refreshTimerRef.current);
    clearInterval(countdownRef.current);
    refreshTimerRef.current = null;
    countdownRef.current = null;
    setCountdown(0);
  }, []);

  // Recording
  const startRecording = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mr = new MediaRecorder(stream, { mimeType: "audio/webm" });
      mediaRecorderRef.current = mr;
      audioChunksRef.current = [];

      mr.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mr.start(3000); // collect data every 3s
      setIsRecording(true);

      // Flush transcript every 30s while recording
      const chunkTimer = setInterval(() => {
        if (mediaRecorderRef.current?.state === "recording") {
          flushAudioChunk();
        }
      }, 30000);

      mr.onstop = () => clearInterval(chunkTimer);
      startAutoRefresh();
    } catch (err) {
      alert("Microphone access denied: " + err.message);
    }
  }, [flushAudioChunk, startAutoRefresh]);

  const stopRecording = useCallback(async () => {
    if (mediaRecorderRef.current?.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    streamRef.current?.getTracks().forEach(t => t.stop());
    setIsRecording(false);
    stopAutoRefresh();
    await flushAudioChunk();
  }, [flushAudioChunk, stopAutoRefresh]);

  // Chat: click suggestion or type
  const handleSuggestionClick = useCallback(async (suggestion) => {
    if (!apiKey) return;
    const userMsg = { role: "user", content: `**${suggestion.preview}**\n\n${suggestion.detail || ""}`, time: new Date().toLocaleTimeString(), isSuggestion: true };
    setChatMessages(prev => [...prev, userMsg]);
    setChatLoading(true);
    try {
      const answer = await generateChatAnswer(apiKey, transcript, chatMessages, suggestion, settings);
      setChatMessages(prev => [...prev, { role: "assistant", content: answer, time: new Date().toLocaleTimeString() }]);
    } catch (err) {
      setChatMessages(prev => [...prev, { role: "assistant", content: "Error: " + err.message, time: new Date().toLocaleTimeString() }]);
    } finally {
      setChatLoading(false);
    }
  }, [apiKey, transcript, chatMessages, settings]);

  const handleChatSend = useCallback(async (text) => {
    if (!apiKey || !text.trim()) return;
    const userMsg = { role: "user", content: text, time: new Date().toLocaleTimeString() };
    setChatMessages(prev => [...prev, userMsg]);
    setChatLoading(true);
    try {
      const answer = await generateChatAnswer(apiKey, transcript, [...chatMessages, userMsg], null, settings);
      setChatMessages(prev => [...prev, { role: "assistant", content: answer, time: new Date().toLocaleTimeString() }]);
    } catch (err) {
      setChatMessages(prev => [...prev, { role: "assistant", content: "Error: " + err.message, time: new Date().toLocaleTimeString() }]);
    } finally {
      setChatLoading(false);
    }
  }, [apiKey, transcript, chatMessages, settings]);

  const handleExport = useCallback(() => {
    exportSession({ transcript, suggestionBatches, chatMessages });
  }, [transcript, suggestionBatches, chatMessages]);

  // Re-run doRefresh when transcript updates (but not in a loop)
  const transcriptRef = useRef(transcript);
  useEffect(() => { transcriptRef.current = transcript; }, [transcript]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-left">
          <span className="logo">TwinMind</span>
          <span className="tagline">Live Suggestions</span>
        </div>
        <div className="topbar-right">
          <button className="btn-ghost" onClick={handleExport} title="Export session">⬇ Export</button>
          <button className="btn-ghost" onClick={() => setShowSettings(true)}>⚙ Settings</button>
        </div>
      </header>

      <div className="cols">
        <TranscriptPanel
          transcript={transcript}
          isRecording={isRecording}
          onStart={startRecording}
          onStop={stopRecording}
        />
        <SuggestionsPanel
          batches={suggestionBatches}
          loading={loadingSuggestions}
          countdown={countdown}
          onRefresh={doRefresh}
          onSuggestionClick={handleSuggestionClick}
        />
        <ChatPanel
          messages={chatMessages}
          loading={chatLoading}
          onSend={handleChatSend}
        />
      </div>

      {showSettings && (
        <SettingsModal
          apiKey={apiKey}
          settings={settings}
          onSaveApiKey={saveApiKey}
          onSaveSettings={saveSettings}
          onClose={() => {
            if (apiKey) setShowSettings(false);
          }}
        />
      )}
    </div>
  );
}
