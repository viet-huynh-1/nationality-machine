import {
  ACT_1990_EARLIEST, BNA_1948_START, BNA_1981_START, HANDOVER, HK_ORDER_START,
} from "./dates.ts";
import { Findings } from "./findings.ts";
import type { BritishAnswer, BritishStatus, Facts, Grant, IsoDate, ParentFacts, YesNo } from "./types.ts";

const CUKC = "citizen-of-uk-and-colonies";
const BDTC = "british-dependent-territories-citizen";

type Verdict = YesNo | "unknown";

/** British status on one date. Dates are already validated by the caller. */
export function britishOn(facts: Facts, date: IsoDate): BritishAnswer {
  const { birth } = facts;
  if (date < birth.date) return { kind: "not-born" };

  const found = new Findings();
  if (birth.place !== "hong-kong") return notHongKongBorn(facts, date, found);
  if (birth.date < BNA_1948_START) {
    found.uncoded(5);
    checkGrants(facts, date, found);
    return found.british([]);
  }
  if (birth.date === HANDOVER) {
    found.uncoded(23);
    return found.british([]);
  }
  return birth.date < BNA_1981_START
    ? bornUnder1948Act(facts, date, found)
    : bornUnder1981Act(facts, date, found);
}

function notHongKongBorn(facts: Facts, date: IsoDate, found: Findings): BritishAnswer {
  const { birth } = facts;
  if (birth.place === "united-kingdom" || birth.place === "other-dependent-territory") {
    found.outsideRuleList("Birth in the United Kingdom or in another British territory");
  } else if (birth.date < BNA_1948_START) {
    found.uncoded(6, 7);
  } else if (birth.date < BNA_1981_START) {
    found.uncoded(3, 4);
  } else {
    found.uncoded(17);
  }
  checkGrants(facts, date, found);
  return found.british([]);
}

// ----------------------------------------------- born 1949 to 1982: rules 1, 2, 11

function bornUnder1948Act(facts: Facts, date: IsoDate, found: Findings): BritishAnswer {
  const excluded = birthExceptionApplies(facts, found);
  if (excluded === "unknown") return found.british([]);
  if (excluded === "yes") {
    found.cite(2, "Not a citizen by birth, because the father had a foreign envoy's immunity.");
    checkGrants(facts, date, found);
    check1990Act(facts, date, found);
    checkHandover(date, found);
    return found.british([]);
  }

  found.cite(1, "Citizen of the United Kingdom and Colonies by birth in Hong Kong.");
  found.cite(2, "Neither exception to citizenship by birth applied.");
  if (date < BNA_1981_START) return found.british([CUKC]);

  found.cite(
    11,
    "On 1 January 1983, became a British Dependent Territories citizen, because the earlier citizenship came from birth in a dependent territory.",
  );
  checkUkLinks(facts, found);
  return bdtcOn(facts, date, found);
}

/**
 * Rule 2. Exception (b), an enemy alien father and a birth in a place under
 * enemy occupation, cannot arise here: Hong Kong was not occupied from 1949.
 */
function birthExceptionApplies(facts: Facts, found: Findings): Verdict {
  const father = facts.father;
  if (father?.diplomaticImmunityAtBirth === "no") return "no";
  if (father?.diplomaticImmunityAtBirth === undefined) {
    found.missing("father.diplomaticImmunityAtBirth");
    return "unknown";
  }
  if (father.britishStatusesAtBirth === undefined) {
    found.missing("father.britishStatusesAtBirth");
    return "unknown";
  }
  if (father.britishStatusesAtBirth.includes(CUKC)) return "no";
  if (facts.parentsMarriedAtBirth === "yes") return "yes";
  // Whether an unmarried father counts for this exception needs a reviewer.
  if (facts.parentsMarriedAtBirth === undefined) found.missing("parentsMarriedAtBirth");
  else found.contested();
  return "unknown";
}

// ---------------------------------------------------- born from 1983: rule 15

function bornUnder1981Act(facts: Facts, date: IsoDate, found: Findings): BritishAnswer {
  checkBritishCitizenParent(facts, found);

  const verdict = parentQualifies(facts, found);
  if (verdict === "unknown") return found.british([]);
  if (verdict === "yes") {
    found.cite(
      15,
      "British Dependent Territories citizen by birth in Hong Kong, because a parent was such a citizen or was settled in a dependent territory.",
    );
    return bdtcOn(facts, date, found);
  }

  found.cite(
    15,
    "No citizenship by birth in Hong Kong, because neither parent who counts was a British Dependent Territories citizen or settled in a dependent territory.",
  );
  checkBornStateless(facts, found);
  checkGrants(facts, date, found);
  check1990Act(facts, date, found);
  checkHandover(date, found);
  return found.british([]);
}

/** Rule 15. A mother always counts; a father only if married (s.50(9)). */
function parentQualifies(facts: Facts, found: Findings): Verdict {
  const mother = bdtcOrSettled(facts.mother, "mother");
  const father = bdtcOrSettled(facts.father, "father");
  const married: Verdict = facts.parentsMarriedAtBirth ?? "unknown";

  if (mother.verdict === "yes") return "yes";
  if (father.verdict === "yes" && married === "yes") return "yes";

  const fatherRuledOut = father.verdict === "no" || married === "no";
  if (mother.verdict === "no" && fatherRuledOut) return "no";

  found.missing(...mother.missing);
  if (!fatherRuledOut) {
    found.missing(...father.missing);
    if (married === "unknown") found.missing("parentsMarriedAtBirth");
  }
  return "unknown";
}

