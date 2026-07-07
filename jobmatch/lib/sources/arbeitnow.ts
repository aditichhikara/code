import { Job } from "../types";
import { SourceQuery, stripHtml, withTimeout } from "./index";

// Arbeitnow job board API — European + remote jobs, no key required.
// Docs: https://www.arbeitnow.com/api/job-board-api
export async function fetchArbeitnow(q: SourceQuery): Promise<Job[]> {
  const res = await withTimeout("https://www.arbeitnow.com/api/job-board-api");
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const items: any[] = data.data ?? [];
  const needle = q.query.toLowerCase();
  const tokens = needle.split(/\s+/).filter((t) => t.length > 2);
  return items
    .filter((j) => {
      const hay = `${j.title} ${(j.tags ?? []).join(" ")}`.toLowerCase();
      return tokens.length === 0 || tokens.some((t) => hay.includes(t));
    })
    .map((j) => ({
      id: `arbeitnow-${j.slug}`,
      title: j.title ?? "",
      company: j.company_name ?? "",
      location: j.location || (j.remote ? "Remote" : ""),
      remote: Boolean(j.remote),
      url: j.url ?? "",
      source: "Arbeitnow",
      postedAt: j.created_at ? new Date(j.created_at * 1000).toISOString() : "",
      salary: "",
      description: stripHtml(j.description ?? ""),
      tags: (j.tags ?? []).slice(0, 12),
    }));
}
