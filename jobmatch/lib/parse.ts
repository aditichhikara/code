import { Profile } from "./types";
import { extractSkills, KNOWN_TITLES } from "./skills";

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_RE = /(\+?\d{1,3}[\s.-]?)?(\(?\d{2,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,6}/;

const DEGREE_RE =
  /\b(b\.?\s?tech|m\.?\s?tech|b\.?\s?e\b|m\.?\s?e\b|b\.?\s?sc|m\.?\s?sc|b\.?\s?a\b|m\.?\s?a\b|b\.?\s?com|m\.?\s?com|bca|mca|mba|ph\.?d|bachelor|master|diploma|undergraduate|postgraduate)/i;

/** Estimate total years of experience from explicit statements or date ranges. */
export function estimateYears(text: string): number {
  // 1) Explicit: "5 years of experience", "3+ years"
  const explicit = text.match(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)(?:\s+of)?\s+(?:\w+\s+){0,2}?experience/i);
  if (explicit) return Math.min(40, parseInt(explicit[1], 10));

  // 2) Date ranges: "Jan 2019 - Present", "2018 – 2021", "06/2020 to 03/2023"
  const now = new Date().getFullYear();
  const ranges =
    text.match(
      /(?:19|20)\d{2}\s*(?:-|–|—|to)\s*(?:[A-Za-z]{3,9}\.?,?\s*)?(?:(?:19|20)\d{2}|present|current|now|till date|date)/gi
    ) || [];
  let months = 0;
  for (const r of ranges) {
    const years = r.match(/(?:19|20)\d{2}/g) || [];
    if (!years[0]) continue;
    const start = parseInt(years[0], 10);
    const end = years[1] ? parseInt(years[1], 10) : now;
    if (end >= start && end - start < 45) months += (end - start) * 12;
  }
  if (months > 0) return Math.min(40, Math.round(months / 12));
  return 0;
}

function extractName(text: string): string {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (const line of lines.slice(0, 8)) {
    // A name line: 2-4 words, letters only, no keywords, reasonably short
    if (
      /^[A-Za-z][A-Za-z.'-]*(?:\s+[A-Za-z][A-Za-z.'-]*){1,3}$/.test(line) &&
      line.length <= 40 &&
      !/resume|curriculum|vitae|cv|profile|email|phone|address|objective|summary/i.test(line)
    ) {
      return line;
    }
  }
  return "";
}

function extractLocation(text: string): string {
  // "Location: X" style labels
  const labeled = text.match(/(?:location|address|based in|city)\s*[:\-]\s*([^\n,;|]{2,60}(?:,\s*[^\n,;|]{2,40})?)/i);
  if (labeled) return labeled[1].trim();
  // "City, Country/State" pattern near the top of the CV
  const head = text.split(/\r?\n/).slice(0, 12).join("\n");
  const cityLine = head.match(/\b([A-Z][a-zA-Z]{2,20}),\s*([A-Z][a-zA-Z]{1,20})\b/);
  if (cityLine) return `${cityLine[1]}, ${cityLine[2]}`;
  return "";
}

function extractTitles(text: string): string[] {
  const lower = text.toLowerCase();
  const found: { title: string; idx: number }[] = [];
  for (const title of KNOWN_TITLES) {
    const idx = lower.indexOf(title);
    if (idx >= 0) found.push({ title, idx });
  }
  // Prefer titles appearing earlier in the CV (usually the current/most recent role)
  found.sort((a, b) => a.idx - b.idx);
  const seen = new Set<string>();
  const titles: string[] = [];
  for (const f of found) {
    // Skip titles fully contained in an already-selected longer title
    if ([...seen].some((t) => t.includes(f.title))) continue;
    seen.add(f.title);
    titles.push(f.title.replace(/\b\w/g, (c) => c.toUpperCase()));
    if (titles.length >= 5) break;
  }
  return titles;
}

function extractEducation(text: string): string[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim());
  const edu: string[] = [];
  for (const line of lines) {
    if (line.length > 4 && line.length < 160 && DEGREE_RE.test(line)) {
      edu.push(line);
      if (edu.length >= 4) break;
    }
  }
  return edu;
}

/** Zero-dependency heuristic CV analysis — used when no ANTHROPIC_API_KEY is configured. */
export function heuristicParse(text: string): Profile {
  const skills = extractSkills(text);
  const titles = extractTitles(text);
  const years = estimateYears(text);
  const name = extractName(text);
  const emailMatch = text.match(EMAIL_RE);
  const phoneMatch = text.match(PHONE_RE);
  const location = extractLocation(text);

  const headline =
    titles.length > 0
      ? `${titles[0]}${years > 0 ? ` · ${years}+ years experience` : ""}`
      : skills.slice(0, 3).join(" · ");

  return {
    name,
    email: emailMatch ? emailMatch[0] : "",
    phone: phoneMatch ? phoneMatch[0].trim() : "",
    location,
    headline,
    yearsExperience: years,
    skills,
    titles,
    education: extractEducation(text),
    summary: `Candidate with ${years > 0 ? `${years} year(s) of` : ""} experience${
      titles[0] ? ` as ${titles[0]}` : ""
    }. Key skills: ${skills.slice(0, 10).join(", ") || "n/a"}.`,
    preferences: {
      desiredTitles: titles.slice(0, 3),
      desiredLocations: location ? [location] : [],
      remoteOnly: false,
    },
    analyzedWith: "heuristic",
    createdAt: new Date().toISOString(),
  };
}
