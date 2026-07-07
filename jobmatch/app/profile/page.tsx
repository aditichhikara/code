"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { loadProfile, saveProfile, clearProfile } from "@/lib/storage";
import { Profile } from "@/lib/types";

function TagEditor({
  tags,
  onChange,
  placeholder,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim();
    if (t && !tags.some((x) => x.toLowerCase() === t.toLowerCase())) onChange([...tags, t]);
    setDraft("");
  };
  return (
    <div>
      <div className="tag-editor" style={{ marginBottom: 8 }}>
        {tags.map((t) => (
          <span className="chip" key={t}>
            {t}
            <button aria-label={`remove ${t}`} onClick={() => onChange(tags.filter((x) => x !== t))}>
              ✕
            </button>
          </span>
        ))}
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          type="text"
          value={draft}
          placeholder={placeholder}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              add();
            }
          }}
        />
        <button className="btn secondary small" onClick={add} type="button">
          Add
        </button>
      </div>
    </div>
  );
}

function ProfileEditor() {
  const router = useRouter();
  const params = useSearchParams();
  const isNew = params.get("new") === "1";
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setProfile(loadProfile());
    setLoaded(true);
  }, []);

  if (!loaded) return null;

  if (!profile) {
    return (
      <div className="empty-state">
        <h1>No profile yet</h1>
        <p style={{ margin: "10px 0 20px" }}>Upload your CV to create one.</p>
        <a className="btn" href="/">
          Upload CV
        </a>
      </div>
    );
  }

  const set = (patch: Partial<Profile>) => {
    setProfile({ ...profile, ...patch });
    setSaved(false);
  };
  const setPref = (patch: Partial<Profile["preferences"]>) =>
    set({ preferences: { ...profile.preferences, ...patch } });

  return (
    <div>
      <div className="dash-header">
        <div>
          <h1>
            My Profile{" "}
            <span className="badge-ai">
              {profile.analyzedWith === "claude" ? "AI-analyzed" : "auto-extracted"}
            </span>
          </h1>
          <p className="subtitle" style={{ marginBottom: 0 }}>
            {isNew
              ? "Here's what we extracted from your CV. Review and tweak it — matching quality depends on it."
              : "Your job matches are computed from this profile."}
          </p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button
            className="btn"
            onClick={() => {
              saveProfile(profile);
              setSaved(true);
              router.push("/dashboard");
            }}
          >
            Save &amp; view jobs →
          </button>
        </div>
      </div>

      {saved && <div className="notice-box">Profile saved.</div>}

      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Basics</h2>
        <div className="profile-grid">
          <div>
            <label>Full name</label>
            <input type="text" value={profile.name} onChange={(e) => set({ name: e.target.value })} />
          </div>
          <div>
            <label>Email</label>
            <input type="text" value={profile.email} onChange={(e) => set({ email: e.target.value })} />
          </div>
          <div>
            <label>Phone</label>
            <input type="text" value={profile.phone} onChange={(e) => set({ phone: e.target.value })} />
          </div>
          <div>
            <label>Location (city, country)</label>
            <input type="text" value={profile.location} onChange={(e) => set({ location: e.target.value })} />
          </div>
          <div>
            <label>Headline</label>
            <input type="text" value={profile.headline} onChange={(e) => set({ headline: e.target.value })} />
          </div>
          <div>
            <label>Years of experience</label>
            <input
              type="number"
              min={0}
              max={40}
              value={profile.yearsExperience}
              onChange={(e) => set({ yearsExperience: parseInt(e.target.value || "0", 10) })}
            />
          </div>
        </div>
        <label>Professional summary</label>
        <textarea rows={3} value={profile.summary} onChange={(e) => set({ summary: e.target.value })} />
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Skills ({profile.skills.length})</h2>
        <TagEditor tags={profile.skills} onChange={(skills) => set({ skills })} placeholder="Add a skill (e.g. React)" />
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Roles held</h2>
        <TagEditor tags={profile.titles} onChange={(titles) => set({ titles })} placeholder="Add a title (e.g. Data Analyst)" />
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <h2>Job search preferences</h2>
        <label>Titles to search for (these drive the job search)</label>
        <TagEditor
          tags={profile.preferences.desiredTitles}
          onChange={(desiredTitles) => setPref({ desiredTitles })}
          placeholder="e.g. Senior Software Engineer"
        />
        <label style={{ marginTop: 18 }}>
          <input
            type="checkbox"
            checked={profile.preferences.remoteOnly}
            onChange={(e) => setPref({ remoteOnly: e.target.checked })}
            style={{ width: "auto", marginRight: 8 }}
          />
          Only show remote jobs
        </label>
      </div>

      {profile.education.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h2>Education</h2>
          <ul style={{ paddingLeft: 18, color: "var(--text-dim)" }}>
            {profile.education.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
        <button
          className="btn"
          onClick={() => {
            saveProfile(profile);
            setSaved(true);
          }}
        >
          Save profile
        </button>
        <a className="btn secondary" href="/">
          Re-upload CV
        </a>
        <button
          className="btn secondary"
          onClick={() => {
            if (confirm("Delete your profile and start over?")) {
              clearProfile();
              router.push("/");
            }
          }}
        >
          Delete profile
        </button>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <Suspense>
      <ProfileEditor />
    </Suspense>
  );
}
