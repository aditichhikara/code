import { Job } from "../types";
import { SourceQuery, stripHtml, withTimeout } from "./index";

// The Muse public API — company-hosted postings incl. on-site roles, no key required.
// Docs: https://www.themuse.com/developers/api/v2
export async function fetchTheMuse(q: SourceQuery): Promise<Job[]> {
  const params = new URLSearchParams({ page: "1" });
  if (q.location) params.append("location", q.location);
  const res = await withTimeout(`https://www.themuse.com/api/public/jobs?${params.toString()}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const items: any[] = data.results ?? [];
  const tokens = q.query.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
  return items
    .filter((j) => {
      const hay = `${j.name} ${(j.categories ?? []).map((c: any) => c.name).join(" ")}`.toLowerCase();
      return tokens.length === 0 || tokens.some((t) => hay.includes(t));
    })
    .map((j) => {
      const locations = (j.locations ?? []).map((l: any) => l.name).join("; ");
      return {
        id: `themuse-${j.id}`,
        title: j.name ?? "",
        company: j.company?.name ?? "",
        location: locations || "Unspecified",
        remote: /flexible|remote/i.test(locations),
        url: j.refs?.landing_page ?? "",
        source: "The Muse",
        postedAt: j.publication_date ?? "",
        salary: "",
        description: stripHtml(j.contents ?? ""),
        tags: (j.levels ?? []).map((l: any) => l.name).slice(0, 6),
      };
    });
}
