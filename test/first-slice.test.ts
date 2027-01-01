/** Birth in Hong Kong either side of 1 January 1983: rules 1, 2, 11 and 15. */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { classify, RULES, type BritishAnswer, type Facts } from "../src/index.ts";
import { ada, ben, cat, dan, han } from "./people.ts";

const british = (facts: Facts, date: string) => classify(facts, date).british;
const withFather = (base: Facts, father: Facts["father"]): Facts => ({
  ...base,
  father: { ...base.father, ...father },
});

function open(answer: BritishAnswer) {
  assert.ok(answer.kind === "open", `expected an open answer, got ${answer.kind}`);
  return answer;
}

describe("the pair born a day apart", () => {
  test("their facts differ only in the birth date", () => {
    assert.deepEqual({ ...ada.facts, birth: ben.facts.birth }, ben.facts);
    assert.notEqual(ada.facts.birth.date, ben.facts.birth.date);
  });

  test("on 1 January 1983 one is a BDTC and the other has no British status", () => {
    const first = british(ada.facts, "1983-01-01");
    const second = british(ben.facts, "1983-01-01");
    assert.ok(first.kind === "answered" && second.kind === "answered");
    assert.deepEqual(first.statuses, ["british-dependent-territories-citizen"]);
    assert.deepEqual(second.statuses, []);
  });

  test("the four rules of this slice are coded, and each reason links to its section", () => {
    assert.deepEqual(RULES.filter((r) => r.coded).map((r) => r.number), [1, 2, 11, 15]);
    const answer = british(ada.facts, "1983-01-01");
    assert.ok(answer.kind === "answered");
    for (const reason of answer.reasons) assert.match(reason.url, /^https:\/\/www\.legislation\.gov\.uk\//);
  });
});

describe("rule 2: a father with a foreign envoy's immunity", () => {
  const envoy = withFather(han.facts, { diplomaticImmunityAtBirth: "yes" });

  test("no citizenship by birth", () => {
    const answer = british(envoy, "1983-01-01");
    assert.ok(answer.kind === "answered");
    assert.deepEqual(answer.statuses, []);
    assert.deepEqual(answer.reasons.map((r) => r.rule), [2]);
  });

  test("does not apply if the father is a citizen of the UK and Colonies", () => {
    const facts = withFather(envoy, { britishStatusesAtBirth: ["citizen-of-uk-and-colonies"] });
    const answer = british(facts, "1950-03-14");
    assert.ok(answer.kind === "answered");
    assert.deepEqual(answer.statuses, ["citizen-of-uk-and-colonies"]);
  });

  test("is marked contested if the parents were not married", () => {
    const answer = open(british({ ...envoy, parentsMarriedAtBirth: "no" }, "1950-03-14"));
    assert.equal(answer.certainty, "contested");
  });

  test("asks when the immunity is unknown", () => {
    const { father: _, ...facts } = han.facts;
    assert.deepEqual(open(british(facts, "1950-03-14")).missingFacts, ["father.diplomaticImmunityAtBirth"]);
  });
});

describe("rule 15: which parent counts", () => {
  const bdtc = ["british-dependent-territories-citizen"];

  test("a parent settled in another dependent territory counts", () => {
    const facts = { ...ben.facts, mother: { ...ben.facts.mother, settledInOtherDependentTerritoryAtBirth: "yes" } } as const;
    const answer = british(facts, "1983-01-01");
    assert.ok(answer.kind === "answered");
    assert.deepEqual(answer.statuses, bdtc);
  });

  test("a qualifying mother is enough even if the marriage is unknown", () => {
    const { parentsMarriedAtBirth: _, ...facts } = cat.facts;
    const answer = british(facts, "1983-01-01");
    assert.ok(answer.kind === "answered");
    assert.deepEqual(answer.statuses, bdtc);
  });

  test("a qualifying father is not enough until the marriage is known", () => {
    const { parentsMarriedAtBirth: _, ...facts } = dan.facts;
    assert.deepEqual(open(british(facts, "1983-01-01")).missingFacts, ["parentsMarriedAtBirth"]);
  });
});

describe("declining instead of guessing", () => {
  test("with only a birth date and place, it asks for facts on both sides of 1983", () => {
    for (const { birth } of [ada.facts, ben.facts]) {
      const answer = open(british({ birth }, "1983-01-01"));
      assert.equal(answer.certainty, "depends-on-missing-fact");
      assert.ok(answer.missingFacts.length > 0);
    }
  });

  test("a UK link keeps BDTC status but leaves British citizenship open", () => {
    const facts = { ...ada.facts, ukLinks: { ...ada.facts.ukLinks, fiveYearsSettledResidence: "yes" } } as const;
    const answer = open(british(facts, "1983-01-01"));
    assert.deepEqual(answer.established, ["british-dependent-territories-citizen"]);
    assert.deepEqual(answer.uncodedRules, [10]);
  });

  test("a British citizen parent is flagged as outside the 34 rules", () => {
    const facts = { ...ben.facts, mother: { ...ben.facts.mother, britishStatusesAtBirth: ["british-citizen"] } } as const;
    const answer = open(british(facts, "1983-01-01"));
    assert.equal(answer.certainty, "not-covered");
    assert.match(answer.outsideRuleList.join(), /s\.2/);
  });

  test("later events are ignored before their date and flagged from it", () => {
    const facts = { ...ada.facts, registeredUnder1990Act: "1992-05-01" };
    assert.equal(british(facts, "1992-04-30").kind, "answered");
    const after = open(british(facts, "1992-05-01"));
    assert.deepEqual(after.uncodedRules, [24]);
    assert.deepEqual(after.established, []);
  });

  test("dates outside the slider and malformed dates are refused", () => {
    for (const date of ["1948-12-31", "1997-07-02", "1983-02-30", "1 January 1983"]) {
      assert.throws(() => classify(ada.facts, date), RangeError);
    }
    assert.throws(() => classify({ ...ada.facts, bdtcEndedEarly: "1990-1-1" }, "1983-01-01"), RangeError);
  });
});
