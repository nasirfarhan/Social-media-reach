import { Injectable, BadRequestException } from "@nestjs/common";
import { BrandProfileDto, DiscoveryRequestDto } from "./dto/discovery-request.dto";
import { DiscoveredCreator } from "./discovery.result";
import { DiscoveryPlatform } from "./discovery.types";
import { discoverYouTubeCreators } from "./providers/youtube.provider";
import { discoverInstagramCreators } from "./providers/instagram.provider";
import { discoverTwitterCreators } from "./providers/twitter.provider";
import { filterCreators } from "./filtering/filters";
import { segmentCreators } from "./filtering/segmentation";
import { scoreBrandFit } from "./scoring/brand-fit";
import { generateOutreachMessages } from "../outreach/message-generator";
import { EmailService } from "../outreach/email.service";

@Injectable()
export class DiscoveryService {
  async enqueueSearch(request: DiscoveryRequestDto): Promise<{ jobId: string; acceptedKeywords: string[]; platforms: string[]; discovered: DiscoveredCreator[]; filtered: DiscoveredCreator[]; segments: Array<{ label: string; creators: DiscoveredCreator[] }>; brandFit?: Array<{ creator: DiscoveredCreator; score: number; mapping: string; reasons: string[] }>; outreach?: Array<{ creatorHandle: string; email: string; instagramDm: string }>; emailDispatch?: Array<{ creatorHandle: string; email: string; status: "sent" | "skipped" | "failed"; error?: string }> }> {
    const acceptedKeywords = this.normalizeKeywords(request.keywords);
    if (acceptedKeywords.length === 0) {
      throw new BadRequestException("No valid keywords provided.");
    }

    const platforms = (request.platforms && request.platforms.length > 0)
      ? request.platforms
      : ["youtube", "instagram"];

    const jobId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
    const totalLimit = request.limit || 50;
    const perPlatformLimit = Math.max(1, Math.ceil(totalLimit / platforms.length));

    const results = await Promise.all(
      platforms.map((platform) => this.discoverPlatform(platform, acceptedKeywords, perPlatformLimit))
    );

    const flattened = results.flat();
    const deduped = this.dedupeCreators(flattened);

    const discovered = deduped.slice(0, totalLimit);
    const filtering = filterCreators(discovered, acceptedKeywords);
    const segments = segmentCreators(filtering.passed);

    const normalizedBrand = request.brand
      ? this.normalizeBrandProfile(request.brand, acceptedKeywords)
      : undefined;

    const brandFit = normalizedBrand
      ? scoreBrandFit(filtering.passed, normalizedBrand)
      : undefined;

    const outreach = normalizedBrand
      ? generateOutreachMessages(filtering.passed, normalizedBrand, brandFit, segments)
      : undefined;
    const emailDispatch = await this.dispatchEmailsIfRequested(outreach, request);

    return { jobId, acceptedKeywords, platforms, discovered, filtered: filtering.passed, segments, brandFit, outreach, emailDispatch };
  }

  private normalizeKeywords(keywords: string[]): string[] {
    return keywords
      .map((keyword) => keyword.trim().toLowerCase())
      .filter((keyword) => keyword.length >= 3);
  }

  private normalizeBrandProfile(brand: BrandProfileDto, fallbackKeywords: string[]) {
    const normalizedKeywords = (brand.keywords || [])
      .map((keyword) => keyword.trim())
      .filter((keyword) => keyword.length > 0);

    return {
      category: brand.category,
      offering: (brand.offering || "").trim() || "custom collaboration",
      keywords: normalizedKeywords.length > 0 ? normalizedKeywords : fallbackKeywords
    };
  }

  private async discoverPlatform(platform: DiscoveryPlatform, keywords: string[], limit: number): Promise<DiscoveredCreator[]> {
    if (platform === "youtube") {
      return discoverYouTubeCreators(keywords, limit);
    }

    if (platform === "instagram") {
      return discoverInstagramCreators(keywords, limit);
    }

    if (platform === "twitter") {
      return discoverTwitterCreators(keywords, limit);
    }

    return [];
  }

  private dedupeCreators(creators: DiscoveredCreator[]): DiscoveredCreator[] {
    const map = new Map<string, DiscoveredCreator>();
    for (const creator of creators) {
      const key = `${creator.platform}:${creator.handle.toLowerCase()}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, creator);
        continue;
      }

      const mergedKeywords = new Set([...existing.matchedKeywords, ...creator.matchedKeywords]);
      existing.matchedKeywords = Array.from(mergedKeywords);
    }

    return Array.from(map.values());
  }

  private async dispatchEmailsIfRequested(
    outreach: Array<{ creatorHandle: string; email: string; instagramDm: string }> | undefined,
    request: DiscoveryRequestDto
  ): Promise<Array<{ creatorHandle: string; email: string; status: "sent" | "skipped" | "failed"; error?: string }> | undefined> {
    if (!request.sendEmail || !outreach || outreach.length === 0) {
      return undefined;
    }

    const recipientMap = new Map<string, string>();
    for (const recipient of request.emailRecipients || []) {
      recipientMap.set(recipient.handle.toLowerCase(), recipient.email);
    }

    const payloads: Array<{ creatorHandle: string; to: string; subject: string; body: string }> = [];
    const skipped: Array<{ creatorHandle: string; email: string; status: "skipped"; error?: string }> = [];

    for (const message of outreach) {
      const email = recipientMap.get(message.creatorHandle.toLowerCase());
      if (!email) {
        skipped.push({ creatorHandle: message.creatorHandle, email: "", status: "skipped", error: "missing_email" });
        continue;
      }
      payloads.push({
        creatorHandle: message.creatorHandle,
        to: email,
        subject: "Collaboration opportunity",
        body: message.email
      });
    }

    const emailService = new EmailService();
    const sent = await emailService.sendMany(payloads);
    return [...sent, ...skipped];
  }
}
