"use client";
import { Profile, JobStatus } from "./types";

const PROFILE_KEY = "jobmatch.profile";
const STATUS_KEY = "jobmatch.jobStatus";
const LAST_FETCH_KEY = "jobmatch.lastFetch";

export function loadProfile(): Profile | null {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as Profile) : null;
  } catch {
    return null;
  }
}

export function saveProfile(profile: Profile) {
  localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function clearProfile() {
  localStorage.removeItem(PROFILE_KEY);
}

export function loadStatuses(): Record<string, JobStatus> {
  try {
    return JSON.parse(localStorage.getItem(STATUS_KEY) ?? "{}");
  } catch {
    return {};
  }
}

export function setJobStatus(jobId: string, status: JobStatus) {
  const all = loadStatuses();
  if (status === "new") delete all[jobId];
  else all[jobId] = status;
  localStorage.setItem(STATUS_KEY, JSON.stringify(all));
}

export function lastFetchTime(): number {
  return parseInt(localStorage.getItem(LAST_FETCH_KEY) ?? "0", 10) || 0;
}

export function markFetched() {
  localStorage.setItem(LAST_FETCH_KEY, String(Date.now()));
}
