import { Job } from "../types";
import { fetchRemotive } from "./remotive";
import { fetchArbeitnow } from "./arbeitnow";
import { fetchJobicy } from "./jobicy";
import { fetchTheMuse } from "./themuse";
import { fetchRemoteOK } from "./remoteok";
import { fetchAdzuna } from "./adzuna";
import { fetchJSearch } from "./jsearch";

export interface SourceQuery {
  query: string; // search keywords, usually the candidate's primary title
  location: string; // free-text location, used by location-aware sources
}

const TIMEOUT_MS = 9000;

export function withTimeout(url: string, init: RequestInit = {}): Promise<Response> {
  return fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS), cache: "no-store" });
}

export function stripHtml(html: string, max = 1800): string {
  const text = html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#\d+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? text.slice(0, max) + "…" : text;
}

interface CacheEntry {
  jobs: Job[];
  fetchedAt: number;
  sourcesUsed: string[];
  errors: string[];
}

// In-memory cache. On a persistent host this holds the daily-refreshed job pool;
// on serverless it acts as a warm-invocation cache.
const globalCache = globalThis as unknown as { __jobCache?: Map<string, CacheEntry> };
const cache = (globalCache.__jobCache ??= new Map<string, CacheEntry>());

const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export function cacheKeys(): string[] {
  return [...cache.keys()];
}

export async function aggregateJobs(
  q: SourceQuery,
  opts: { fresh?: boolean } = {}
): Promise<{ jobs: Job[]; fetchedAt: number; sourcesUsed: string[]; errors: string[] }> {
  const key = `${q.query.toLowerCase().trim()}|${q.location.toLowerCase().trim()}`;
  const cached = cache.get(key);
  if (cached && !opts.fresh && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached;
  }

  const sources: { name: string; fn: () => Promise<Job[]> }[] = [
    { name: "Remotive", fn: () => fetchRemotive(q) },
    { name: "Arbeitnow", fn: () => fetchArbeitnow(q) },
    { name: "Jobicy", fn: () => fetchJobicy(q) },
    { name: "The Muse", fn: () => fetchTheMuse(q) },
    { name: "RemoteOK", fn: () => fetchRemoteOK(q) },
  ];
  if (process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY) {
    sources.push({ name: "Adzuna", fn: () => fetchAdzuna(q) });
  }
  if (process.env.RAPIDAPI_KEY) {
    sources.push({ name: "JSearch (LinkedIn/Indeed/Glassdoor)", fn: () => fetchJSearch(q) });
  }

  const results = await Promise.allSettled(sources.map((s) => s.fn()));
  const jobs: Job[] = [];
  const sourcesUsed: string[] = [];
  const errors: string[] = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled" && r.value.length > 0) {
      jobs.push(...r.value);
      sourcesUsed.push(sources[i].name);
    } else if (r.status === "rejected") {
      errors.push(`${sources[i].name}: ${String(r.reason).slice(0, 120)}`);
    }
  });

  const entry: CacheEntry = { jobs, fetchedAt: Date.now(), sourcesUsed, errors };
  // Serve stale cache if every source failed (network blip) rather than an empty board.
  if (jobs.length === 0 && cached) return cached;
  cache.set(key, entry);
  return entry;
}
