import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { heuristicParse } from "@/lib/parse";
import { Profile } from "@/lib/types";

export const maxDuration = 60;

const PROFILE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "name",
    "email",
    "phone",
    "location",
    "headline",
    "years_experience",
    "skills",
    "titles",
    "education",
    "summary",
    "desired_titles",
  ],
  properties: {
    name: { type: "string", description: "Candidate full name, empty string if absent" },
    email: { type: "string" },
    phone: { type: "string" },
    location: { type: "string", description: "City, Country if determinable" },
    headline: { type: "string", description: "One-line professional headline" },
    years_experience: { type: "integer", description: "Total years of professional experience, 0 if fresher" },
    skills: { type: "array", items: { type: "string" }, description: "Technical and professional skills, canonical names" },
    titles: { type: "array", items: { type: "string" }, description: "Job titles held, most recent first" },
    education: { type: "array", items: { type: "string" }, description: "Degrees with institution and year" },
    summary: { type: "string", description: "3-4 sentence professional summary" },
    desired_titles: {
      type: "array",
      items: { type: "string" },
      description: "2-4 job titles this candidate should search for next, based on trajectory",
    },
  },
} as const;

async function claudeParse(text: string): Promise<Profile | null> {
  const client = new Anthropic();
  const response = await client.messages.create({
    model: "claude-opus-4-8",
    max_tokens: 4000,
    output_config: { format: { type: "json_schema", schema: PROFILE_SCHEMA } },
    messages: [
      {
        role: "user",
        content: `Analyze this CV/resume and extract a structured candidate profile. Be accurate: only include skills and titles actually evidenced in the CV. Compute total years of experience from employment date ranges.\n\n<cv>\n${text.slice(0, 60000)}\n</cv>`,
      },
    ],
  });

  const block = response.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") return null;
  const data = JSON.parse(block.text);

  return {
    name: data.name ?? "",
    email: data.email ?? "",
    phone: data.phone ?? "",
    location: data.location ?? "",
    headline: data.headline ?? "",
    yearsExperience: data.years_experience ?? 0,
    skills: data.skills ?? [],
    titles: data.titles ?? [],
    education: data.education ?? [],
    summary: data.summary ?? "",
    preferences: {
      desiredTitles: data.desired_titles?.length ? data.desired_titles : (data.titles ?? []).slice(0, 3),
      desiredLocations: data.location ? [data.location] : [],
      remoteOnly: false,
    },
    analyzedWith: "claude",
    createdAt: new Date().toISOString(),
  };
}

export async function POST(req: NextRequest) {
  let text: string;
  try {
    const body = await req.json();
    text = String(body.text ?? "");
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  if (text.trim().length < 100) {
    return NextResponse.json(
      { error: "Could not read enough text from the CV. Please upload a text-based PDF/DOCX or paste the CV text." },
      { status: 422 }
    );
  }

  if (process.env.ANTHROPIC_API_KEY) {
    try {
      const profile = await claudeParse(text);
      if (profile) return NextResponse.json({ profile });
    } catch (err) {
      console.error("Claude CV analysis failed, falling back to heuristic parser:", err);
    }
  }

  return NextResponse.json({ profile: heuristicParse(text) });
}
