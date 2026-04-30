import { DiscoveredCreator } from "../discovery/discovery.result";
import { BrandFitResult, BrandProfile } from "../discovery/scoring/brand-fit";

export interface OutreachMessage {
  creatorHandle: string;
  email: string;
  instagramDm: string;
}

export function generateOutreachMessages(
  creators: DiscoveredCreator[],
  brand: BrandProfile | undefined,
  brandFit: BrandFitResult[] | undefined,
  segments: Array<{ label: string; creators: DiscoveredCreator[] }>
): OutreachMessage[] {
  const segmentMap = new Map<string, string>();
  for (const segment of segments) {
    for (const creator of segment.creators) {
      segmentMap.set(keyForCreator(creator), segment.label);
    }
  }

  const brandFitMap = new Map<string, BrandFitResult>();
  for (const fit of brandFit || []) {
    brandFitMap.set(keyForCreator(fit.creator), fit);
  }

  return creators.map((creator) => {
    const segmentLabel = segmentMap.get(keyForCreator(creator)) || "creator";
    const recentTheme = pickTheme(creator);
    const brandMapping = brandFitMap.get(keyForCreator(creator));
    const offer = brand?.offering || brandMapping?.mapping || "a tailored collaboration";
    const audienceRelevance = buildAudienceRelevance(recentTheme, brand?.category || "your")
    const email = buildEmailMessage(creator, segmentLabel, recentTheme, offer, audienceRelevance);
    const instagramDm = buildDmMessage(creator, recentTheme, offer);

    return {
      creatorHandle: creator.handle,
      email,
      instagramDm
    };
  });
}

function buildEmailMessage(
  creator: DiscoveredCreator,
  segment: string,
  theme: string,
  offer: string,
  audienceRelevance: string
): string {
  const opener = selectVariant(
    creator.handle,
    [
      `Hi ${creator.handle}, I have been following your ${segment} content, especially the recent ${theme} focus.`,
      `Hello ${creator.handle}, your ${segment} work around ${theme} stands out in the way it helps your audience.`,
      `Hi ${creator.handle}, your recent ${theme} content is strong and clearly resonates with your community.`
    ]
  );

  const value = `We are exploring ${offer} and see a strong fit with your niche.`;
  const relevance = `${audienceRelevance} and your authentic engagement makes you ideal for this collaboration.`;
  const close = "If this sounds interesting, I would love to share details and explore next steps.";

  const combined = [opener, value, relevance, close].join(" ");
  return enforceWordCount(combined, 60, 90);
}

function buildDmMessage(creator: DiscoveredCreator, theme: string, offer: string): string {
  const message = selectVariant(
    creator.handle,
    [
      `Loved your ${theme} content. Would you be open to ${offer}? It feels like a great fit for your audience.`,
      `Hey ${creator.handle}, your ${theme} posts are solid. Interested in a ${offer} collab?`,
      `Quick note: your ${theme} focus is exactly what we need for ${offer}. Open to chat?`
    ]
  );

  return enforceWordCount(message, 15, 30);
}

function pickTheme(creator: DiscoveredCreator): string {
  if (creator.contentSignals && creator.contentSignals.length > 0) {
    return creator.contentSignals[0];
  }
  if (creator.matchedKeywords && creator.matchedKeywords.length > 0) {
    return creator.matchedKeywords[0];
  }
  return "recent content";
}

function buildAudienceRelevance(theme: string, category: string): string {
  if (category === "education") {
    return `Your audience looks highly engaged around ${theme}`;
  }
  if (category === "beauty") {
    return `Your audience clearly trusts your ${theme} recommendations`;
  }
  if (category === "finance") {
    return `Your audience is actively learning ${theme}`;
  }
  return `Your audience is already interested in ${theme}`;
}

function enforceWordCount(text: string, min: number, max: number): string {
  let words = text.split(/\s+/).filter(Boolean);
  if (words.length < min) {
    const filler = "Happy to tailor the collaboration to your style and goals.".split(/\s+/);
    words = words.concat(filler);
  }
  if (words.length > max) {
    words = words.slice(0, max);
  }
  return words.join(" ");
}

function selectVariant(seed: string, variants: string[]): string {
  const index = Math.abs(hash(seed)) % variants.length;
  return variants[index];
}

function hash(value: string): number {
  let hashValue = 0;
  for (let i = 0; i < value.length; i += 1) {
    hashValue = (hashValue << 5) - hashValue + value.charCodeAt(i);
    hashValue |= 0;
  }
  return hashValue;
}

function keyForCreator(creator: DiscoveredCreator): string {
  return `${creator.platform}:${creator.handle.toLowerCase()}`;
}
