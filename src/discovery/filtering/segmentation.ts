import { DiscoveredCreator } from "../discovery.result";

export interface CreatorSegment {
  label: string;
  creators: DiscoveredCreator[];
}

const SEGMENT_RULES: Array<{ label: string; match: RegExp }> = [
  { label: "Skincare educators", match: /skincare|dermatologist|routine|spf|serum/ },
  { label: "Makeup tutorial creators", match: /makeup|tutorial|look|foundation|lipstick/ },
  { label: "Product review creators", match: /review|product|haul|unboxing|swatch/ },
  { label: "Olympiad preparation", match: /olympiad|mock|rank|prep/ },
  { label: "Reasoning & aptitude", match: /reasoning|aptitude|logic|puzzle/ },
  { label: "Student competition awareness", match: /competition|scholarship|exam|quiz/ }
];

export function segmentCreators(creators: DiscoveredCreator[]): CreatorSegment[] {
  const segments: CreatorSegment[] = [];
  const unassigned: DiscoveredCreator[] = [];

  for (const creator of creators) {
    const signalText = [
      ...(creator.contentSignals || []),
      ...(creator.matchedKeywords || [])
    ].join(" ").toLowerCase();

    let matched = false;
    for (const rule of SEGMENT_RULES) {
      if (rule.match.test(signalText)) {
        matched = true;
        const existing = segments.find((segment) => segment.label === rule.label);
        if (existing) {
          existing.creators.push(creator);
        } else {
          segments.push({ label: rule.label, creators: [creator] });
        }
      }
    }

    if (!matched) {
      unassigned.push(creator);
    }
  }

  if (unassigned.length > 0) {
    segments.push({ label: "General creators", creators: unassigned });
  }

  ensureMinimumSegments(segments, creators);
  return segments;
}

function ensureMinimumSegments(segments: CreatorSegment[], creators: DiscoveredCreator[]): void {
  if (segments.length >= 3) {
    return;
  }

  const fallbackLabels = ["Segment A", "Segment B", "Segment C"];
  let remaining = creators.filter((creator) => !segments.some((segment) => segment.creators.includes(creator)));

  for (const label of fallbackLabels) {
    if (segments.some((segment) => segment.label === label)) {
      continue;
    }

    if (remaining.length === 0) {
      break;
    }

    const chunk = remaining.splice(0, Math.ceil(remaining.length / (3 - segments.length)));
    segments.push({ label, creators: chunk });
  }
}
