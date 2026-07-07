import { Job } from "../types";
import { SourceQuery, stripHtml, withTimeout } from "./index";

// JSearch (RapidAPI) — aggregates postings from LinkedIn, Indeed, Glassdoor, ZipRecruiter, etc.
// Requires RAPIDAPI_KEY (free tier available).
export async function fetchJSearch(q: SourceQuery): Promise<Job[]> {
  const query = q.location ? `${q.query} in ${q.location}` : q.query;
  const params = new URLSearchParams({ query, num_pages: "1", page: "1" });
  const res = await withTimeout(`https://jsearch.p.rapidapi.com/search?${params.toString()}`, {
    headers: {
      "X-RapidAPI-Key": process.env.RAPIDAPI_KEY!,
      "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const items: any[] = data.data ?? [];
  return items.map((j) => ({
    id: `jsearch-${j.job_id}`,
    title: j.job_title ?? "",
    company: j.employer_name ?? "",
    location:
      [j.job_city, j.job_state, j.job_country].filter(Boolean).join(", ") ||
      (j.job_is_remote ? "Remote" : ""),
    remote: Boolean(j.job_is_remote),
    url: j.job_apply_link ?? "",
    source: `JSearch${j.job_publisher ? ` · ${j.job_publisher}` : ""}`,
    postedAt: j.job_posted_at_datetime_utc ?? "",
    salary:
      j.job_min_salary && j.job_max_salary
        ? `${j.job_salary_currency ?? ""} ${Math.round(j.job_min_salary).toLocaleString()}–${Math.round(
            j.job_max_salary
          ).toLocaleString()}/${(j.job_salary_period ?? "yr").toLowerCase()}`
        : "",
    description: stripHtml(j.job_description ?? ""),
    tags: (j.job_highlights?.Qualifications ?? []).slice(0, 3),
  }));
}
