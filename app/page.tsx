"use client";

import { useState } from "react";

function IconScript() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <line x1="10" y1="9" x2="8" y2="9" />
    </svg>
  );
}

function IconBook() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      <line x1="8" y1="7" x2="16" y2="7" />
      <line x1="8" y1="11" x2="16" y2="11" />
    </svg>
  );
}

function IconFilm() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18" />
      <line x1="7" y1="2" x2="7" y2="22" />
      <line x1="17" y1="2" x2="17" y2="22" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <line x1="2" y1="7" x2="7" y2="7" />
      <line x1="2" y1="17" x2="7" y2="17" />
      <line x1="17" y1="17" x2="22" y2="17" />
      <line x1="17" y1="7" x2="22" y2="7" />
    </svg>
  );
}

function IconSpark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3l1.5 4.5L18 9l-4.5 1.5L12 15l-1.5-4.5L6 9l4.5-1.5L12 3z" />
      <path d="M5 21l2-6 4 2-2 6" />
      <path d="M19 21l-2-6-4 2 2 6" />
    </svg>
  );
}

export default function Home() {
  const [script, setScript] = useState("");
  const [textbook, setTextbook] = useState("");
  const [storyboard, setStoryboard] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStoryboard("");
    if (!script.trim() && !textbook.trim()) {
      setError("Enter a script and/or textbook.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ script: script.trim(), textbook: textbook.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong.");
        return;
      }
      setStoryboard(data.storyboard || "");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <header className="header">
        <h1>Storyboard Generator</h1>
        <p className="tagline">
          Script & textbook → 2D animation storyboard. Voiceover, text layovers, and animation notes.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="form">
        <div className="inputs">
          <div className="feature-block">
            <div className="icon-wrap" aria-hidden>
              <IconScript />
            </div>
            <div className="label">
              <span className="feature-title">Script (voiceover / slides)</span>
              <span className="feature-desc">Paste your narration or slide script. This drives the voiceover and pacing.</span>
              <textarea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                placeholder="Paste your script or slide narration here…"
                rows={10}
                className="textarea"
                disabled={loading}
                aria-label="Script (voiceover / slides)"
              />
            </div>
          </div>
          <div className="feature-block">
            <div className="icon-wrap" aria-hidden>
              <IconBook />
            </div>
            <div className="label">
              <span className="feature-title">Textbook (or reference)</span>
              <span className="feature-desc">Reference content for accuracy and structure. Optional.</span>
              <textarea
                value={textbook}
                onChange={(e) => setTextbook(e.target.value)}
                placeholder="Paste textbook or reference content here…"
                rows={10}
                className="textarea"
                disabled={loading}
                aria-label="Textbook (or reference)"
              />
            </div>
          </div>
        </div>

        {error && <p className="error">{error}</p>}

        <div className="actions">
          <button type="submit" className="button" disabled={loading}>
            <span className="btn-icon"><IconSpark /></span>
            {loading ? "Generating…" : "Generate storyboard"}
          </button>
        </div>
      </form>

      {storyboard && (
        <section className="output">
          <div className="output-header">
            <div className="icon-wrap" aria-hidden>
              <IconFilm />
            </div>
            <h2>Storyboard</h2>
            <p className="legend">
              <strong>**Animation notes**</strong> · <span className="layover">[Text layover]</span> · Plain text = voiceover
            </p>
          </div>
          <pre className="storyboard">{storyboard}</pre>
        </section>
      )}
    </div>
  );
}
