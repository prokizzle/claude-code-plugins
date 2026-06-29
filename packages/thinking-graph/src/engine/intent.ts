/**
 * Lightweight, pure-regex query intent classification. Used to gate expensive
 * recall stages (e.g. the graph-walk expansion) so single-entity lookups stay
 * cheap and clean, while relationship/traversal queries get structural context.
 */

export interface QueryIntent {
  /** Asks about relationships, causation, or traversal across nodes. */
  multiHop: boolean;
  /** Asks about history / sequence / evolution over time. */
  narrative: boolean;
  /** First-person framing ("my", "our", "we"). */
  personal: boolean;
}

// Relationship / causation / traversal cues.
const MULTIHOP_RE =
  /\b(relate[ds]?|related to|relationship|depend(s|ed|ency|encies)?|because|cause[ds]?|causes|lead(s|ing)? to|result(s|ed)? in|connect(s|ed|ion|ions)?|chain|affect(s|ed)?|impact(s|ed)?|influence[ds]?|between|downstream|upstream|trace|tied to|linked)\b/i;

// History / sequence / evolution cues.
const NARRATIVE_RE =
  /\b(history|timeline|evolution|evolved?|over time|how did|journey|progress(ion)?|sequence|chronolog\w*|previously|originally)\b/i;

// First-person cues (token-boundary to avoid matching inside words).
const PERSONAL_RE = /\b(i|i'm|i've|me|my|mine|we|we're|we've|us|our|ours)\b/i;

export function classifyIntent(query: string): QueryIntent {
  const q = query ?? '';
  return {
    multiHop: MULTIHOP_RE.test(q),
    narrative: NARRATIVE_RE.test(q),
    personal: PERSONAL_RE.test(q),
  };
}
