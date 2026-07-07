import { Job } from "../types";
import { SourceQuery, stripHtml, withTimeout } from "./index";

// Adzuna — location-based jobs in 16+ countries. Requires free ADZUNA_APP_ID / ADZUNA_APP_KEY.
// Docs: https://developer.adzuna.com/docs/search
const COUNTRY_HINTS: Record<string, string> = {
  india: "in", "united states": "us", usa: "us", "united kingdom": "gb", uk: "gb",
  germany: "de", france: "fr", canada: "ca", australia: "au", netherlands: "nl",
  singapore: "sg", brazil: "br", poland: "pl", italy: "it", spain: "es", austria: "at",
};

function countryFor(location: string): string {
  const lower = location.toLowerCase();
  for (const [name, code] of Object.entries(COUNTRY_HINTS)) {
    if (lower.includes(name)) return code;
  }
  return process.env.ADZUNA_COUNTRY || "us";
}

export async function fetchAdzuna(q: SourceQuery): Promise<Job[]> {
  const country = countryFor(q.location);
  const params = new URLSearchParams({
    app_id: process.env.ADZUNA_APP_ID!,
    app_key: process.env.ADZUNA_APP_KEY!,
    what: q.query,
    results_per_page: "50",
    "content-type": "application/json",
  });
  // Use only the city part for "where" — Adzuna matches on region names
  const city = q.location.split(",")[0]?.trim();
  if (city) params.append("where", city);
  const url = `https://api.adzuna.com/v1/api/jobs/${country}/search/1?${params.toString()}`;
  const res = await withTimeout(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const items: any[] = data.results ?? [];
  return items.map((j) => ({
    id: `adzuna-${j.id}`,
    title: j.title?.replace(/<\/?[^>]+>/g, "") ?? "",
    company: j.company?.display_name ?? "",
    location: j.location?.display_name ?? "",
    remote: /remote/i.test(`${j.title} ${j.description}`),
    url: j.redirect_url ?? "",
    source: "Adzuna",
    postedAt: j.created ?? "",
    salary:
      j.salary_min && j.salary_max
        ? `${Math.round(j.salary_min).toLocaleString()}–${Math.round(j.salary_max).toLocaleString()}/yr`
        : "",
    description: stripHtml(j.description ?? ""),
    tags: j.category?.label ? [j.category.label] : [],
  }));
}
