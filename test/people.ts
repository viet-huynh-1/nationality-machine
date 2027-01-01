/**
 * Sixteen invented people and the answers expected for them.
 *
 * These were written before the engine. Each expected answer is Claude's
 * reading of the checked rule list. No lawyer has reviewed them yet.
 *
 * `rules` lists every rule the answer needs. Until all of them are coded, the
 * test checks that the engine declines to answer.
 */
import type { BritishStatus, Certainty, Facts, FatherFacts, IsoDate, ParentFacts } from "../src/types.ts";

export interface ExpectedBritish {
  on: IsoDate;
  rules: readonly number[];
  /** "not-born", the statuses held, or the facts still missing. */
  expect: "not-born" | readonly BritishStatus[] | { missing: readonly string[] };
  certainty?: Certainty;
}

export interface ExpectedChina {
  on: IsoDate;
  rules: readonly number[];
  expect: "not-born" | "not-covered" | "chinese-national" | "not-a-chinese-national";
  certainty?: Certainty;
}

export interface TestPerson {
  name: string;
  story: string;
  facts: Facts;
  british: readonly ExpectedBritish[];
  china: readonly ExpectedChina[];
}

const CUKC = "citizen-of-uk-and-colonies";
const BDTC = "british-dependent-territories-citizen";
const BNO = "british-national-overseas";
const BOC = "british-overseas-citizen";

const noUkLinks = { own: "no", parentOrGrandparent: "no", fiveYearsSettledResidence: "no", marriage: "no" } as const;

/** Nothing was ever applied for, and nothing ended early. */
const nothingLater = {
  ukLinks: noUkLinks,
  linkToOtherDependentTerritory: "no",
  grants: [],
  bno: { appliedOn: "never" },
  registeredUnder1990Act: "never",
  registeredUnder1997Act: "never",
  bdtcEndedEarly: "never",
} as const satisfies Partial<Facts>;

const neverStateless = { atBirth: "no", justBefore4February1997: "no", on1July1997: "no" } as const;
const alwaysOtherwiseStateless = { atBirth: "yes", justBefore4February1997: "yes", on1July1997: "yes" } as const;

/** From Guangdong, no British status, not settled in any dependent territory. */
const guangdongParent = {
  birthplace: "mainland-china",
  britishStatusesAtBirth: [],
  settledInHongKongAtBirth: "no",
  settledInOtherDependentTerritoryAtBirth: "no",
  chineseNationalAtBirth: "yes",
  settledAbroadFromChinaAtBirth: "no",
} as const satisfies ParentFacts;
const guangdongFather = { ...guangdongParent, diplomaticImmunityAtBirth: "no" } as const satisfies FatherFacts;

/** From elsewhere in Asia, no British status, not settled, not Chinese. */
const southAsianParent = { ...guangdongParent, birthplace: "elsewhere", chineseNationalAtBirth: "no" } as const;
const southAsianFather = { ...southAsianParent, diplomaticImmunityAtBirth: "no" } as const;

const chineseFamily = {
  father: guangdongFather,
  mother: guangdongParent,
  parentsMarriedAtBirth: "yes",
  ofChineseDescent: "yes",
  hongKongResident: "yes",
  otherwiseStateless: neverStateless,
  ...nothingLater,
} as const satisfies Partial<Facts>;

const southAsianFamily = {
  ...chineseFamily,
  father: southAsianFather,
  mother: southAsianParent,
  ofChineseDescent: "no",
  otherwiseStateless: alwaysOtherwiseStateless,
} as const satisfies Partial<Facts>;

const hongKong = (date: IsoDate) => ({ date, place: "hong-kong" }) as const;

export const ada: TestPerson = {
  name: "Ada",
  story: "Born in Hong Kong on 31 December 1982. Parents from Guangdong, not settled.",
  facts: { ...chineseFamily, birth: hongKong("1982-12-31") },
  british: [
    { on: "1982-12-30", rules: [], expect: "not-born" },
    { on: "1982-12-31", rules: [1, 2], expect: [CUKC], certainty: "follows-from-facts" },
    { on: "1983-01-01", rules: [1, 2, 11], expect: [BDTC], certainty: "follows-from-facts" },
    { on: "1997-06-30", rules: [1, 2, 11], expect: [BDTC], certainty: "follows-from-facts" },
    { on: "1997-07-01", rules: [1, 2, 11, 18, 21, 22, 29], expect: [], certainty: "depends-on-foreign-law" },
  ],
  china: [
    { on: "1982-12-31", rules: [28], expect: "chinese-national", certainty: "follows-from-facts" },
    { on: "1997-07-01", rules: [27, 28], expect: "chinese-national", certainty: "follows-from-facts" },
  ],
};

