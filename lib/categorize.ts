/**
 * Categorization of non-followers.
 *
 * We cannot call the Instagram API without auth, so we cannot truly know what
 * an account is. Instead we make a best-effort *guess* from the username using
 * simple keyword heuristics, and let the user override that guess by tapping a
 * row's toggle. Manual choices are persisted to localStorage so they survive a
 * refresh or a re-upload of the same data.
 *
 * The filter tabs (Real people / Celebrities-brands-orgs) use the *effective*
 * category: the manual override if one exists, otherwise the guess. That is
 * why every account shows up under a tab even before you tag anything.
 */

import { knownCategory } from "./knownAccounts";

export type Category = "unknown" | "real" | "brand" | "org";

/** Storage key for the per-username manual category map. */
const STORAGE_KEY = "unfollowers:categories";

/** Human-readable labels for each category. */
export const CATEGORY_LABELS: Record<Category, string> = {
  unknown: "Unknown",
  real: "Real person",
  brand: "Brand/celeb",
  org: "Org",
};

/**
 * Categories that count as "celebrities / brands / orgs" for the filter tab of
 * the same name.
 */
export const BRAND_LIKE: Category[] = ["brand", "org"];

/* ------------------------------------------------------------------ */
/* Heuristic guessing                                                  */
/* ------------------------------------------------------------------ */

// Substrings anywhere in the handle that strongly suggest an organisation.
const ORG_SUBSTRINGS = [
  "foundation", "university", "college", "academy", "museum", "charity",
  "nonprofit", "ngo", "association", "society", "council", "institute",
  "ministry", "department", "official", "club",
];

// Whole-token matches (split on . _ - and digits) for organisations. Kept as
// exact tokens because they are short and would over-match as substrings.
const ORG_TOKENS = ["org", "gov", "edu", "fc", "united", "team", "school"];

// Substrings that suggest a brand, shop, or public/media figure.
const BRAND_SUBSTRINGS = [
  "store", "shop", "boutique", "studio", "media", "magazine", "records",
  "clothing", "apparel", "cosmetics", "skincare", "fitness", "marketing",
  "solutions", "consulting", "productions", "photography", "jewelry",
  "beauty", "fashion", "coffee", "kitchen", "restaurant", "brand", "agency",
  "official", "music", "films", "design",
];

// Whole-token matches for brands.
const BRAND_TOKENS = [
  "co", "inc", "ltd", "llc", "hq", "tv", "fm", "app", "io", "ai", "film",
  "eats", "wear", "market", "mart", "shop", "store",
];

/** Split a handle into alphanumeric tokens. */
function tokenize(username: string): string[] {
  return username.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

/**
 * Best-effort guess of an account's category from its username alone.
 * Defaults to "real" when nothing brand- or org-like is found.
 */
export function guessCategory(username: string): Exclude<Category, "unknown"> {
  const u = username.toLowerCase();

  // 1. Exact match against the curated list of famous accounts. This is the
  //    only way to catch celebrities, whose handles look like normal people.
  const known = knownCategory(u);
  if (known) return known;

  // 2. Fall back to keyword heuristics on the handle text.
  const tokens = tokenize(u);
  const hasToken = (kw: string) => tokens.includes(kw);
  const hasSub = (kw: string) => u.includes(kw);

  if (ORG_SUBSTRINGS.some(hasSub) || ORG_TOKENS.some(hasToken)) return "org";
  if (BRAND_SUBSTRINGS.some(hasSub) || BRAND_TOKENS.some(hasToken)) return "brand";
  return "real";
}

/* ------------------------------------------------------------------ */
/* Persistence                                                         */
/* ------------------------------------------------------------------ */

/**
 * Read the full username -> manual category map from localStorage. Returns an
 * empty object when nothing is stored yet or the value is unreadable.
 */
export function loadCategories(): Record<string, Category> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, Category>) : {};
  } catch {
    return {};
  }
}

/** Write the whole map back to localStorage, failing silently if blocked. */
function persist(map: Record<string, Category>) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Storage may be full or blocked (private mode). The in-memory state still
    // updates for the current session.
  }
}

/**
 * Persist a single username's manual category override.
 */
export function saveCategory(username: string, category: Category): Record<string, Category> {
  const next = { ...loadCategories(), [username]: category };
  persist(next);
  return next;
}

/**
 * Remove a username's manual override so it falls back to the guess.
 */
export function clearCategory(username: string): Record<string, Category> {
  const next = { ...loadCategories() };
  delete next[username];
  persist(next);
  return next;
}

/* ------------------------------------------------------------------ */
/* Resolution                                                          */
/* ------------------------------------------------------------------ */

/**
 * Resolve a username's raw manual category, defaulting to "unknown".
 */
export function categoryFor(
  username: string,
  categories: Record<string, Category>
): Category {
  return categories[username] ?? "unknown";
}

/**
 * Resolve a username's *effective* category: the manual override if the user
 * set one, otherwise the heuristic guess. This is what the filter tabs, the
 * row highlight, and the CSV export use.
 */
export function effectiveCategoryFor(
  username: string,
  categories: Record<string, Category>
): Exclude<Category, "unknown"> {
  const manual = categories[username];
  if (manual && manual !== "unknown") return manual;
  return guessCategory(username);
}

/**
 * Whether the effective category came from a manual choice (true) or is just a
 * guess (false). Used to visually distinguish confirmed tags from guesses.
 */
export function isManuallyTagged(
  username: string,
  categories: Record<string, Category>
): boolean {
  const manual = categories[username];
  return !!manual && manual !== "unknown";
}
