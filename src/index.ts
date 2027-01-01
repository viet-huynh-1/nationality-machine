import { britishOn } from "./british.ts";
import { chinaOn } from "./china.ts";
import { assertIsoDate, SLIDER_END, SLIDER_START } from "./dates.ts";
import type { Answer, Facts, IsoDate } from "./types.ts";

export { RULES, ruleByNumber, type Rule } from "./rules.ts";
export { SLIDER_END, SLIDER_START } from "./dates.ts";
export type * from "./types.ts";

/**
 * How British law and Chinese law classed one person on one date.
 * Runs on its own, with no network and no storage. History, not legal advice.
 */
export function classify(facts: Facts, date: IsoDate): Answer {
  assertIsoDate(date, "The date asked about");
  if (date < SLIDER_START || date > SLIDER_END) {
    throw new RangeError(`The date asked about must be from ${SLIDER_START} to ${SLIDER_END}: ${date}`);
  }
  assertFactDates(facts);
  return { date, british: britishOn(facts, date), china: chinaOn(facts, date) };
}

/** Dates are compared as text, so a malformed one must never get through. */
function assertFactDates(facts: Facts): void {
  assertIsoDate(facts.birth.date, "birth.date");
  const dated: Record<string, string | undefined> = {
    "bno.appliedOn": facts.bno?.appliedOn,
    "bno.registeredOn": facts.bno?.registeredOn,
    registeredUnder1990Act: facts.registeredUnder1990Act,
    registeredUnder1997Act: facts.registeredUnder1997Act,
    bdtcEndedEarly: facts.bdtcEndedEarly,
  };
  facts.grants?.forEach((grant, i) => {
    dated[`grants[${i}].date`] = grant.date;
    dated[`grants[${i}].appliedOn`] = grant.appliedOn;
  });
  facts.marriages?.forEach((marriage, i) => {
    dated[`marriages[${i}].date`] = marriage.date;
  });
  for (const [label, value] of Object.entries(dated)) {
    if (value !== undefined && value !== "never") assertIsoDate(value, label);
  }
}
