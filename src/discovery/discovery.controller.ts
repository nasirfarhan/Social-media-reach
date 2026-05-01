import { Body, Controller, Post } from "@nestjs/common";
import { DiscoveryService } from "./discovery.service";
import { DiscoveryRequestDto } from "./dto/discovery-request.dto";

@Controller("discovery")
export class DiscoveryController {
  constructor(private readonly discoveryService: DiscoveryService) {}

  @Post("search")
  async search(@Body() body: DiscoveryRequestDto): Promise<{ jobId: string; acceptedKeywords: string[]; platforms: string[]; discovered: Array<{ platform: string; handle: string; profileUrl: string; matchedKeywords: string[] }>; filtered: Array<{ platform: string; handle: string; profileUrl: string; matchedKeywords: string[] }>; segments: Array<{ label: string; creators: Array<{ platform: string; handle: string; profileUrl: string; matchedKeywords: string[] }> }>; brandFit?: Array<{ creator: { platform: string; handle: string; profileUrl: string; matchedKeywords: string[] }; score: number; mapping: string; reasons: string[] }>; outreach?: Array<{ creatorHandle: string; email: string; instagramDm: string }>; emailDispatch?: Array<{ creatorHandle: string; email: string; status: "sent" | "skipped" | "failed"; error?: string }> }> {
    return this.discoveryService.enqueueSearch(body);
  }
}
