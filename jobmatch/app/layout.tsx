import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "JobMatch — your CV, matched to jobs daily",
  description:
    "Upload your CV, get an AI-analyzed profile, and a daily-refreshed dashboard of matched jobs from multiple job portals.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="topbar">
          <Link href="/" className="brand">
            <span className="brand-mark">◆</span> JobMatch
          </Link>
          <nav>
            <Link href="/profile">My Profile</Link>
            <Link href="/dashboard" className="nav-cta">
              Job Dashboard
            </Link>
          </nav>
        </header>
        <main>{children}</main>
        <footer className="footer">
          Jobs aggregated from Remotive, Arbeitnow, Jobicy, The Muse, RemoteOK — plus Adzuna &amp; LinkedIn/Indeed
          (via JSearch) when configured. Refreshed daily.
        </footer>
      </body>
    </html>
  );
}