function bdtcOrSettled(
  parent: ParentFacts | undefined,
  who: "mother" | "father",
): { verdict: Verdict; missing: string[] } {
  if (
    parent?.britishStatusesAtBirth?.includes(BDTC) ||
    parent?.settledInHongKongAtBirth === "yes" ||
    parent?.settledInOtherDependentTerritoryAtBirth === "yes"
  ) {
    return { verdict: "yes", missing: [] };
  }
  const needed = [
    "britishStatusesAtBirth",
    "settledInHongKongAtBirth",
    "settledInOtherDependentTerritoryAtBirth",
  ] as const;
  const missing = needed.filter((fact) => parent?.[fact] === undefined).map((fact) => `${who}.${fact}`);
  return { verdict: missing.length > 0 ? "unknown" : "no", missing };
}

/**
 * A child born abroad to a British citizen could be a British citizen by
 * descent under section 2 of the 1981 Act, which is not one of the 34 rules.
 */
function checkBritishCitizenParent(facts: Facts, found: Findings): void {
  for (const who of ["mother", "father"] as const) {
    if (who === "father" && facts.parentsMarriedAtBirth === "no") continue;
    const statuses = facts[who]?.britishStatusesAtBirth;
    if (statuses === undefined) {
      found.missing(`${who}.britishStatusesAtBirth`);
    } else if (statuses.includes("british-citizen")) {
      found.outsideRuleList("1981 Act s.2: British citizenship by descent from a parent");
    }
  }
}

/** Rule 30 matters only if a parent held one of three statuses. */
function checkBornStateless(facts: Facts, found: Findings): void {
  if (facts.otherwiseStateless?.atBirth === "no") return;
  const passesOn: readonly BritishStatus[] = ["british-citizen", "british-overseas-citizen", "british-subject"];
  const counting = facts.parentsMarriedAtBirth === "no" ? [facts.mother] : [facts.mother, facts.father];
  if (counting.some((parent) => parent?.britishStatusesAtBirth?.some((s) => passesOn.includes(s)))) {
    found.uncoded(30);
  }
}

// ------------------------------- what could have happened after a status began

/** Holds BDTC status. Flags each later event the engine cannot handle yet. */
function bdtcOn(facts: Facts, date: IsoDate, found: Findings): BritishAnswer {
  if (facts.bdtcEndedEarly === undefined) found.missing("bdtcEndedEarly");
  const endedEarly = happenedBy(facts.bdtcEndedEarly, date);
  if (endedEarly) found.uncoded(34);

  check1990Act(facts, date, found);
  const replaced = happenedBy(facts.registeredUnder1990Act, date);

  if (date >= HK_ORDER_START) checkBno(facts, date, found);
  checkHandover(date, found);

  const unsettled = endedEarly || replaced || date >= HANDOVER;
  return found.british(unsettled ? [] : [BDTC]);
}

function checkBno({ bno }: Facts, date: IsoDate, found: Findings): void {
  if (bno === undefined) {
    found.missing("bno");
  } else if (happenedBy(bno.appliedOn, date)) {
    if (bno.registeredOn === undefined) found.missing("bno.registeredOn");
    else if (happenedBy(bno.registeredOn, date)) found.uncoded(18, 20);
  }
}

/** Rule 10: any UK link could also have made the person a British citizen. */
function checkUkLinks({ ukLinks }: Facts, found: Findings): void {
  const links = ["own", "parentOrGrandparent", "fiveYearsSettledResidence", "marriage"] as const;
  if (links.some((link) => ukLinks?.[link] === "yes")) {
    found.uncoded(10);
    return;
  }
  found.missing(...links.filter((link) => ukLinks?.[link] === undefined).map((link) => `ukLinks.${link}`));
}

function check1990Act({ registeredUnder1990Act }: Facts, date: IsoDate, found: Findings): void {
  if (date < ACT_1990_EARLIEST) return;
  if (registeredUnder1990Act === undefined) found.missing("registeredUnder1990Act");
  else if (happenedBy(registeredUnder1990Act, date)) found.uncoded(24);
}

const GRANT_RULES: Record<Grant["route"], readonly number[]> = {
  "1948-act-s6-registration": [9],
  "1948-act-s7-registration": [9],
  "1948-act-s10-naturalisation": [8],
  "1981-act-s15-registration": [16, 33],
  "1981-act-s17-registration": [32, 33],
  "1981-act-s18-naturalisation": [32, 33],
  "1981-act-schedule-2-registration": [31, 33],
};

/** Someone with no status by birth may have been granted one later. */
function checkGrants({ grants }: Facts, date: IsoDate, found: Findings): void {
  if (grants === undefined) {
    found.missing("grants");
    return;
  }
  for (const grant of grants) {
    if (grant.date <= date) found.uncoded(...GRANT_RULES[grant.route]);
  }
}

function checkHandover(date: IsoDate, found: Findings): void {
  if (date >= HANDOVER) found.uncoded(21, 22);
}

function happenedBy(when: IsoDate | undefined, date: IsoDate): boolean {
  return when !== undefined && when !== "never" && when <= date;
}
