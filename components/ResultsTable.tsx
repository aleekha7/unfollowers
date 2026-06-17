"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, ExternalLink, Copy, Check, Download, Loader2 } from "lucide-react";
import type { NonFollower } from "@/lib/parseInstagram";
import type { WikidataMatch } from "@/lib/wikidata";
import {
  type Category,
  CATEGORY_LABELS,
  BRAND_LIKE,
  loadCategories,
  saveCategory,
  clearCategory,
  isManuallyTagged,
  guessCategory,
} from "@/lib/categorize";

type FilterTab = "all" | "real" | "brand";

const FILTER_TABS: { id: FilterTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "real", label: "Real people" },
  { id: "brand", label: "Known celebrities/brands/orgs" },
];

const TOGGLE_OPTIONS: Exclude<Category, "unknown">[] = ["real", "brand", "org"];

interface ResultsTableProps {
  rows: NonFollower[];
  wikidataMap: Map<string, WikidataMatch>;
  wikidataLoading: boolean;
}

/**
 * Resolve the effective category for a username. Priority:
 *   1. Manual override (user tapped a tag)
 *   2. Wikidata match (confident, sourced from Wikipedia)
 *   3. Curated handle list + keyword heuristic (guessCategory)
 */
function resolveCategory(
  username: string,
  categories: Record<string, Category>,
  wikidataMap: Map<string, WikidataMatch>
): Exclude<Category, "unknown"> {
  const manual = categories[username];
  if (manual && manual !== "unknown") return manual;
  const wiki = wikidataMap.get(username);
  if (wiki) return wiki.category;
  return guessCategory(username);
}

/**
 * The source label shown next to the tag toggle. Tells the user how we
 * determined the category so they know whether to trust it.
 */
function resolveSource(
  username: string,
  categories: Record<string, Category>,
  wikidataMap: Map<string, WikidataMatch>
): "manual" | "wikidata" | "auto" {
  if (isManuallyTagged(username, categories)) return "manual";
  if (wikidataMap.has(username)) return "wikidata";
  return "auto";
}

