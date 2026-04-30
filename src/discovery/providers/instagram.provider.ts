import { DiscoveredCreator } from "../discovery.result";
import { safeFetchJson } from "./http.utils";

type ApifyDatasetItem = Record<string, unknown>;

export async function discoverInstagramCreators(keywords: string[], limit: number): Promise<DiscoveredCreator[]> {
  const apifyToken = process.env.APIFY_TOKEN;
  if (!apifyToken) {
    return [];
  }

  const hashtagActor = process.env.APIFY_INSTAGRAM_HASHTAG_ACTOR_ID || "apify/instagram-hashtag-scraper";
  const profileActor = process.env.APIFY_INSTAGRAM_PROFILE_ACTOR_ID || "apify/instagram-profile-scraper";
  const postActor = process.env.APIFY_INSTAGRAM_POST_ACTOR_ID || "apify/instagram-post-scraper";

  const perKeywordLimit = Math.max(1, Math.ceil(limit / keywords.length));
  const creatorMap = new Map<string, { matchedKeywords: Set<string>; followerCount?: number; region?: string; bio?: string; lastContentAt?: string; contentSignals?: string[] }>();

  for (const keyword of keywords) {
    const hashtagInput = buildHashtagInput(keyword, perKeywordLimit);
    const hashtagItems = await runApifyActor(apifyToken, hashtagActor, hashtagInput);
    if (!hashtagItems || hashtagItems.length === 0) {
      continue;
    }

    const usernames = extractUsernames(hashtagItems).slice(0, perKeywordLimit);
    if (usernames.length === 0) {
      continue;
    }

    const profileItems = await runApifyActor(apifyToken, profileActor, buildProfileInput(usernames));
    const postItems = await runPostActors(apifyToken, postActor, usernames, 6);

    const profileMap = indexByUsername(profileItems || []);
    const postMap = indexPostsByUsername(postItems || []);

    for (const username of usernames) {
      const key = username.toLowerCase();
      const profileItem = profileMap.get(key);
      const postSignals = postMap.get(key) || { signals: [], lastContentAt: undefined };
      const followerCount = extractFollowerCount(profileItem || {});
      const region = extractRegion(profileItem || {});
      const bio = extractBio(profileItem || {});

      const existing = creatorMap.get(key);
      if (!existing) {
        creatorMap.set(key, {
          matchedKeywords: new Set([keyword]),
          followerCount,
          region,
          bio,
          lastContentAt: postSignals.lastContentAt,
          contentSignals: postSignals.signals
        });
      } else {
        existing.matchedKeywords.add(keyword);
        existing.followerCount = existing.followerCount ?? followerCount;
        existing.region = existing.region ?? region;
        existing.bio = existing.bio ?? bio;
        existing.lastContentAt = existing.lastContentAt ?? postSignals.lastContentAt;
        existing.contentSignals = mergeSignals(existing.contentSignals, postSignals.signals);
      }
    }
  }

  const discovered: DiscoveredCreator[] = [];
  for (const [username, data] of creatorMap.entries()) {
    discovered.push({
      platform: "instagram",
      handle: `@${username}`,
      profileUrl: `https://www.instagram.com/${username}/`,
      matchedKeywords: Array.from(data.matchedKeywords),
      followerCount: data.followerCount,
      region: data.region,
      bio: data.bio,
      lastContentAt: data.lastContentAt,
      contentSignals: data.contentSignals
    });
  }

  return discovered.slice(0, limit);
}

function mergeSignals(existing: string[] | undefined, incoming: string[]): string[] {
  const merged = new Set([...(existing || []), ...incoming]);
  return Array.from(merged).slice(0, 30);
}

function buildHashtagInput(keyword: string, limit: number): Record<string, unknown> {
  const cleaned = keyword.trim();
  const hashtag = cleaned.replace(/[^a-z0-9_]+/gi, "");
  const searchValue = hashtag || cleaned;

  return {
    hashtags: [searchValue],
    resultsLimit: limit,
    search: searchValue
  };
}

function buildProfileInput(usernames: string[]): Record<string, unknown> {
  return {
    usernames,
    resultsLimit: usernames.length
  };
}

