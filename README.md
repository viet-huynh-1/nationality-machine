# The Nationality Machine

A rules engine that shows how British and Chinese law classed a person tied to Hong Kong, on any date from 1 January 1949 to 1 July 1997.

**This is history, not legal advice.** It does not say what anyone is entitled to, and no lawyer has reviewed it yet. Every person in the tests is invented.

## What works now

Birth in Hong Kong on either side of 1 January 1983. Two people with identical facts, born a day apart:

| Born | British status on 1 January 1983 | Why |
| --- | --- | --- |
| 31 December 1982 | British Dependent Territories citizen | 1948 Act s.4, then 1981 Act s.23(1)(a) |
| 1 January 1983 | None | 1981 Act s.15(1): neither parent was a citizen of the territory or settled there |

Four of the 34 planned rules are coded: 1, 2, 11 and 15. Where an answer needs any other rule, the engine says which one is missing. It does not guess.

## How an answer looks

`classify(facts, date)` returns the British position and China's view side by side. Each carries its certainty, and each British reason links to its section of the law.

- **Missing facts are named.** A fact left out means "unknown", never "no".
- **Statelessness is asked, never calculated.** It turns on other countries' laws.
- **Unclear law is marked contested.**
- **China's view before 10 September 1980 is "not covered yet".** From that date, its rules are still to be coded.

Nothing is stored or sent anywhere. The engine has no runtime dependencies.

## Run it

Needs Node 22.18 or later.

```sh
npm install
npm test
npm run typecheck
```

## Where things are

| File | What it holds |
| --- | --- |
| `test/people.ts` | Sixteen invented people and their expected answers, written before the engine |
| `test/people.test.ts` | Checks each person on each date, including that the engine declines when a rule is missing |
| `test/first-slice.test.ts` | The one-day pair, and the edges of the four coded rules |
| `src/types.ts` | The questions that go in and the answer that comes out |
| `src/rules.ts` | All 34 rules, with sections, links and whether each is coded |
| `src/british.ts`, `src/china.ts` | The rules themselves |

## Known limits

- The expected answers are Claude's readings of the law and need expert review.
- A child born in Hong Kong from 1983 to a British citizen parent may fall under section 2 of the 1981 Act. That section is not among the 34 rules, so the engine marks the case "not covered".
- Giving up citizenship before 1983, adoption, abandoned infants and parents who married after the birth are not handled, and the engine does not ask about them.
- Whether an unmarried father's diplomatic immunity blocks citizenship by birth is marked contested until a reviewer answers it.
