import { DiscoveredCreator } from "../discovery.result";

export interface FilterOutcome {
  passed: DiscoveredCreator[];
  failed: Array<{ creator: DiscoveredCreator; reasons: string[] }>;
}

const MIN_FOLLOWERS = 5000;
const MAX_FOLLOWERS = 100000;
const RECENT_DAYS = 45;

export function filterCreators(creators: DiscoveredCreator[], keywords: string[]): FilterOutcome {
  const passed: DiscoveredCreator[] = [];
  const failed: Array<{ creator: DiscoveredCreator; reasons: string[] }> = [];

  for (const creator of creators) {
    const reasons: string[] = [];

    if (!isFollowerCountInRange(creator.followerCount)) {
      reasons.push("follower_count_out_of_range");
    }

    if (!isIndiaRegion(creator.platform, creator.region, creator.bio)) {
      reasons.push("region_not_india");
    }

    if (!isRecentActivity(creator.lastContentAt)) {
      reasons.push("inactive_or_missing_recent_content");
    }

    if (!isKeywordRelevant(creator, keywords)) {
      reasons.push("content_not_keyword_aligned");
    }

    if (reasons.length === 0) {
      passed.push(creator);
    } else {
      failed.push({ creator, reasons });
    }
  }

  return { passed, failed };
}

function isFollowerCountInRange(followerCount?: number): boolean {
  if (typeof followerCount !== "number") {
    return false;
  }

  return followerCount >= MIN_FOLLOWERS && followerCount <= MAX_FOLLOWERS;
}

function isIndiaRegion(platform: DiscoveredCreator["platform"], region?: string, bio?: string): boolean {
  if (platform === "youtube") {
    if (!region) {
      return true;
    }

    const normalized = region.trim().toLowerCase();
    return normalized === "in" || normalized === "india" || normalized.includes("india");
  }

  if (region) {
    const normalized = region.trim().toLowerCase();
    if (normalized === "in" || normalized === "india" || normalized.includes("india")) {
      return true;
    }
  }

  if (!bio) {
    return false;
  }

  const normalizedBio = bio.toLowerCase();
  return hasIndiaLocation(normalizedBio);
}

function hasIndiaLocation(text: string): boolean {
  const normalized = text.replace(/[^a-z0-9\s]/g, " ");
  const tokens = new Set(normalized.split(/\s+/).filter(Boolean));

  for (const state of INDIA_STATES_UT) {
    if (containsPhrase(tokens, normalized, state)) {
      return true;
    }
  }

  for (const city of INDIA_CITIES) {
    if (containsPhrase(tokens, normalized, city)) {
      return true;
    }
  }

  return false;
}

function containsPhrase(tokens: Set<string>, text: string, phrase: string): boolean {
  const normalizedPhrase = phrase.toLowerCase();
  if (normalizedPhrase.includes(" ")) {
    return text.includes(normalizedPhrase);
  }
  return tokens.has(normalizedPhrase);
}

const INDIA_STATES_UT = [
  "andhra pradesh",
  "arunachal pradesh",
  "assam",
  "bihar",
  "chhattisgarh",
  "goa",
  "gujarat",
  "haryana",
  "himachal pradesh",
  "jharkhand",
  "karnataka",
  "kerala",
  "madhya pradesh",
  "maharashtra",
  "manipur",
  "meghalaya",
  "mizoram",
  "nagaland",
  "odisha",
  "punjab",
  "rajasthan",
  "sikkim",
  "tamil nadu",
  "telangana",
  "tripura",
  "uttar pradesh",
  "uttarakhand",
  "west bengal",
  "andaman and nicobar islands",
  "chandigarh",
  "dadra and nagar haveli",
  "daman and diu",
  "delhi",
  "jammu and kashmir",
  "ladakh",
  "lakshadweep",
  "puducherry"
];

const INDIA_CITIES = [
  "mumbai",
  "delhi",
  "bengaluru",
  "bangalore",
  "hyderabad",
  "chennai",
  "kolkata",
  "pune",
  "ahmedabad",
  "surat",
  "jaipur",
  "lucknow",
  "kanpur",
  "nagpur",
  "indore",
  "bhopal",
  "patna",
  "bhubaneswar",
  "visakhapatnam",
  "kochi",
  "kozhikode",
  "thiruvananthapuram",
  "coimbatore",
  "madurai",
  "vadodara",
  "rajkot",
  "ludhiana",
  "amritsar",
  "chandigarh",
  "guwahati",
  "ranchi",
  "raipur",
  "dehradun",
  "agra",
  "varanasi",
  "noida",
  "gurugram",
  "ghaziabad",
  "faridabad",
  "mysuru",
  "mysore",
  "jodhpur",
  "udaipur",
  "goa",
  "srinagar",
  "imphal",
  "shillong",
  "aizawl",
  "kohima",
  "panaji",
  "gangtok"
];

function isRecentActivity(lastContentAt?: string): boolean {
  if (!lastContentAt) {
    return false;
  }

  const date = new Date(lastContentAt);
  if (Number.isNaN(date.getTime())) {
    return false;
  }

  const diffMs = Date.now() - date.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays <= RECENT_DAYS;
}

function isKeywordRelevant(creator: DiscoveredCreator, keywords: string[]): boolean {
  if (creator.matchedKeywords && creator.matchedKeywords.length > 0) {
    return true;
  }

  const signalText = (creator.contentSignals || []).join(" ").toLowerCase();
  if (!signalText) {
    return false;
  }

  return keywords.some((keyword) => signalText.includes(keyword.toLowerCase()));
}
