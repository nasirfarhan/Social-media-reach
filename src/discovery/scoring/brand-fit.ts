import { DiscoveredCreator } from "../discovery.result";

export interface BrandProfile {
  category: "education" | "beauty" | "finance" | "lifestyle" | "d2c" | "saas" | "other";
  offering: string;
  keywords: string[];
}

export interface BrandFitResult {
  creator: DiscoveredCreator;
  score: number;
  mapping: string;
  reasons: string[];
}

const CATEGORY_MAPPINGS: Record<BrandProfile["category"], Array<{ label: string; match: RegExp; mapping: string }>> = {
  education: [
    { label: "Olympiad preparation", match: /olympiad|mock|rank|prep/, mapping: "assessment ecosystem partnerships" },
    { label: "Reasoning & aptitude", match: /reasoning|aptitude|logic|puzzle/, mapping: "mentorship and practice modules" },
    { label: "Student competition awareness", match: /competition|scholarship|exam|quiz/, mapping: "contest promotion partnerships" }
  ],
  beauty: [
    { label: "Skincare educators", match: /skincare|dermatologist|routine|spf|serum/, mapping: "product trials" },
    { label: "Makeup tutorial creators", match: /makeup|tutorial|look|foundation|lipstick/, mapping: "creator-led tutorials" },
    { label: "Product review creators", match: /review|product|haul|unboxing|swatch/, mapping: "review and affiliate bundles" }
  ],
  finance: [
    { label: "Budgeting educators", match: /budget|saving|expense|tracking/, mapping: "affiliate partnerships" },
    { label: "Investing basics", match: /sip|invest|stocks|mutual/, mapping: "education + referral incentives" },
    { label: "Credit literacy", match: /credit|score|card|loan/, mapping: "financial product referrals" }
  ],
  lifestyle: [
    { label: "Daily lifestyle", match: /routine|vlog|daily|habits/, mapping: "brand storytelling" },
    { label: "Travel lifestyle", match: /travel|trip|explore|vacation/, mapping: "experience partnerships" },
    { label: "Wellness", match: /wellness|fitness|yoga|health/, mapping: "ambassador programs" }
  ],
  d2c: [
    { label: "Product discovery", match: /review|product|haul|unboxing/, mapping: "UGC partnerships" },
    { label: "Community builders", match: /community|story|engage|launch/, mapping: "launch collaborations" },
    { label: "Value seekers", match: /affordable|budget|deal|discount/, mapping: "affiliate or coupon campaigns" }
  ],
  saas: [
    { label: "Productivity creators", match: /productivity|workflow|tools|automation/, mapping: "trial-to-paid partnerships" },
    { label: "Career educators", match: /career|resume|interview|skills/, mapping: "course collaborations" },
    { label: "Founder content", match: /startup|saas|founder|b2b/, mapping: "thought leadership co-marketing" }
  ],
  other: [
    { label: "General creators", match: /.*/, mapping: "custom collaborations" }
  ]
};

export function scoreBrandFit(
  creators: DiscoveredCreator[],
  brand: BrandProfile
): BrandFitResult[] {
  const normalizedKeywords = brand.keywords.map((keyword) => keyword.toLowerCase());
  const mappings = CATEGORY_MAPPINGS[brand.category] || CATEGORY_MAPPINGS.other;

  return creators.map((creator) => {
    const contentText = [
      ...(creator.contentSignals || []),
      ...(creator.matchedKeywords || []),
      creator.bio || ""
    ].join(" ").toLowerCase();

    const keywordHits = normalizedKeywords.filter((keyword) => contentText.includes(keyword));
    const keywordScore = Math.min(50, Math.round((keywordHits.length / Math.max(normalizedKeywords.length, 1)) * 50));

    const mappingMatch = mappings.find((rule) => rule.match.test(contentText)) || mappings[0];
    const mappingScore = mappingMatch.label === "General creators" ? 10 : 30;

    const followerScore = typeof creator.followerCount === "number"
      ? normalizeFollowerScore(creator.followerCount)
      : 10;

    const score = Math.min(100, keywordScore + mappingScore + followerScore);

    const reasons = [
      mappingMatch.label,
      keywordHits.length > 0 ? `matched ${keywordHits.length} keywords` : "no keyword match",
      typeof creator.followerCount === "number" ? `followers ${creator.followerCount}` : "followers unknown"
    ];

    return {
      creator,
      score,
      mapping: mappingMatch.mapping,
      reasons
    };
  });
}

function normalizeFollowerScore(followerCount: number): number {
  if (followerCount < 5000) {
    return 0;
  }
  if (followerCount <= 25000) {
    return 10;
  }
  if (followerCount <= 50000) {
    return 15;
  }
  if (followerCount <= 75000) {
    return 18;
  }
  if (followerCount <= 100000) {
    return 20;
  }
  return 5;
}
