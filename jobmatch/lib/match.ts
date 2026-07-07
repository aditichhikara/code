import { Job, ScoredJob } from "./types";
import { SKILL_ALIASES, escapeAlias } from "./skills";

export interface MatchCriteria {
  skills: string[];
  titles: string[];
  yearsExperience: number;
  location: string;
  remoteOnly: boolean;
}

const STOPWORDS = new Set([
  "senior", "junior", "lead", "principal", "staff", "sr", "jr", "i", "ii", "iii",
  "the", "a", "an", "of", "and", "or", "at", "in", "for", "to", "with", "remote",
]);

function titleTokens(title: string): string[] {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s/+-]/g, " ")
    .split(/[\s/,+-]+/)
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

/** Extract "N+ years" style requirements from a job description. Returns the smallest requirement found. */
export function requiredYears(description: string): number | null {
  const matches = [
    ...description.matchAll(/(\d{1,2})\s*(?:\+|\s*-\s*\d{1,2})?\s*(?:years?|yrs?)(?:'|’)?(?:\s+of)?\s+(?:\w+\s+){0,3}?(?:experience|exp\b)/gi),
    ...description.matchAll(/(?:minimum|min\.?|at least)\s+(\d{1,2})\s*(?:years?|yrs?)/gi),
  ];
  const nums = matches.map((m) => parseInt(m[1], 10)).filter((n) => n > 0 && n <= 20);
  if (nums.length === 0) return null;
  return Math.min(...nums);
}

function jobSkills(job: Job, candidateSkills: string[]): string[] {
  const haystack = `${job.title} ${job.tags.join(" ")} ${job.description}`.toLowerCase();
  const matched: string[] = [];
  for (const skill of candidateSkills) {
    const aliases = SKILL_ALIASES[skill] ?? [skill.toLowerCase()];
    for (const alias of aliases) {
      const re = new RegExp(`(^|[^a-z0-9])(${escapeAlias(alias)})($|[^a-z0-9])`, "i");
      if (re.test(haystack)) {
        matched.push(skill);
        break;
      }
    }
  }
  return matched;
}

const REMOTE_LOCATION_RE = /remote|anywhere|worldwide|work from home|wfh|global/i;

function locationScore(job: Job, criteria: MatchCriteria): { pts: number; reason: string } {
  const jobLoc = job.location.toLowerCase();
  if (job.remote || REMOTE_LOCATION_RE.test(jobLoc)) {
    return { pts: 15, reason: "Remote-friendly role" };
  }
  if (criteria.remoteOnly) {
    return { pts: 0, reason: "On-site role but you prefer remote" };
  }
  if (criteria.location) {
    const parts = criteria.location
      .toLowerCase()
      .split(/[,/]/)
      .map((p) => p.trim())
      .filter((p) => p.length > 2);
    if (parts.some((p) => jobLoc.includes(p))) {
      return { pts: 15, reason: `Located in your area (${job.location})` };
    }
  }
  return { pts: 4, reason: `Different location (${job.location || "unspecified"})` };
}

/**
 * Score a job 0-100 for the given candidate criteria.
 * Weights: skills 45, title 25, experience fit 15, location 15.
 */
export function scoreJob(job: Job, criteria: MatchCriteria): ScoredJob {
  const reasons: string[] = [];

  // --- Skills (45) ---
  const matched = jobSkills(job, criteria.skills);
  const skillPts =
    criteria.skills.length === 0
      ? 20
      : Math.round(45 * Math.min(1, matched.length / Math.min(6, Math.max(1, criteria.skills.length))));
  if (matched.length > 0) reasons.push(`${matched.length} of your skills match (${matched.slice(0, 5).join(", ")})`);

  // --- Title (25) ---
  const jTokens = new Set(titleTokens(job.title));
  let bestOverlap = 0;
  for (const t of criteria.titles) {
    const cTokens = titleTokens(t);
    if (cTokens.length === 0) continue;
    const overlap = cTokens.filter((tok) => jTokens.has(tok)).length / cTokens.length;
    bestOverlap = Math.max(bestOverlap, overlap);
  }
  const titlePts = Math.round(25 * bestOverlap);
  if (bestOverlap >= 0.5) reasons.push(`Role title matches your experience ("${job.title}")`);

  // --- Experience fit (15) ---
  const reqYears = requiredYears(job.description);
  let expPts = 10; // unknown requirement -> neutral
  if (reqYears !== null) {
    if (criteria.yearsExperience >= reqYears) {
      expPts = 15;
      reasons.push(`You meet the ${reqYears}+ years requirement`);
    } else if (reqYears - criteria.yearsExperience <= 1) {
      expPts = 8;
      reasons.push(`Slightly under the ${reqYears} years asked (you have ${criteria.yearsExperience})`);
    } else {
      expPts = 2;
      reasons.push(`Asks for ${reqYears}+ years (you have ${criteria.yearsExperience})`);
    }
  }

  // --- Location (15) ---
  const loc = locationScore(job, criteria);
  reasons.push(loc.reason);

  // --- Recency bonus (up to +5) ---
  let recency = 0;
  const ageDays = (Date.now() - new Date(job.postedAt).getTime()) / 86400000;
  if (!isNaN(ageDays)) {
    if (ageDays <= 3) recency = 5;
    else if (ageDays <= 10) recency = 3;
    else if (ageDays <= 30) recency = 1;
  }

  const score = Math.max(0, Math.min(100, skillPts + titlePts + expPts + loc.pts + recency));

  const applyNote = job.remote
    ? "Direct application — the button opens the official application page."
    : "This posting is applied to on the employer/portal site — the button takes you straight to it.";

  return { ...job, score, matchedSkills: matched, requiredYears: reqYears, reasons, applyNote };
}

/** De-duplicate jobs that appear on multiple boards (same title + company). */
export function dedupeJobs(jobs: Job[]): Job[] {
  const seen = new Map<string, Job>();
  for (const job of jobs) {
    const key = `${job.title.toLowerCase().trim()}::${job.company.toLowerCase().trim()}`;
    if (!seen.has(key)) seen.set(key, job);
  }
  return [...seen.values()];
}

export function rankJobs(jobs: Job[], criteria: MatchCriteria, limit = 150): ScoredJob[] {
  return dedupeJobs(jobs)
    .map((j) => scoreJob(j, criteria))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
