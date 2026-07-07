import { Job } from "../types";
import { SourceQuery, stripHtml, withTimeout } from "./index";

// Jobicy public API — remote jobs, no key required.
// Docs: https://jobicy.com/jobs-rss-feed (API v2)
export async function fetchJobicy(q: SourceQuery): Promise<Job[]> {
  const tag = encodeURIComponent(q.query.split(/\s+/)[0] ?? "");
  const url = `https://jobicy.com/api/v2/remote-jobs?count=50&tag=${tag}`;
  const res = await withTimeout(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const items: any[] = data.jobs ?? [];
  return items.map((j) => ({
    id: `jobicy-${j.id}`,
    title: j.jobTitle ?? "",
    company: j.companyName ?? "",
    location: j.jobGeo || "Remote",
    remote: true,
    url: j.url ?? "",
    source: "Jobicy",
    postedAt: j.pubDate ? new Date(j.pubDate).toISOString() : "",
    salary:
      j.annualSalaryMin && j.annualSalaryMax
        ? `${j.salaryCurrency ?? ""} ${j.annualSalaryMin}–${j.annualSalaryMax}/yr`.trim()
        : "",
    description: stripHtml(j.jobDescription ?? j.jobExcerpt ?? ""),
    tags: [j.jobLevel, ...(Array.isArray(j.jobIndustry) ? j.jobIndustry : [])].filter(Boolean).slice(0, 12),
  }));
}
