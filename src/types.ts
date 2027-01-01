/**
 * What goes into the engine and what comes out.
 *
 * Every fact except the birth itself is optional. A missing fact means
 * "nobody has told us", and the engine must say so instead of guessing.
 */

/** A calendar date, written YYYY-MM-DD. */
export type IsoDate = string;

/** The date something happened, or "never". Left out means unknown. */
export type DateOrNever = IsoDate | "never";

export type YesNo = "yes" | "no";

export type Place =
  | "hong-kong"
  | "mainland-china"
  | "united-kingdom"
  | "other-dependent-territory"
  | "elsewhere";

export type BritishStatus =
  | "citizen-of-uk-and-colonies"
  | "british-dependent-territories-citizen"
  | "british-citizen"
  | "british-overseas-citizen"
  | "british-national-overseas"
  | "british-subject"
  | "british-protected-person";

// ---------------------------------------------------------------- facts in

export interface ParentFacts {
  birthplace?: Place;
  /** Every British status held when the child was born. [] means none. */
  britishStatusesAtBirth?: readonly BritishStatus[];
  /** Settled in Hong Kong when the child was born (1981 Act s.50). */
  settledInHongKongAtBirth?: YesNo;
  /** Settled in any other dependent territory when the child was born. */
  settledInOtherDependentTerritoryAtBirth?: YesNo;
  /** A Chinese national, in China's view, when the child was born. */
  chineseNationalAtBirth?: YesNo;
  /** Settled outside China, in China's view, when the child was born. */
  settledAbroadFromChinaAtBirth?: YesNo;
}

export interface FatherFacts extends ParentFacts {
  /** Had the immunity of a foreign envoy when the child was born. */
  diplomaticImmunityAtBirth?: YesNo;
}

/** The four UK links behind the right of abode (1971 Act s.2, as enacted). */
export interface UkLinks {
  own?: YesNo;
  parentOrGrandparent?: YesNo;
  fiveYearsSettledResidence?: YesNo;
  marriage?: YesNo;
}

export interface Marriage {
  date: IsoDate;
  husbandIsChineseNational?: YesNo;
  husbandHasHongKongConnection?: YesNo;
}

/** A status granted on application. */
export interface Grant {
  route:
    | "1948-act-s6-registration"
    | "1948-act-s7-registration"
    | "1948-act-s10-naturalisation"
    | "1981-act-s15-registration"
    | "1981-act-s17-registration"
    | "1981-act-s18-naturalisation"
    | "1981-act-schedule-2-registration";
  /** Date of the certificate or the registration, not of any oath. */
  date: IsoDate;
  appliedOn?: IsoDate;
  place: Place;
}

export interface BnoFacts {
  appliedOn: DateOrNever;
  registeredOn?: DateOrNever;
  /** For late applications: were special circumstances accepted? */
  lateApplicationAccepted?: YesNo;
}

/**
 * "Would otherwise be stateless" turns on foreign law. It is always asked and
 * never calculated. The law applies the test at three separate moments.
 */
export interface StatelessnessFacts {
  atBirth?: YesNo;
  justBefore4February1997?: YesNo;
  on1July1997?: YesNo;
}

export interface Facts {
  birth: { date: IsoDate; place: Place };
  father?: FatherFacts;
  mother?: ParentFacts;
  parentsMarriedAtBirth?: YesNo;
  sex?: "female" | "male";
  marriages?: readonly Marriage[];
  ofChineseDescent?: YesNo;
  hongKongResident?: YesNo;
  /** Births before 1949 only. Asked, never worked out. */
  britishSubjectOn31December1948?: YesNo;
  ukLinks?: UkLinks;
  linkToOtherDependentTerritory?: YesNo;
  /** Every registration or naturalisation. [] means there were none. */
  grants?: readonly Grant[];
  bno?: BnoFacts;
  /** Registered as a British citizen under the 1990 Act. */
  registeredUnder1990Act?: DateOrNever;
  /** Registered as a British citizen under the 1997 Act. */
  registeredUnder1997Act?: DateOrNever;
  /** BDTC status ended before 1 July 1997, for example by renouncing it. */
  bdtcEndedEarly?: DateOrNever;
  ordinarilyResidentInHongKongJustBefore4February1997?: YesNo;
  gaveUpOtherNationalityFrom4February1997?: YesNo;
  otherwiseStateless?: StatelessnessFacts;
}

// --------------------------------------------------------------- answer out

/** One step in the reasoning, tied to one numbered rule and its section. */
export interface Reason {
  rule: number;
  provision: string;
  url: string;
  effect: string;
}

/**
 * How sure an answer is.
 * - follows-from-facts: the law gives this result if the facts are right.
 * - depends-on-missing-fact: an unanswered question could change it.
 * - depends-on-foreign-law: it rests on another country's nationality law.
 * - contested: the law itself is disputed or unclear.
 * - not-coded-yet: a rule that matters here is not in the engine yet.
 * - not-covered: outside what this project sets out to answer.
 */
export type Certainty =
  | "follows-from-facts"
  | "depends-on-missing-fact"
  | "depends-on-foreign-law"
  | "contested"
  | "not-coded-yet"
  | "not-covered";

/** What could still change an open answer. */
export interface OpenPoints {
  missingFacts: readonly string[];
  /** Numbered rules that matter here and are not in the engine yet. */
  uncodedRules: readonly number[];
  /** Law that matters here but is not among the 34 rules. */
  outsideRuleList: readonly string[];
}

export type BritishAnswer =
  | { kind: "not-born" }
  | {
      kind: "answered";
      /** [] means no British status under the rules covered. */
      statuses: readonly BritishStatus[];
      certainty: "follows-from-facts" | "depends-on-foreign-law" | "contested";
      reasons: readonly Reason[];
    }
  | ({
      kind: "open";
      /** Held whatever the open points turn out to be. May be incomplete. */
      established: readonly BritishStatus[];
      certainty: "depends-on-missing-fact" | "contested" | "not-coded-yet" | "not-covered";
      reasons: readonly Reason[];
    } & OpenPoints);

export type ChinaAnswer =
  | { kind: "not-born" }
  | { kind: "not-covered"; certainty: "not-covered" }
  | {
      kind: "answered";
      view: "chinese-national" | "not-a-chinese-national";
      certainty: "follows-from-facts" | "depends-on-foreign-law" | "contested";
      reasons: readonly Reason[];
    }
  | ({
      kind: "open";
      certainty: "depends-on-missing-fact" | "contested" | "not-coded-yet";
      reasons: readonly Reason[];
    } & OpenPoints);

export interface Answer {
  date: IsoDate;
  british: BritishAnswer;
  china: ChinaAnswer;
}
