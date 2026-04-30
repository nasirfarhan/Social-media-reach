import { DiscoveredCreator } from "../discovery.result";
import { safeFetchJson } from "./http.utils";

type ApifyDatasetItem = Record<string, unknown>;

export async function discoverTwitterCreators(keywords: string[], limit: number): Promise<DiscoveredCreator[]> {
  const apifyToken = process.env.APIFY_TOKEN;
  const actorId = process.env.APIFY_TWITTER_ACTOR_ID || "apify/tweet-scraper-v2";
  if (!apifyToken) {
    return [];
  }

  const perKeywordLimit = Math.max(1, Math.ceil(limit / keywords.length));
  const creatorMap = new Map<string, { matchedKeywords: Set<string>; followerCount?: number; bio?: string; lastContentAt?: string; contentSignals?: string[] }>();

  for (const keyword of keywords) {
    const input = buildApifyInput(keyword, perKeywordLimit);
    const runUrl = `https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?token=${encodeURIComponent(apifyToken)}`;
    const items = await safeFetchJson<ApifyDatasetItem[]>(runUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input)
    });

    if (!items || items.length === 0) {
      continue;
    }

    for (const item of items) {
      const username = extractUsername(item);
      if (!username) {
        continue;
      }
      const key = username.toLowerCase();
      const signals = extractSignals(item);
      const followerCount = extractFollowerCount(item);
      const lastContentAt = extractLastContentAt(item);
      const bio = extractBio(item);

      const existing = creatorMap.get(key);
      if (!existing) {
        creatorMap.set(key, {
          matchedKeywords: new Set([keyword]),
          followerCount,
          bio,
          lastContentAt,
          contentSignals: signals
        });
      } else {
        existing.matchedKeywords.add(keyword);
        existing.followerCount = existing.followerCount ?? followerCount;
        existing.bio = existing.bio ?? bio;
        existing.lastContentAt = existing.lastContentAt ?? lastContentAt;
        existing.contentSignals = mergeSignals(existing.contentSignals, signals);
      }
    }
  }

  const discovered: DiscoveredCreator[] = [];
  for (const [username, data] of creatorMap.entries()) {
    discovered.push({
      platform: "twitter",
      handle: `@${username}`,
      profileUrl: `https://x.com/${username}`,
      matchedKeywords: Array.from(data.matchedKeywords),
      followerCount: data.followerCount,
      bio: data.bio,
      lastContentAt: data.lastContentAt,
      contentSignals: data.contentSignals
    });
  }

  return discovered.slice(0, limit);
}

function buildApifyInput(keyword: string, limit: number): Record<string, unknown> {
  return {
    searchTerms: [keyword],
    maxTweets: limit,
    sort: "Latest"
  };
}

function extractUsername(item: ApifyDatasetItem): string | null {
  const candidate =
    getString(item, "authorUsername") ||
    getString(item, "username") ||
    getNestedString(item, ["author", "username"]) ||
    getNestedString(item, ["user", "username"]) ||
    getNestedString(item, ["user", "screen_name"]) ||
    getNestedString(item, ["author", "screen_name"]);

  if (!candidate) {
    return null;
  }

  return candidate.replace(/^@/, "");
}

function extractSignals(item: ApifyDatasetItem): string[] {
  const text = getString(item, "text") || getNestedString(item, ["tweet", "text"]) || "";
  if (!text) {
    return [];
  }

  return text
    .toLowerCase()
    .split(/\s+/)
    .filter((token) => token.length >= 4)
    .slice(0, 20);
}

function extractFollowerCount(item: ApifyDatasetItem): number | undefined {
  const candidate =
    getNumber(item, "authorFollowers") ||
    getNestedNumber(item, ["author", "followersCount"]) ||
    getNestedNumber(item, ["user", "followers_count"]);

  return typeof candidate === "number" ? candidate : undefined;
}

function extractLastContentAt(item: ApifyDatasetItem): string | undefined {
  const candidate = getString(item, "createdAt") || getNestedString(item, ["tweet", "createdAt"]);
  if (!candidate) {
    return undefined;
  }

  const date = new Date(candidate);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function extractBio(item: ApifyDatasetItem): string | undefined {
  return (
    getString(item, "authorDescription") ||
    getNestedString(item, ["author", "description"]) ||
    getNestedString(item, ["user", "description"]) ||
    getNestedString(item, ["author", "bio"]) ||
    getNestedString(item, ["user", "bio"])
  ) || undefined;
}

function mergeSignals(existing: string[] | undefined, incoming: string[]): string[] {
  const merged = new Set([...(existing || []), ...incoming]);
  return Array.from(merged).slice(0, 30);
}

function getNumber(item: ApifyDatasetItem, key: string): number | undefined {
  const value = item[key];
  return typeof value === "number" ? value : undefined;
}

function getNestedNumber(item: ApifyDatasetItem, keys: string[]): number | undefined {
  let current: unknown = item;
  for (const key of keys) {
    if (!current || typeof current !== "object") {
      return undefined;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return typeof current === "number" ? current : undefined;
}

function getString(item: ApifyDatasetItem, key: string): string | null {
  const value = item[key];
  return typeof value === "string" ? value : null;
}

function getNestedString(item: ApifyDatasetItem, keys: string[]): string | null {
  let current: unknown = item;
  for (const key of keys) {
    if (!current || typeof current !== "object") {
      return null;
    }
    current = (current as Record<string, unknown>)[key];
  }
  return typeof current === "string" ? current : null;
}
