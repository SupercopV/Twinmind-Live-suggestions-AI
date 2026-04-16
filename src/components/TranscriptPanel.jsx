import { useEffect, useRef } from "react";

export default function TranscriptPanel({ transcript, isRecording, onStart, onStop }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [transcript]);

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-header-left">
          <span className="panel-num">1.</span>
          <span className="panel-title">MIC &amp; TRANSCRIPT</span>
        </div>
        <div className="panel-header-right">
          {isRecording && <span className="dot-recording" />}
          <span className={`status-label ${isRecording ? "recording" : ""}`}>
            {isRecording ? "RECORDING" : "STOPPED"}
          </span>
        </div>
      </div>

      <div className="panel-body">
        <div className="mic-control">
          <button
            className={`mic-btn ${isRecording ? "mic-btn--active" : ""}`}
            onClick={isRecording ? onStop : onStart}
            title={isRecording ? "Stop recording" : "Start recording"}
          >
            {isRecording ? "⏹" : "🎙"}
          </button>
          <span className="mic-hint">
            {isRecording
              ? "Listening… transcript updates every 30s."
              : "Click mic to start recording."}
          </span>
        </div>

        <div className="transcript-info-box">
          The transcript scrolls and appends new chunks every ~30 seconds while recording.
          Use the mic button to start/stop.
        </div>

        <div className="transcript-lines">
          {transcript.length === 0 && (
            <p className="empty-hint">Transcript will appear here once you start recording.</p>
          )}
          {transcript.map((line, i) => (
            <div key={i} className="transcript-line">
              <span className="transcript-time">{line.time}</span>
              <span className="transcript-text">{line.text}</span>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  );
}
