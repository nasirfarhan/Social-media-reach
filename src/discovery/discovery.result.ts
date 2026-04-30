export interface DiscoveredCreator {
  platform: "youtube" | "instagram" | "twitter";
  handle: string;
  profileUrl: string;
  matchedKeywords: string[];
  followerCount?: number;
  region?: string;
  bio?: string;
  lastContentAt?: string;
  contentSignals?: string[];
}

export interface DiscoveryResult {
  jobId: string;
  discovered: DiscoveredCreator[];
  filtered: DiscoveredCreator[];
  segments: Array<{ label: string; creators: DiscoveredCreator[] }>;
  brandFit?: Array<{
    creator: DiscoveredCreator;
    score: number;
    mapping: string;
    reasons: string[];
  }>;
  outreach?: Array<{
    creatorHandle: string;
    email: string;
    instagramDm: string;
  }>;
  emailDispatch?: Array<{
    creatorHandle: string;
    email: string;
    status: "sent" | "skipped" | "failed";
    error?: string;
  }>;
}
