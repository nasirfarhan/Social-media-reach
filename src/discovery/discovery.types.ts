export type DiscoveryPlatform = "youtube" | "instagram" | "twitter";

export interface DiscoveryJobPayload {
  keywords: string[];
  platforms: DiscoveryPlatform[];
  limit: number;
  requestedAt: string;
}
