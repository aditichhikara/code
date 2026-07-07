"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { loadProfile, loadStatuses, setJobStatus, lastFetchTime, markFetched } from "@/lib/storage";
import { Profile, ScoredJob, JobStatus } from "@/lib/types";

const DAY_MS = 24 * 60 * 60 * 1000;

const STATUS_LABELS: Record<JobStatus, string> = {
  new: "New",
  saved: "Saved",
  applied: "Applied ✓",
  interview: "Interviewing",
  rejected: "Not for me",
};

function scoreClass(score: number) {
  if (score >= 65) return "score-high";
  if (score >= 40) return "score-mid";
  return "score-low";
}

function timeAgo(iso: string): string {
  const t = new Date(iso).getTime();
  if (isNaN(t)) return "";
  const days = Math.floor((Date.now() - t) / DAY_MS);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 30) return `${days}d ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

function JobCard({
  job,
  status,
  onStatus,
}: {
  job: ScoredJob;
  status: JobStatus;
  onStatus: (s: JobStatus) => void;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <article className={`job-card ${status === "applied" ? "applied" : ""}`}>
      <div className="job-top">
        <div>
          <div className="job-title">{job.title}</div>
          <div className="job-meta">
            {job.company} · {job.location}
            {job.remote && " · 🌍 Remote"}
            {job.salary && ` · 💰 ${job.salary}`}
            {" · "}
            <span className="src">{job.source}</span>
            {job.postedAt && ` · ${timeAgo(job.postedAt)}`}
            {job.requiredYears !== null && ` · needs ${job.requiredYears}+ yrs`}
          </div>
        </div>
        <div className={`score-badge ${scoreClass(job.score)}`}>
          {job.score}
          <small>match</small>
        </div>
      </div>

      {job.matchedSkills.length > 0 && (
        <div style={{ marginTop: 10 }}>
          {job.matchedSkills.slice(0, 8).map((s) => (
            <span className="chip match" key={s}>
              {s}
            </span>
          ))}
        </div>
      )}

      <ul className="job-reasons">
        {job.reasons.slice(0, expanded ? undefined : 2).map((r, i) => (
          <li key={i}>{r}</li>
        ))}
      </ul>

      {expanded && job.description && <p className="job-desc">{job.description}</p>}

      <div className="job-actions">
        <a
          className="btn small"
          href={job.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => {
            if (status === "new" || status === "saved") onStatus("applied");
          }}
        >
          Apply now ↗
        </a>
        <button className="btn secondary small" onClick={() => setExpanded(!expanded)}>
          {expanded ? "Less" : "Details"}
        </button>
        <select
          className="status-select"
          value={status}
          onChange={(e) => onStatus(e.target.value as JobStatus)}
        >
          {(Object.keys(STATUS_LABELS) as JobStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <span className="apply-note">{job.applyNote}</span>
      </div>
    </article>
  );
}

export default function Dashboard() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [jobs, setJobs] = useState<ScoredJob[]>([]);
  const [statuses, setStatuses] = useState<Record<string, JobStatus>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fetchedAt, setFetchedAt] = useState<number>(0);
  const [sourcesUsed, setSourcesUsed] = useState<string[]>([]);

  // Filters
  const [minScore, setMinScore] = useState(0);
  const [search, setSearch] = useState("");
  const [remoteFilter, setRemoteFilter] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | JobStatus>("all");
  const [sourceFilter, setSourceFilter] = useState("all");

  const fetchJobs = useCallback(async (p: Profile, fresh: boolean) => {
    setBusy(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        titles: (p.preferences.desiredTitles.length ? p.preferences.desiredTitles : p.titles).join("||"),
        skills: p.skills.join(","),
        location: p.location,
        years: String(p.yearsExperience),
        remoteOnly: p.preferences.remoteOnly ? "1" : "0",
      });
      if (fresh) params.set("fresh", "1");
      const res = await fetch(`/api/jobs?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? `HTTP ${res.status}`);
      setJobs(data.jobs);
      setFetchedAt(data.fetchedAt);
      setSourcesUsed(data.sourcesUsed ?? []);
      markFetched();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to fetch jobs.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const p = loadProfile();
    setProfile(p);
    setStatuses(loadStatuses());
    setLoaded(true);
    if (p) {
      // Daily refresh: force fresh data if the last fetch was more than 24h ago.
      const stale = Date.now() - lastFetchTime() > DAY_MS;
      void fetchJobs(p, stale);
    }
  }, [fetchJobs]);

  const onStatus = (jobId: string, s: JobStatus) => {
    setJobStatus(jobId, s);
    setStatuses(loadStatuses());
  };

  const visible = useMemo(() => {
    const needle = search.toLowerCase();
    return jobs.filter((j) => {
      const st = statuses[j.id] ?? "new";
      if (j.score < minScore) return false;
      if (remoteFilter && !j.remote) return false;
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (statusFilter === "all" && st === "rejected") return false;
      if (sourceFilter !== "all" && !j.source.startsWith(sourceFilter)) return false;
      if (needle && !`${j.title} ${j.company} ${j.location}`.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [jobs, statuses, minScore, search, remoteFilter, statusFilter, sourceFilter]);

  const appliedCount = useMemo(
    () => Object.values(statuses).filter((s) => s === "applied" || s === "interview").length,
    [statuses]
  );
  const strongMatches = useMemo(() => jobs.filter((j) => j.score >= 65).length, [jobs]);
  const sources = useMemo(() => [...new Set(jobs.map((j) => j.source.split(" · ")[0]))].sort(), [jobs]);

  if (!loaded) return null;

  if (!profile) {
    return (
      <div className="empty-state">
        <h1>No profile yet</h1>
        <p style={{ margin: "10px 0 20px" }}>Upload your CV first — matches are computed from your profile.</p>
        <a className="btn" href="/">
          Upload CV
        </a>
      </div>
    );
  }

  return (
    <div>
      <div className="dash-header">
        <div>
          <h1>Job Dashboard</h1>
          <p className="subtitle" style={{ marginBottom: 0 }}>
            Matches for <strong>{profile.headline || profile.name || "you"}</strong>
            {profile.location && ` · ${profile.location}`} · refreshed daily
            {fetchedAt > 0 && ` · last updated ${new Date(fetchedAt).toLocaleString()}`}
          </p>
        </div>
        <button className="btn secondary" disabled={busy} onClick={() => void fetchJobs(profile, true)}>
          {busy ? "Refreshing…" : "⟳ Refresh now"}
        </button>
      </div>

      <div className="stats-row">
        <div className="stat">
          <div className="value">{jobs.length}</div>
          <div className="label">Jobs found</div>
        </div>
        <div className="stat">
          <div className="value">{strongMatches}</div>
          <div className="label">Strong matches (65+)</div>
        </div>
        <div className="stat">
          <div className="value">{appliedCount}</div>
          <div className="label">Applied / interviewing</div>
        </div>
        <div className="stat">
          <div className="value">{sourcesUsed.length || sources.length}</div>
          <div className="label">Portals searched</div>
        </div>
      </div>

      {error && <div className="error-box">{error}</div>}

      <div className="filters">
        <input type="text" placeholder="Search title, company…" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select value={minScore} onChange={(e) => setMinScore(parseInt(e.target.value, 10))}>
          <option value={0}>Any score</option>
          <option value={40}>Score 40+</option>
          <option value={65}>Score 65+ (strong)</option>
          <option value={80}>Score 80+ (excellent)</option>
        </select>
        <select value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
          <option value="all">All portals</option>
          {sources.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "all" | JobStatus)}>
          <option value="all">Active (hide rejected)</option>
          <option value="new">New only</option>
          <option value="saved">Saved</option>
          <option value="applied">Applied</option>
          <option value="interview">Interviewing</option>
          <option value="rejected">Rejected</option>
        </select>
        <label className="toggle">
          <input type="checkbox" checked={remoteFilter} onChange={(e) => setRemoteFilter(e.target.checked)} />
          Remote only
        </label>
      </div>

      {busy && jobs.length === 0 ? (
        <div className="card" style={{ textAlign: "center", padding: 48 }}>
          <div className="spinner" style={{ margin: "0 auto 14px" }} />
          <p>Searching {`{Remotive, Arbeitnow, Jobicy, The Muse, RemoteOK…}`} for roles that fit your profile…</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="empty-state">
          <h2>No jobs match the current filters</h2>
          <p style={{ marginTop: 8 }}>
            Try lowering the score filter, or add more <a href="/profile">search titles in your profile</a>.
          </p>
        </div>
      ) : (
        visible.map((job) => (
          <JobCard key={job.id} job={job} status={statuses[job.id] ?? "new"} onStatus={(s) => onStatus(job.id, s)} />
        ))
      )}
    </div>
  );
}