function buildPostInput(username: string, limit: number): Record<string, unknown> {
  return {
    username,
    resultsLimit: limit,
    resultsType: "posts"
  };
}

async function runPostActors(
  token: string,
  actorId: string,
  usernames: string[],
  limit: number
): Promise<ApifyDatasetItem[] | null> {
  const allItems: ApifyDatasetItem[] = [];
  for (const username of usernames) {
    const items = await runApifyActor(token, actorId, buildPostInput(username, limit));
    if (items && items.length > 0) {
      allItems.push(...items);
    }
  }

  return allItems;
}

async function runApifyActor(
  token: string,
  actorId: string,
  input: Record<string, unknown>
): Promise<ApifyDatasetItem[] | null> {
  const runUrl = `https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}`;
  return safeFetchJson<ApifyDatasetItem[]>(runUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input)
  });
}

function extractUsernames(items: ApifyDatasetItem[]): string[] {
  const usernames: string[] = [];
  for (const item of items) {
    const username = extractUsername(item);
    if (username) {
      usernames.push(username);
    }
  }
  return Array.from(new Set(usernames));
}

function indexByUsername(items: ApifyDatasetItem[]): Map<string, ApifyDatasetItem> {
  const map = new Map<string, ApifyDatasetItem>();
  for (const item of items) {
    const username = extractUsername(item);
    if (!username) {
      continue;
    }
    map.set(username.toLowerCase(), item);
  }
  return map;
}

function indexPostsByUsername(items: ApifyDatasetItem[]): Map<string, { signals: string[]; lastContentAt?: string }> {
  const map = new Map<string, { signals: string[]; lastContentAt?: string }>();
  for (const item of items) {
    const username = extractUsername(item);
    if (!username) {
      continue;
    }
    const key = username.toLowerCase();
    const signals = extractSignals(item);
    const lastContentAt = extractLastContentAt(item);
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { signals, lastContentAt });
    } else {
      existing.signals = mergeSignals(existing.signals, signals);
      existing.lastContentAt = existing.lastContentAt ?? lastContentAt;
    }
  }
  return map;
}

function extractUsername(item: ApifyDatasetItem): string | null {
  const candidate =
    getString(item, "ownerUsername") ||
    getString(item, "username") ||
    getNestedString(item, ["owner", "username"]) ||
    getNestedString(item, ["author", "username"]) ||
    getNestedString(item, ["user", "username"]) ||
    getNestedString(item, ["user", "name"]);

  if (!candidate) {
    return null;
  }

  return candidate.replace(/^@/, "");
}

function extractSignals(item: ApifyDatasetItem): string[] {
  const text =
    getString(item, "caption") ||
    getString(item, "text") ||
    getString(item, "title") ||
    getNestedString(item, ["caption", "text"]) ||
    "";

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
    getNumber(item, "followersCount") ||
    getNestedNumber(item, ["owner", "followersCount"]) ||
    getNestedNumber(item, ["user", "followersCount"]) ||
    getNestedNumber(item, ["author", "followersCount"]) ||
    getNestedNumber(item, ["owner", "edgeFollowedBy", "count"]);

  return typeof candidate === "number" ? candidate : undefined;
}

function extractLastContentAt(item: ApifyDatasetItem): string | undefined {
  const candidate =
    getString(item, "takenAt") ||
    getString(item, "timestamp") ||
    getString(item, "createdAt") ||
    getNestedString(item, ["takenAtTimestamp"]) ||
    getNestedString(item, ["latestPost", "createdAt"]);

  if (!candidate) {
    return undefined;
  }

  const date = new Date(candidate);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function extractRegion(item: ApifyDatasetItem): string | undefined {
  return getString(item, "location") || getNestedString(item, ["location", "name"]);
}

function extractBio(item: ApifyDatasetItem): string | undefined {
  return (
    getString(item, "biography") ||
    getString(item, "bio") ||
    getNestedString(item, ["user", "biography"]) ||
    getNestedString(item, ["profile", "biography"]) ||
    getNestedString(item, ["profile", "bio"])
  ) || undefined;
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