export const ben: TestPerson = {
  name: "Ben",
  story: "The same facts as Ada, but born one day later, on 1 January 1983.",
  facts: { ...ada.facts, birth: hongKong("1983-01-01") },
  british: [
    { on: "1982-12-31", rules: [], expect: "not-born" },
    { on: "1983-01-01", rules: [15], expect: [], certainty: "follows-from-facts" },
    { on: "1997-06-30", rules: [15], expect: [], certainty: "follows-from-facts" },
    { on: "1997-07-01", rules: [15, 21], expect: [], certainty: "follows-from-facts" },
  ],
  china: [
    { on: "1983-01-01", rules: [28], expect: "chinese-national", certainty: "follows-from-facts" },
    { on: "1997-07-01", rules: [27, 28], expect: "chinese-national", certainty: "follows-from-facts" },
  ],
};

export const cat: TestPerson = {
  name: "Cat",
  story: "The same facts as Ben, but the mother is a British Dependent Territories citizen.",
  facts: { ...ben.facts, mother: { ...guangdongParent, britishStatusesAtBirth: [BDTC] } },
  british: [
    { on: "1983-01-01", rules: [15], expect: [BDTC], certainty: "follows-from-facts" },
    { on: "1997-06-30", rules: [15], expect: [BDTC], certainty: "follows-from-facts" },
    { on: "1997-07-01", rules: [15, 18, 19, 21, 22, 29], expect: [], certainty: "depends-on-foreign-law" },
  ],
  china: [{ on: "1983-01-01", rules: [28], expect: "chinese-national", certainty: "follows-from-facts" }],
};

export const dan: TestPerson = {
  name: "Dan",
  story: "The same facts as Ben, but the father is settled in Hong Kong. The parents are married.",
  facts: { ...ben.facts, father: { ...guangdongFather, settledInHongKongAtBirth: "yes" } },
  british: [
    { on: "1983-01-01", rules: [15], expect: [BDTC], certainty: "follows-from-facts" },
    { on: "1997-07-01", rules: [15, 18, 19, 21, 22, 29], expect: [], certainty: "depends-on-foreign-law" },
  ],
  china: [{ on: "1983-01-01", rules: [28], expect: "chinese-national", certainty: "follows-from-facts" }],
};

export const eve: TestPerson = {
  name: "Eve",
  story: "The same facts as Dan, but the parents are not married, so the father does not count.",
  facts: { ...dan.facts, parentsMarriedAtBirth: "no" },
  british: [
    { on: "1983-01-01", rules: [15], expect: [], certainty: "follows-from-facts" },
    { on: "1997-06-30", rules: [15], expect: [], certainty: "follows-from-facts" },
  ],
  china: [{ on: "1983-01-01", rules: [28], expect: "chinese-national", certainty: "follows-from-facts" }],
};

export const fay: TestPerson = {
  name: "Fay",
  story: "Born in Hong Kong in 1984. Nobody knows whether the mother was settled.",
  facts: {
    ...ben.facts,
    birth: hongKong("1984-05-10"),
    mother: {
      birthplace: "mainland-china",
      britishStatusesAtBirth: [],
      settledInOtherDependentTerritoryAtBirth: "no",
      chineseNationalAtBirth: "yes",
      settledAbroadFromChinaAtBirth: "no",
    },
  },
  british: [
    {
      on: "1984-05-10",
      rules: [15],
      expect: { missing: ["mother.settledInHongKongAtBirth"] },
      certainty: "depends-on-missing-fact",
    },
  ],
  china: [{ on: "1984-05-10", rules: [28], expect: "chinese-national", certainty: "follows-from-facts" }],
};

