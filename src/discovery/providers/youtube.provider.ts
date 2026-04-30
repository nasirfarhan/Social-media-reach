import { DiscoveredCreator } from "../discovery.result";
import { safeFetchJson } from "./http.utils";

type ApifyDatasetItem = Record<string, unknown>;

export async function discoverYouTubeCreators(keywords: string[], limit: number): Promise<DiscoveredCreator[]> {
  const apifyToken = process.env.APIFY_TOKEN;
  const actorId = process.env.APIFY_YOUTUBE_ACTOR_ID || "streamers/youtube-scraper";
  if (!apifyToken) {
    return [];
  }

  const perKeywordLimit = Math.max(1, Math.ceil(limit / keywords.length));
  const channelMap = new Map<string, { matchedKeywords: Set<string>; profileUrl?: string; handle?: string; followerCount?: number; region?: string; bio?: string; lastContentAt?: string; contentSignals?: string[] }>();

  for (const keyword of keywords) {
    const items = await runYouTubeSearch(apifyToken, actorId, keyword, perKeywordLimit);
    if (!items || items.length === 0) {
      continue;
    }

    for (const item of items) {
      const channelId = extractChannelId(item);
      const handle = extractHandle(item);
      const profileUrl = extractProfileUrl(item, channelId, handle);
      const key = channelId || handle || profileUrl;
      if (!key) {
        continue;
      }

      const followerCount = extractFollowerCount(item);
      const region = extractRegion(item);
      const bio = extractBio(item);
      const lastContentAt = extractLastContentAt(item);
      const contentSignals = extractSignals([
        extractTitle(item),
        bio,
        extractLatestVideoTitle(item)
      ]);

      const existing = channelMap.get(key);
      if (!existing) {
        channelMap.set(key, {
          matchedKeywords: new Set([keyword]),
          profileUrl,
          handle,
          followerCount,
          region,
          bio,
          lastContentAt,
          contentSignals
        });
      } else {
        existing.matchedKeywords.add(keyword);
        existing.profileUrl = existing.profileUrl ?? profileUrl;
        existing.handle = existing.handle ?? handle;
        existing.followerCount = existing.followerCount ?? followerCount;
        existing.region = existing.region ?? region;
        existing.bio = existing.bio ?? bio;
        existing.lastContentAt = existing.lastContentAt ?? lastContentAt;
        existing.contentSignals = mergeSignals(existing.contentSignals, contentSignals);
      }
    }
  }

  const discovered: DiscoveredCreator[] = [];
  for (const [key, data] of channelMap.entries()) {
    const handle = data.handle || key;
    const profileUrl = data.profileUrl || `https://www.youtube.com/@${handle.replace(/^@/, "")}`;
    discovered.push({
      platform: "youtube",
      handle: handle.startsWith("@") ? handle : `@${handle}`,
      profileUrl,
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

async function runYouTubeSearch(
  token: string,
  actorId: string,
  keyword: string,
  limit: number
): Promise<ApifyDatasetItem[] | null> {
  const inputs = buildSearchInputs(keyword, limit);
  for (const input of inputs) {
    const items = await runApifyActor(token, actorId, input);
    if (items !== null) {
      return items;
    }
  }
  return null;
}

function buildSearchInputs(keyword: string, limit: number): Array<Record<string, unknown>> {
  return [
    { searchKeywords: keyword, maxResults: limit, searchType: "channel" },
    { search: keyword, maxResults: limit, searchType: "channel" },
    { queries: [keyword], maxResults: limit, type: "channel" },
    { search: keyword, limit, type: "channel" }
  ];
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

function extractChannelId(item: ApifyDatasetItem): string | undefined {
  return (
    getString(item, "channelId") ||
    getNestedString(item, ["channel", "id"]) ||
    getNestedString(item, ["channel", "channelId"])
  ) || undefined;
}

function extractHandle(item: ApifyDatasetItem): string | undefined {
  const candidate =
    getString(item, "channelHandle") ||
    getString(item, "handle") ||
    getString(item, "channelUsername") ||
    getNestedString(item, ["channel", "handle"]) ||
    getNestedString(item, ["channel", "username"]);

  if (!candidate) {
    return undefined;
  }

  return candidate.startsWith("@") ? candidate : `@${candidate}`;
}

function extractProfileUrl(item: ApifyDatasetItem, channelId?: string, handle?: string): string | undefined {
  const candidate =
    getString(item, "channelUrl") ||
    getNestedString(item, ["channel", "url"]) ||
    getNestedString(item, ["channel", "channelUrl"]);

  if (candidate) {
    return candidate;
  }

  if (handle) {
    return `https://www.youtube.com/${handle}`;
  }

  if (channelId) {
    return `https://www.youtube.com/channel/${channelId}`;
  }

  return undefined;
}

function extractFollowerCount(item: ApifyDatasetItem): number | undefined {
  const candidate =
    getNumber(item, "subscriberCount") ||
    getNumber(item, "followers") ||
    getNestedNumber(item, ["channel", "subscriberCount"]);

  return typeof candidate === "number" ? candidate : undefined;
}

function extractRegion(item: ApifyDatasetItem): string | undefined {
  return (
    getString(item, "country") ||
    getString(item, "channelCountry") ||
    getNestedString(item, ["channel", "country"]) ||
    getNestedString(item, ["channel", "countryCode"])
  ) || undefined;
}

function extractBio(item: ApifyDatasetItem): string | undefined {
  return (
    getString(item, "description") ||
    getString(item, "channelDescription") ||
    getNestedString(item, ["channel", "description"]) ||
    getNestedString(item, ["channel", "about"]) ||
    getNestedString(item, ["profile", "description"])
  ) || undefined;
}

function extractTitle(item: ApifyDatasetItem): string | undefined {
  return (
    getString(item, "title") ||
    getString(item, "channelTitle") ||
    getNestedString(item, ["channel", "title"]) ||
    getNestedString(item, ["channel", "name"])
  ) || undefined;
}

function extractLatestVideoTitle(item: ApifyDatasetItem): string | undefined {
  return (
    getString(item, "latestVideoTitle") ||
    getNestedString(item, ["latestVideo", "title"]) ||
    getNestedString(item, ["video", "title"])
  ) || undefined;
}

function extractLastContentAt(item: ApifyDatasetItem): string | undefined {
  const candidate =
    getString(item, "latestVideoDate") ||
    getString(item, "latestVideoPublishedAt") ||
    getString(item, "lastVideoDate") ||
    getNestedString(item, ["latestVideo", "publishedAt"]) ||
    getNestedString(item, ["video", "publishedAt"]);

  if (!candidate) {
    return undefined;
  }

  const date = new Date(candidate);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function extractSignals(values: Array<string | undefined>): string[] {
  const combined = values.filter(Boolean).join(" ").toLowerCase();
  if (!combined) {
    return [];
  }

  return combined.split(/\s+/).filter((token) => token.length >= 4).slice(0, 20);
}

function mergeSignals(existing: string[] | undefined, incoming: string[] | undefined): string[] {
  const merged = new Set([...(existing || []), ...(incoming || [])]);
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
