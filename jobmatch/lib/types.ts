export interface Profile {
  name: string;
  email: string;
  phone: string;
  location: string;
  headline: string;
  yearsExperience: number;
  skills: string[];
  titles: string[];
  education: string[];
  summary: string;
  preferences: {
    desiredTitles: string[];
    desiredLocations: string[];
    remoteOnly: boolean;
  };
  analyzedWith: "claude" | "heuristic";
  createdAt: string;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  url: string;
  source: string;
  postedAt: string; // ISO date
  salary: string;
  description: string; // plain text, truncated
  tags: string[];
}

export interface ScoredJob extends Job {
  score: number;
  matchedSkills: string[];
  requiredYears: number | null;
  reasons: string[];
  applyNote: string;
}

export type JobStatus = "new" | "saved" | "applied" | "interview" | "rejected";