export const gil: TestPerson = {
  name: "Gil",
  story: "Born in Hong Kong in 1984 and otherwise stateless. The mother is a British Overseas citizen.",
  facts: {
    ...southAsianFamily,
    birth: hongKong("1984-05-10"),
    mother: { ...southAsianParent, britishStatusesAtBirth: [BOC] },
  },
  british: [
    { on: "1984-05-10", rules: [15, 29, 30], expect: [BOC], certainty: "depends-on-foreign-law" },
    { on: "1997-07-01", rules: [15, 21, 29, 30], expect: [BOC], certainty: "depends-on-foreign-law" },
  ],
  china: [{ on: "1984-05-10", rules: [28], expect: "not-a-chinese-national", certainty: "follows-from-facts" }],
};

export const han: TestPerson = {
  name: "Han",
  story: "Born in Kowloon in 1950. Parents from Guangdong. Never applied for BN(O) status.",
  facts: { ...chineseFamily, birth: hongKong("1950-03-14") },
  british: [
    { on: "1949-06-01", rules: [], expect: "not-born" },
    { on: "1950-03-14", rules: [1, 2], expect: [CUKC], certainty: "follows-from-facts" },
    { on: "1983-01-01", rules: [1, 2, 11], expect: [BDTC], certainty: "follows-from-facts" },
    { on: "1997-07-01", rules: [1, 2, 11, 18, 21, 22, 29], expect: [], certainty: "depends-on-foreign-law" },
  ],
  china: [
    { on: "1950-03-14", rules: [], expect: "not-covered", certainty: "not-covered" },
    { on: "1980-09-09", rules: [], expect: "not-covered", certainty: "not-covered" },
    { on: "1980-09-10", rules: [28], expect: "chinese-national", certainty: "contested" },
    { on: "1997-07-01", rules: [27, 28], expect: "chinese-national", certainty: "follows-from-facts" },
  ],
};

export const ivy: TestPerson = {
  name: "Ivy",
  story: "The same facts as Han, but registered as a British National (Overseas) in time.",
  facts: { ...han.facts, bno: { appliedOn: "1994-04-05", registeredOn: "1994-06-01" } },
  british: [
    { on: "1994-05-31", rules: [1, 2, 11], expect: [BDTC], certainty: "follows-from-facts" },
    { on: "1994-06-01", rules: [1, 2, 11, 18, 20], expect: [BDTC, BNO], certainty: "follows-from-facts" },
    { on: "1997-07-01", rules: [1, 2, 11, 18, 20, 21], expect: [BNO], certainty: "follows-from-facts" },
  ],
  china: [{ on: "1997-07-01", rules: [27, 28], expect: "chinese-national", certainty: "follows-from-facts" }],
};

export const jay: TestPerson = {
  name: "Jay",
  story: "Born in Hong Kong in 1962 to a Nepali father and an Indian mother. No other nationality.",
  facts: { ...southAsianFamily, birth: hongKong("1962-08-20") },
  british: [
    { on: "1962-08-20", rules: [1, 2], expect: [CUKC], certainty: "follows-from-facts" },
    { on: "1983-01-01", rules: [1, 2, 11], expect: [BDTC], certainty: "follows-from-facts" },
    { on: "1997-07-01", rules: [1, 2, 11, 18, 21, 22, 29], expect: [BOC], certainty: "depends-on-foreign-law" },
  ],
  china: [
    { on: "1962-08-20", rules: [], expect: "not-covered", certainty: "not-covered" },
    { on: "1997-07-01", rules: [27, 28], expect: "not-a-chinese-national", certainty: "follows-from-facts" },
  ],
};

export const kit: TestPerson = {
  name: "Kit",
  story: "Born in mainland China in 1935. Naturalised in Hong Kong; the certificate is dated 1 May 1970.",
  facts: {
    ...chineseFamily,
    birth: { date: "1935-02-02", place: "mainland-china" },
    britishSubjectOn31December1948: "no",
    grants: [{ route: "1948-act-s10-naturalisation", date: "1970-05-01", place: "hong-kong" }],
  },
  british: [
    { on: "1970-04-30", rules: [5, 6, 7], expect: [], certainty: "follows-from-facts" },
    { on: "1970-05-01", rules: [8], expect: [CUKC], certainty: "follows-from-facts" },
    { on: "1983-01-01", rules: [8, 11], expect: [BDTC], certainty: "follows-from-facts" },
    { on: "1997-07-01", rules: [8, 11, 18, 21, 22, 29], expect: [], certainty: "depends-on-foreign-law" },
  ],
  china: [{ on: "1997-07-01", rules: [27, 28], expect: "chinese-national", certainty: "follows-from-facts" }],
};

