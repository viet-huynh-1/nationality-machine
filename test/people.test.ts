/**
 * Checks every test person on every listed date.
 *
 * If all the rules an answer needs are coded, the answer must match exactly.
 * If any are not, the engine must say which kind of rule is missing. Either
 * way each check asserts something, so none can pass by being skipped.
 */
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { classify, ruleByNumber } from "../src/index.ts";
import { people } from "./people.ts";

const ready = (rules: readonly number[]) => rules.every((n) => ruleByNumber(n).coded);
const label = (rules: readonly number[]) => (ready(rules) ? "answers" : "declines, rules to come");

for (const person of people) {
  describe(`${person.name}: ${person.story}`, () => {
    for (const check of person.british) {
      test(`British status on ${check.on} (${label(check.rules)})`, () => {
        const { british } = classify(person.facts, check.on);
        if (!ready(check.rules)) return assertDeclines(british, check.rules);
        if (check.expect === "not-born") return assert.equal(british.kind, "not-born");

        assert.notEqual(british.kind, "not-born");
        if (british.kind === "not-born") return;
        assert.equal(british.certainty, check.certainty);
        if ("missing" in check.expect) {
          assert.ok(british.kind === "open");
          assert.deepEqual(british.missingFacts, check.expect.missing);
          return;
        }
        assert.ok(british.kind === "answered", `expected an answer, got ${JSON.stringify(british)}`);
        assert.deepEqual(british.statuses, check.expect);
        assert.deepEqual(british.reasons.map((r) => r.rule), check.rules);
      });
    }

    for (const check of person.china) {
      test(`China's view on ${check.on} (${label(check.rules)})`, () => {
        const { china } = classify(person.facts, check.on);
        if (!ready(check.rules)) return assertDeclines(china, check.rules);
        if (check.expect === "not-born" || check.expect === "not-covered") {
          return assert.equal(china.kind, check.expect);
        }
        assert.ok(china.kind === "answered");
        assert.equal(china.view, check.expect);
        assert.equal(china.certainty, check.certainty);
        assert.deepEqual(china.reasons.map((r) => r.rule), check.rules);
      });
    }
  });
}

function assertDeclines(
  answer: { kind: string; certainty?: string; uncodedRules?: readonly number[] },
  needed: readonly number[],
): void {
  assert.equal(answer.kind, "open");
  assert.equal(answer.certainty, "not-coded-yet");
  const named = answer.uncodedRules ?? [];
  assert.ok(
    named.some((n) => needed.includes(n)),
    `expected one of rules ${needed} to be named as not coded, got ${named}`,
  );
}
