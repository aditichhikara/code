import { Job } from "../types";
import { SourceQuery, stripHtml, withTimeout } from "./index";

// RemoteOK public API — remote jobs, no key required (attribution + link-back required by their ToS).
export async function fetchRemoteOK(q: SourceQuery): Promise<Job[]> {
  const res = await withTimeout("https://remoteok.com/api", {
    headers: { "User-Agent": "JobMatch/1.0 (job aggregation dashboard)" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  // First array element is a legal notice object, not a job.
  const items: any[] = Array.isArray(data) ? data.filter((j) => j && j.id && j.position) : [];
  const tokens = q.query.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
  return items
    .filter((j) => {
      const hay = `${j.position} ${(j.tags ?? []).join(" ")}`.toLowerCase();
      return tokens.length === 0 || tokens.some((t) => hay.includes(t));
    })
    .map((j) => ({
      id: `remoteok-${j.id}`,
      title: j.position ?? "",
      company: j.company ?? "",
      location: j.location || "Remote",
      remote: true,
      url: j.url ?? `https://remoteok.com/l/${j.id}`,
      source: "RemoteOK",
      postedAt: j.date ?? "",
      salary:
        j.salary_min && j.salary_max ? `$${Math.round(j.salary_min / 1000)}k–$${Math.round(j.salary_max / 1000)}k/yr` : "",
      description: stripHtml(j.description ?? ""),
      tags: (j.tags ?? []).slice(0, 12),
    }));
}
