import { ruleByNumber } from "./rules.ts";
import type { BritishAnswer, BritishStatus, OpenPoints, Reason } from "./types.ts";

/** Collects the reasoning, and everything that stops an answer being final. */
export class Findings {
  readonly reasons: Reason[] = [];
  readonly #missing = new Set<string>();
  readonly #uncoded = new Set<number>();
  readonly #outside = new Set<string>();
  #contested = false;

  cite(rule: number, effect: string): void {
    const { provision, url } = ruleByNumber(rule);
    this.reasons.push({ rule, provision, url, effect });
  }

  missing(...facts: readonly string[]): void {
    for (const fact of facts) this.#missing.add(fact);
  }

  uncoded(...rules: readonly number[]): void {
    for (const rule of rules) this.#uncoded.add(rule);
  }

  outsideRuleList(law: string): void {
    this.#outside.add(law);
  }

  contested(): void {
    this.#contested = true;
  }

  get isOpen(): boolean {
    return this.#contested || this.#missing.size + this.#uncoded.size + this.#outside.size > 0;
  }

  openPoints(): OpenPoints {
    return {
      missingFacts: [...this.#missing],
      uncodedRules: [...this.#uncoded].sort((a, b) => a - b),
      outsideRuleList: [...this.#outside],
    };
  }

  /** The final answer if nothing is open; otherwise what is still needed. */
  british(statuses: readonly BritishStatus[]): BritishAnswer {
    const reasons = this.reasons;
    if (!this.isOpen) return { kind: "answered", statuses, certainty: "follows-from-facts", reasons };
    const certainty =
      this.#outside.size > 0 ? "not-covered"
      : this.#uncoded.size > 0 ? "not-coded-yet"
      : this.#contested ? "contested"
      : "depends-on-missing-fact";
    return { kind: "open", established: statuses, certainty, reasons, ...this.openPoints() };
  }
}