export const lin: TestPerson = {
  name: "Lin",
  story: "Born in Hong Kong in 1908. Lost British status by marrying a Chinese man in 1930.",
  facts: {
    ...chineseFamily,
    birth: hongKong("1908-11-03"),
    sex: "female",
    marriages: [{ date: "1930-06-15", husbandIsChineseNational: "yes", husbandHasHongKongConnection: "no" }],
    // Section 14 of the 1948 Act treats her as British just before 1949.
    britishSubjectOn31December1948: "yes",
  },
  british: [
    { on: "1949-01-01", rules: [2, 5], expect: [CUKC], certainty: "follows-from-facts" },
    { on: "1983-01-01", rules: [2, 5, 11], expect: [BDTC], certainty: "follows-from-facts" },
    { on: "1997-07-01", rules: [2, 5, 11, 18, 21, 22, 29], expect: [], certainty: "depends-on-foreign-law" },
  ],
  china: [{ on: "1949-01-01", rules: [], expect: "not-covered", certainty: "not-covered" }],
};

export const mia: TestPerson = {
  name: "Mia",
  story: "Born in Hong Kong on 30 June 1997 and otherwise stateless. The mother is a BDTC and a BN(O).",
  facts: {
    ...southAsianFamily,
    birth: hongKong("1997-06-30"),
    mother: { ...southAsianParent, birthplace: "hong-kong", britishStatusesAtBirth: [BDTC, BNO] },
  },
  british: [
    { on: "1997-06-30", rules: [15], expect: [BDTC], certainty: "follows-from-facts" },
    { on: "1997-07-01", rules: [15, 18, 19, 21, 22, 29], expect: [BOC], certainty: "depends-on-foreign-law" },
  ],
  china: [{ on: "1997-07-01", rules: [27, 28], expect: "not-a-chinese-national", certainty: "follows-from-facts" }],
};

export const ned: TestPerson = {
  name: "Ned",
  story: "The same family as Mia, but born one day later, when the mother is only a BN(O).",
  facts: {
    ...mia.facts,
    birth: hongKong("1997-07-01"),
    mother: { ...southAsianParent, birthplace: "hong-kong", britishStatusesAtBirth: [BNO] },
  },
  british: [
    { on: "1997-06-30", rules: [], expect: "not-born" },
    { on: "1997-07-01", rules: [23, 29], expect: [BOC], certainty: "depends-on-foreign-law" },
  ],
  china: [{ on: "1997-07-01", rules: [27, 28], expect: "not-a-chinese-national", certainty: "follows-from-facts" }],
};

/** Applied on 1 December 1993, and recorded as registered two months later. */
const appliedDecember1993 = { appliedOn: "1993-12-01", registeredOn: "1994-02-01" } as const;

export const oli: TestPerson = {
  name: "Oli",
  story: "Born on 31 December 1971. The BN(O) deadline was 30 October 1993, so this application was late.",
  facts: { ...chineseFamily, birth: hongKong("1971-12-31"), bno: appliedDecember1993 },
  british: [
    { on: "1994-01-31", rules: [1, 2, 11], expect: [BDTC], certainty: "follows-from-facts" },
    {
      on: "1994-02-01",
      rules: [1, 2, 11, 18, 20],
      expect: { missing: ["bno.lateApplicationAccepted"] },
      certainty: "depends-on-missing-fact",
    },
  ],
  china: [{ on: "1971-12-31", rules: [], expect: "not-covered", certainty: "not-covered" }],
};

export const pam: TestPerson = {
  name: "Pam",
  story: "The same facts as Oli, but born one day later. The deadline was 31 October 1995, so this was in time.",
  facts: { ...oli.facts, birth: hongKong("1972-01-01") },
  british: [
    { on: "1994-01-31", rules: [1, 2, 11], expect: [BDTC], certainty: "follows-from-facts" },
    { on: "1994-02-01", rules: [1, 2, 11, 18, 20], expect: [BDTC, BNO], certainty: "follows-from-facts" },
  ],
  china: [{ on: "1972-01-01", rules: [], expect: "not-covered", certainty: "not-covered" }],
};

export const people: readonly TestPerson[] = [
  ada, ben, cat, dan, eve, fay, gil, han, ivy, jay, kit, lin, mia, ned, oli, pam,
];
