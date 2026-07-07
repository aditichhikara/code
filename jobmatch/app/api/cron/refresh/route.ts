import { NextRequest, NextResponse } from "next/server";
import { aggregateJobs, cacheKeys } from "@/lib/sources";

export const maxDuration = 300;

// Daily cron (see vercel.json): re-warms the server-side job cache so the
// dashboard's morning load is instant. On serverless hosts the in-memory cache
// is per-instance, so the dashboard also auto-refreshes client-side every 24h —
// this endpoint is the primary daily-refresh mechanism on persistent hosts.
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const keys = cacheKeys();
  const refreshed: string[] = [];
  for (const key of keys) {
    const [query, location] = key.split("|");
    await aggregateJobs({ query, location }, { fresh: true });
    refreshed.push(key);
  }

  return NextResponse.json({ ok: true, refreshedQueries: refreshed, at: new Date().toISOString() });
}
