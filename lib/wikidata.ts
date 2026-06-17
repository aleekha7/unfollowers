/**
 * Wikidata enrichment for Instagram usernames.
 *
 * Wikidata (the database behind Wikipedia) stores Instagram handles as
 * property P2003 on notable entities. We POST a SPARQL query with the list of
 * non-follower usernames and get back any that are known public figures,
 * brands, or organisations, along with a short English description.
 *
 * Privacy: usernames sent here are public Instagram handles, not personal
 * data. We only send the usernames, never the user's own account info.
 */

export interface WikidataMatch {
  /** Entity label e.g. "Cristiano Ronaldo" */
  label: string;
  /** Short English description e.g. "Portuguese professional footballer" */
  description: string | null;
  /** Resolved category derived from the description text */
  category: "brand" | "org";
}

const ENDPOINT = "https://query.wikidata.org/sparql";
const BATCH_SIZE = 150;
const TIMEOUT_MS = 10_000;

/**
 * Infer whether a Wikidata entity is an organisation or a celebrity/brand
 * from its English description. Defaults to "brand" (the celeb bucket) when
 * there is no description or it does not match org keywords.
 */
function categoryFromDescription(description: string | null): "brand" | "org" {
  if (!description) return "brand";
  const d = description.toLowerCase();
  const isOrg =
    d.includes("organization") || d.includes("organisation") ||
    d.includes("non-profit") || d.includes("nonprofit") ||
    d.includes("association") || d.includes("foundation") ||
    d.includes("federation") || d.includes("committee") ||
    d.includes("football club") || d.includes("sports club") ||
    d.includes("university") || d.includes("college") ||
    d.includes("government") || d.includes("ministry") ||
    d.includes("council") || d.includes("union") ||
    d.includes("ngo") || d.includes("charity");
  return isOrg ? "org" : "brand";
}

/** Escape a username for safe inclusion in a SPARQL VALUES clause. */
function sparqlString(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

/** Fetch one batch and return username -> WikidataMatch. */
async function fetchBatch(
  usernames: string[]
): Promise<Map<string, WikidataMatch>> {
  const values = usernames.map(sparqlString).join(" ");
  const query = `
SELECT ?username ?itemLabel ?description WHERE {
  VALUES ?username { ${values} }
  ?item wdt:P2003 ?username .
  OPTIONAL {
    ?item schema:description ?description .
    FILTER(LANG(?description) = "en")
  }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en" }
}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Accept: "application/sparql-results+json",
        "User-Agent": "Unfollowers/1.0",
      },
      body: `query=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });

    clearTimeout(timer);
    if (!res.ok) return new Map();

    const json = await res.json() as {
      results: { bindings: Array<Record<string, { value: string }>> };
    };

    const out = new Map<string, WikidataMatch>();
    for (const row of json.results?.bindings ?? []) {
      const username = row.username?.value?.toLowerCase();
      const label = row.itemLabel?.value;
      const description = row.description?.value ?? null;
      if (username && label) {
        out.set(username, {
          label,
          description,
          category: categoryFromDescription(description),
        });
      }
    }
    return out;
  } catch {
    clearTimeout(timer);
    return new Map();
  }
}

/**
 * Query Wikidata for all usernames in parallel batches.
 * Never throws — returns an empty map on any network or parse error.
 */
export async function enrichWithWikidata(
  usernames: string[]
): Promise<Map<string, WikidataMatch>> {
  if (usernames.length === 0) return new Map();

  const chunks: string[][] = [];
  for (let i = 0; i < usernames.length; i += BATCH_SIZE) {
    chunks.push(usernames.slice(i, i + BATCH_SIZE));
  }

  const results = await Promise.allSettled(chunks.map(fetchBatch));
  const merged = new Map<string, WikidataMatch>();
  for (const r of results) {
    if (r.status === "fulfilled") {
      for (const [k, v] of r.value) merged.set(k, v);
    }
  }
  return merged;
}
