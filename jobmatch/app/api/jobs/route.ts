import { NextRequest, NextResponse } from "next/server";
import { aggregateJobs } from "@/lib/sources";
import { rankJobs, MatchCriteria } from "@/lib/match";

export const maxDuration = 60;

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;

  const titles = (p.get("titles") ?? "").split("||").map((t) => t.trim()).filter(Boolean);
  const skills = (p.get("skills") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  const location = p.get("location") ?? "";
  const years = parseInt(p.get("years") ?? "0", 10) || 0;
  const remoteOnly = p.get("remoteOnly") === "1";
  const fresh = p.get("fresh") === "1";

  const query = titles[0] || skills.slice(0, 2).join(" ") || "software engineer";

  const { jobs, fetchedAt, sourcesUsed, errors } = await aggregateJobs({ query, location }, { fresh });

  const criteria: MatchCriteria = { skills, titles, yearsExperience: years, location, remoteOnly };
  const ranked = rankJobs(jobs, criteria);

  return NextResponse.json({
    jobs: ranked,
    total: ranked.length,
    fetchedAt,
    sourcesUsed,
    errors,
  });
}
