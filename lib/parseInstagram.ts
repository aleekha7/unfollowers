import JSZip from "jszip";

/**
 * A single account that you follow but who does not follow you back.
 */
export interface NonFollower {
  /** Lowercased Instagram handle. */
  username: string;
  /** Human readable "month year" string, or null if we have no timestamp. */
  followedSince: string | null;
  /** Raw unix timestamp (seconds) of when you followed them, or null. */
  followedTimestamp: number | null;
  /** Direct link to the profile. */
  url: string;
}

/**
 * The shape returned to the UI after a successful parse.
 */
export interface ParseResult {
  /** How many accounts you follow. */
  following: number;
  /** How many accounts follow you. */
  followers: number;
  /** Everyone you follow who does not follow you back. */
  notFollowingBack: NonFollower[];
}

/**
 * Error thrown when we can read the zip but it does not contain the files we
 * need, or those files are not in the format Instagram exports. The message is
 * safe to show directly to the user.
 */
export class InstagramParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InstagramParseError";
  }
}

/**
 * Instagram's "followers" files are an array of entries. Each entry holds a
 * `string_list_data` array whose first item carries the actual handle.
 */
interface FollowerEntry {
  string_list_data?: Array<{ value?: string; timestamp?: number; href?: string }>;
}

/**
 * Instagram's "following" file wraps the list under `relationships_following`.
 * Each item carries the handle in `title` and the follow time in the first
 * `string_list_data` entry's timestamp.
 */
interface FollowingFile {
  relationships_following?: Array<{
    title?: string;
    string_list_data?: Array<{ value?: string; timestamp?: number; href?: string }>;
  }>;
}

/**
 * Format a unix timestamp (in seconds) into a "month year" label, e.g.
 * "March 2024". Returns null when the timestamp is missing or invalid so the
 * UI can show a neutral placeholder instead of "Invalid Date".
 *
 * We import date-fns lazily-friendly by keeping the import at module scope; the
 * function itself is pure.
 */
import { format } from "date-fns";

function formatFollowedSince(timestamp?: number | null): string | null {
  if (typeof timestamp !== "number" || !Number.isFinite(timestamp) || timestamp <= 0) {
    return null;
  }
  try {
    // Instagram timestamps are in seconds; JS Date expects milliseconds.
    return format(new Date(timestamp * 1000), "MMMM yyyy");
  } catch {
    return null;
  }
}

/**
 * Locate a file inside the loaded zip by trying several known path variants.
 * Instagram has shipped the export with and without a leading `connections/`
 * folder, and occasionally nests everything under a top-level folder, so we
 * also fall back to a suffix match across every entry in the archive.
 */
function findZipFile(zip: JSZip, candidates: string[]): JSZip.JSZipObject | null {
  // 1. Exact matches against the known relative paths.
  for (const path of candidates) {
    const file = zip.file(path);
    if (file) return file;
  }

  // 2. Suffix match: handles an extra top-level folder wrapping the export.
  const allFiles = Object.values(zip.files).filter((f) => !f.dir);
  for (const candidate of candidates) {
    const match = allFiles.find((f) =>
      f.name.replace(/\\/g, "/").toLowerCase().endsWith(candidate.toLowerCase())
    );
    if (match) return match;
  }

  return null;
}

/**
 * Safely JSON.parse text, throwing a friendly error on failure.
 */
function parseJson<T>(text: string, label: string): T {
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new InstagramParseError(
      `The ${label} file in your export could not be read. It may be corrupted. Try downloading your data again.`
    );
  }
}

/**
 * Parse an Instagram data export zip entirely in the browser and compute who
 * does not follow you back.
 *
 * @param file The `.zip` file the user selected.
 * @throws {InstagramParseError} with a user-friendly message on any problem.
 */
