import { HANDOVER, PRC_LAW_START } from "./dates.ts";
import type { ChinaAnswer, Facts, IsoDate } from "./types.ts";

/**
 * China's view on one date. Before 10 September 1980 the project answers
 * "not covered yet" for everyone. After that, rules 27 and 28 are still to come.
 */
export function chinaOn(facts: Facts, date: IsoDate): ChinaAnswer {
  if (date < facts.birth.date) return { kind: "not-born" };
  if (date < PRC_LAW_START) return { kind: "not-covered", certainty: "not-covered" };
  return {
    kind: "open",
    certainty: "not-coded-yet",
    reasons: [],
    missingFacts: [],
    uncodedRules: date >= HANDOVER ? [27, 28] : [28],
    outsideRuleList: [],
  };
}
