"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Instagram,
  UserPlus,
  Users,
  UserX,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import StatCard from "@/components/StatCard";
import ResultsTable from "@/components/ResultsTable";
import ThemeToggle from "@/components/ThemeToggle";
import { RESULT_STORAGE_KEY } from "@/components/UploadZone";
import type { ParseResult } from "@/lib/parseInstagram";
import { enrichWithWikidata, type WikidataMatch } from "@/lib/wikidata";

export default function ResultsPage() {
  const router = useRouter();
  const [result, setResult] = useState<ParseResult | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "missing">("loading");
  const [wikidata, setWikidata] = useState<Map<string, WikidataMatch>>(new Map());
  const [wikidataLoading, setWikidataLoading] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(RESULT_STORAGE_KEY);
      if (!raw) { setStatus("missing"); return; }
      const parsed = JSON.parse(raw) as ParseResult;
      setResult(parsed);
      setStatus("ready");

      // Kick off the Wikidata lookup in the background. Results appear
      // progressively — the table is usable immediately while this runs.
      if (parsed.notFollowingBack.length > 0) {
        setWikidataLoading(true);
        const usernames = parsed.notFollowingBack.map((r) => r.username);
        enrichWithWikidata(usernames).then((map) => {
          setWikidata(map);
          setWikidataLoading(false);
        });
      }
    } catch {
      setStatus("missing");
    }
  }, []);

  if (status === "missing") {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center px-4 text-center">
        <UserX className="h-8 w-8 text-neutral-400" aria-hidden="true" />
        <h1 className="mt-4 text-lg font-semibold">No results to show</h1>
        <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
          Upload your Instagram data export to see who doesn&apos;t follow you back.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-instagram px-4 py-2 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to upload
        </Link>
      </main>
    );
  }

  if (status === "loading" || !result) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md items-center justify-center px-4">
        <p className="text-sm text-neutral-500 dark:text-neutral-400">Loading your results...</p>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      {/* Header */}
      <header className="flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-instagram text-white">
            <Instagram className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Unfollowers</span>
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            New upload
          </button>
          <ThemeToggle />
        </div>
      </header>

      {/* Stat cards */}
      <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="You follow" value={result.following} icon={UserPlus} />
        <StatCard label="Your followers" value={result.followers} icon={Users} />
        <StatCard
          label="Not following back"
          value={result.notFollowingBack.length}
          icon={UserX}
          highlight
        />
      </section>

      {/* Results table */}
      <section className="mt-6">
        <ResultsTable
          rows={result.notFollowingBack}
          wikidataMap={wikidata}
          wikidataLoading={wikidataLoading}
        />
      </section>

      {/* Privacy note */}
      <p className="mt-6 flex items-center justify-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
        <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-500" aria-hidden="true" />
        Your export is processed on your device. Usernames are checked against Wikidata (Wikipedia&apos;s public database) to identify known accounts.
      </p>
    </main>
  );
}