export async function parseInstagramZip(file: File): Promise<ParseResult> {
  // Guard against the wrong file type up front.
  const looksLikeZip =
    file.type === "application/zip" ||
    file.type === "application/x-zip-compressed" ||
    file.name.toLowerCase().endsWith(".zip");

  if (!looksLikeZip) {
    throw new InstagramParseError(
      "That does not look like a .zip file. Please upload the .zip you downloaded from Instagram."
    );
  }

  // Load the archive. JSZip rejects if the bytes are not a valid zip.
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new InstagramParseError(
      "We could not open that zip file. Make sure it is the unmodified .zip from Instagram and try again."
    );
  }

  // Followers: Instagram may split into followers_1.json, followers_2.json, ...
  // Find every followers part across the common path variants.
  const followersFiles = collectFollowersFiles(zip);
  const followingFile = findZipFile(zip, [
    "connections/followers_and_following/following.json",
    "followers_and_following/following.json",
    "following.json",
  ]);

  if (followersFiles.length === 0 && !followingFile) {
    throw new InstagramParseError(
      "We could not find your followers or following lists in that zip. Make sure you chose the JSON format when downloading, and uploaded the followers_and_following export."
    );
  }
  if (followersFiles.length === 0) {
    throw new InstagramParseError(
      "We found your following list but not your followers list. Make sure the followers_1.json file is included in the export."
    );
  }
  if (!followingFile) {
    throw new InstagramParseError(
      "We found your followers list but not your following list. Make sure the following.json file is included in the export."
    );
  }

  // --- Followers: build a set of lowercased handles. ---
  const followersSet = new Set<string>();
  for (const f of followersFiles) {
    const text = await f.async("string");
    const data = parseJson<FollowerEntry[]>(text, "followers");
    if (!Array.isArray(data)) continue; // tolerate an unexpected shape
    for (const entry of data) {
      const value = entry?.string_list_data?.[0]?.value;
      if (typeof value === "string" && value.trim()) {
        followersSet.add(value.toLowerCase().trim());
      }
    }
  }

  // --- Following: extract handle + timestamp. ---
  const followingText = await followingFile.async("string");
  const followingData = parseJson<FollowingFile>(followingText, "following");
  const relationships = Array.isArray(followingData?.relationships_following)
    ? followingData.relationships_following
    : [];

  // De-duplicate following entries by handle while keeping the timestamp.
  const followingMap = new Map<string, number | null>();
  for (const item of relationships) {
    const rawTitle = typeof item?.title === "string" ? item.title : item?.string_list_data?.[0]?.value;
    if (typeof rawTitle !== "string" || !rawTitle.trim()) continue;
    const username = rawTitle.toLowerCase().trim();
    const timestamp = item?.string_list_data?.[0]?.timestamp ?? null;
    if (!followingMap.has(username)) {
      followingMap.set(username, typeof timestamp === "number" ? timestamp : null);
    }
  }

  // --- Compute who does not follow back. ---
  const notFollowingBack: NonFollower[] = [];
  for (const [username, timestamp] of followingMap) {
    if (!followersSet.has(username)) {
      notFollowingBack.push({
        username,
        followedTimestamp: timestamp,
        followedSince: formatFollowedSince(timestamp),
        // Use the original-cased handle for the URL is unnecessary since
        // Instagram handles are case-insensitive; lowercase is safe and clean.
        url: `https://www.instagram.com/${username}`,
      });
    }
  }

  // Sort newest follows first; entries without a timestamp sink to the bottom.
  notFollowingBack.sort((a, b) => {
    if (a.followedTimestamp == null && b.followedTimestamp == null) {
      return a.username.localeCompare(b.username);
    }
    if (a.followedTimestamp == null) return 1;
    if (b.followedTimestamp == null) return -1;
    return b.followedTimestamp - a.followedTimestamp;
  });

  return {
    following: followingMap.size,
    followers: followersSet.size,
    notFollowingBack,
  };
}

/**
 * Collect every followers part file (followers.json, followers_1.json,
 * followers_2.json, ...) across the known path variants.
 */
function collectFollowersFiles(zip: JSZip): JSZip.JSZipObject[] {
  const found: JSZip.JSZipObject[] = [];
  const seen = new Set<string>();

  const isFollowersPart = (name: string): boolean => {
    const normalized = name.replace(/\\/g, "/").toLowerCase();
    return /(^|\/)followers(_\d+)?\.json$/.test(normalized);
  };

  for (const f of Object.values(zip.files)) {
    if (f.dir) continue;
    if (isFollowersPart(f.name) && !seen.has(f.name)) {
      seen.add(f.name);
      found.push(f);
    }
  }

  return found;
}
