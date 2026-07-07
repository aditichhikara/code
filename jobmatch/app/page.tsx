"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { extractText } from "@/lib/extractText";
import { saveProfile, loadProfile } from "@/lib/storage";
import { Profile } from "@/lib/types";

export default function Home() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [pasted, setPasted] = useState("");
  const [existing, setExisting] = useState<Profile | null>(null);

  useEffect(() => {
    setExisting(loadProfile());
  }, []);

  const analyze = useCallback(
    async (text: string) => {
      setBusy("Analyzing your CV and building your profile…");
      setError(null);
      try {
        const res = await fetch("/api/analyze-cv", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? `Analysis failed (HTTP ${res.status})`);
        saveProfile(data.profile as Profile);
        router.push("/profile?new=1");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Something went wrong analyzing the CV.");
        setBusy(null);
      }
    },
    [router]
  );

  const handleFile = useCallback(
    async (file: File) => {
      setError(null);
      setBusy(`Reading ${file.name}…`);
      try {
        const text = await extractText(file);
        await analyze(text);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not read the file.");
        setBusy(null);
      }
    },
    [analyze]
  );

  return (
    <div>
      <section className="hero">
        <h1>Your CV, matched to the right jobs — daily.</h1>
        <p className="subtitle" style={{ margin: "12px auto 0" }}>
          Upload your CV once. JobMatch analyzes it, builds your profile, and every day finds jobs across
          multiple portals that fit your skills, experience level, and location — with direct apply links.
        </p>
      </section>

      <div className="steps">
        <div className="card step">
          <span className="num">1</span>
          <h2>Upload your CV</h2>
          <p>PDF, DOCX, or plain text. The file is read in your browser — only the text is analyzed.</p>
        </div>
        <div className="card step">
          <span className="num">2</span>
          <h2>Get your profile</h2>
          <p>Skills, titles, years of experience, and location are extracted automatically. Edit anything.</p>
        </div>
        <div className="card step">
          <span className="num">3</span>
          <h2>Apply from the dashboard</h2>
          <p>Matched jobs from 5–7 portals, scored 0–100, refreshed daily. Apply in one click and track status.</p>
        </div>
      </div>

      {existing && (
        <div className="notice-box">
          You already have a profile ({existing.name || existing.headline || "unnamed"}).{" "}
          <a href="/dashboard">Go to your dashboard</a> or upload a new CV below to replace it.
        </div>
      )}

      {error && <div className="error-box">{error}</div>}

      {busy ? (
        <div className="card" style={{ textAlign: "center", padding: 48 }}>
          <div className="spinner" style={{ margin: "0 auto 14px" }} />
          <p>{busy}</p>
        </div>
      ) : (
        <>
          <div
            className={`dropzone ${drag ? "drag" : ""}`}
            onClick={() => fileInput.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFile(file);
            }}
          >
            <div className="icon">📄</div>
            <p>
              <strong>Drop your CV here</strong> or click to browse
            </p>
            <p>PDF · DOCX · TXT</p>
            <input
              ref={fileInput}
              type="file"
              accept=".pdf,.docx,.txt,.md,text/plain,application/pdf"
              hidden
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
          </div>

          <div className="divider">or paste your CV text</div>

          <div className="card">
            <textarea
              rows={8}
              placeholder="Paste the full text of your CV / resume here…"
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
            />
            <div style={{ marginTop: 14 }}>
              <button className="btn" disabled={pasted.trim().length < 100} onClick={() => void analyze(pasted)}>
                Analyze CV text
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