export default function ResultsTable({
  rows,
  wikidataMap,
  wikidataLoading,
}: ResultsTableProps) {
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<FilterTab>("all");
  const [categories, setCategories] = useState<Record<string, Category>>({});
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCategories(loadCategories());
  }, []);

  function handleTag(username: string, next: Exclude<Category, "unknown">) {
    if (categories[username] === next) {
      setCategories(clearCategory(username));
    } else {
      setCategories(saveCategory(username, next));
    }
  }

  const visibleRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (q && !row.username.includes(q)) return false;
      const category = resolveCategory(row.username, categories, wikidataMap);
      if (tab === "real") return category === "real";
      if (tab === "brand") return BRAND_LIKE.includes(category);
      return true;
    });
  }, [rows, query, tab, categories, wikidataMap]);

  async function handleCopy() {
    const text = visibleRows.map((r) => r.username).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard blocked in some contexts
    }
  }

  function handleExportCsv() {
    const escape = (v: string) => {
      const needsQuotes = /[",\n]/.test(v);
      return needsQuotes ? `"${v.replace(/"/g, '""')}"` : v;
    };
    const header = ["username", "wikidata_name", "wikidata_description", "followed_since", "category", "profile_url"];
    const lines = [header.join(",")];
    for (const row of visibleRows) {
      const wiki = wikidataMap.get(row.username);
      const category = resolveCategory(row.username, categories, wikidataMap);
      lines.push([
        escape(row.username),
        escape(wiki?.label ?? ""),
        escape(wiki?.description ?? ""),
        escape(row.followedSince ?? ""),
        escape(CATEGORY_LABELS[category]),
        escape(row.url),
      ].join(","));
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "instagram-non-followers.csv";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-neutral-200 p-4 dark:border-neutral-800 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search usernames"
            aria-label="Search usernames"
            className="w-full rounded-lg border border-neutral-200 bg-white py-2 pl-9 pr-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-400 focus:outline-none dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-100 dark:focus:border-neutral-500"
          />
        </div>

        <div className="flex items-center gap-2">
          {/* Wikidata lookup status */}
          {wikidataLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs text-neutral-400 dark:text-neutral-500">
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              Identifying accounts...
            </span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            disabled={visibleRows.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            {copied ? (
              <><Check className="h-4 w-4 text-emerald-600 dark:text-emerald-500" aria-hidden="true" />Copied</>
            ) : (
              <><Copy className="h-4 w-4" aria-hidden="true" />Copy list</>
            )}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={visibleRows.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-neutral-200 p-2 dark:border-neutral-800">
        {FILTER_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            aria-pressed={tab === t.id}
            className={[
              "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              tab === t.id
                ? "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900"
                : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-800",
            ].join(" ")}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Table */}
      {visibleRows.length === 0 ? (
        <div className="px-4 py-16 text-center">
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            {rows.length === 0
              ? "Good news. Everyone you follow follows you back."
              : "No accounts match your search and filter."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs uppercase tracking-wide text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                <th scope="col" className="px-4 py-3 font-medium">Username</th>
                <th scope="col" className="px-4 py-3 font-medium">Followed since</th>
                <th scope="col" className="px-4 py-3 font-medium">Tag</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Profile</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => {
                const active = resolveCategory(row.username, categories, wikidataMap);
                const source = resolveSource(row.username, categories, wikidataMap);
                const wiki = wikidataMap.get(row.username);

                return (
                  <tr
                    key={row.username}
                    className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50 dark:border-neutral-800/70 dark:hover:bg-neutral-800/40"
                  >
                    {/* Username + optional Wikidata description */}
                    <td className="px-4 py-3">
                      <span className="font-medium text-neutral-900 dark:text-neutral-100">
                        @{row.username}
                      </span>
                      {wiki && (
                        <span className="block text-xs text-neutral-400 dark:text-neutral-500">
                          {wiki.label}
                          {wiki.description ? ` — ${wiki.description}` : ""}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-neutral-500 dark:text-neutral-400">
                      {row.followedSince ?? "Unknown"}
                    </td>

                    {/* Tag toggle */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="inline-flex overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-700">
                          {TOGGLE_OPTIONS.map((opt, i) => {
                            const isActive = active === opt;
                            const confirmedClass = "bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900";
                            const wikidataClass = "bg-blue-50 text-blue-800 dark:bg-blue-950 dark:text-blue-200";
                            const autoClass = "bg-neutral-100 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-200";
                            let activeClass = autoClass;
                            if (isActive) {
                              if (source === "manual") activeClass = confirmedClass;
                              else if (source === "wikidata") activeClass = wikidataClass;
                              else activeClass = autoClass;
                            }
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => handleTag(row.username, opt)}
                                aria-pressed={isActive}
                                className={[
                                  "px-2.5 py-1 text-xs font-medium transition-colors",
                                  i > 0 ? "border-l border-neutral-200 dark:border-neutral-700" : "",
                                  isActive
                                    ? activeClass
                                    : "bg-white text-neutral-600 hover:bg-neutral-100 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800",
                                ].join(" ")}
                              >
                                {CATEGORY_LABELS[opt]}
                              </button>
                            );
                          })}
                        </div>
                        {/* Source badge */}
                        {source === "wikidata" && (
                          <span className="text-[10px] font-medium uppercase tracking-wide text-blue-500 dark:text-blue-400">
                            Wikipedia
                          </span>
                        )}
                        {source === "auto" && (
                          <span className="text-[10px] font-medium uppercase tracking-wide text-neutral-400 dark:text-neutral-500">
                            auto
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3 text-right">
                      <a
                        href={row.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open @${row.username} on Instagram in a new tab`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-instagram dark:text-neutral-400 dark:hover:bg-neutral-800"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Footer */}
      <div className="flex flex-col gap-1 border-t border-neutral-200 px-4 py-3 text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400 sm:flex-row sm:items-center sm:justify-between">
        <span>
          Showing {visibleRows.length.toLocaleString()} of {rows.length.toLocaleString()} accounts
        </span>
        <span className="text-neutral-400 dark:text-neutral-500">
          Wikipedia-verified accounts are tagged automatically. Tap any tag to correct it.
        </span>
      </div>
    </div>
  );
}
