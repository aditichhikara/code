import { Job } from "../types";
import { SourceQuery, stripHtml, withTimeout } from "./index";

// Remotive public API — remote jobs, no key required.
// Docs: https://github.com/remotive-com/remote-jobs-api
export async function fetchRemotive(q: SourceQuery): Promise<Job[]> {
  const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(q.query)}&limit=80`;
  const res = await withTimeout(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const jobs: unknown[] = data.jobs ?? [];
  return jobs.map((j: any) => ({
    id: `remotive-${j.id}`,
    title: j.title ?? "",
    company: j.company_name ?? "",
    location: j.candidate_required_location || "Remote",
    remote: true,
    url: j.url ?? "",
    source: "Remotive",
    postedAt: j.publication_date ?? "",
    salary: j.salary ?? "",
    description: stripHtml(j.description ?? ""),
    tags: (j.tags ?? []).slice(0, 12),
  }));
}
