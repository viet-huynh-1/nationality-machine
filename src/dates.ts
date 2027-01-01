import type { IsoDate } from "./types.ts";

/**
 * Dates are compared as YYYY-MM-DD strings, which sort in calendar order.
 * Each law takes effect at the beginning of its first day, so a birth on that
 * day falls under the new law (Interpretation Act 1978 s.4).
 */
export const SLIDER_START: IsoDate = "1949-01-01";
export const BNA_1948_START: IsoDate = "1949-01-01";
export const PRC_LAW_START: IsoDate = "1980-09-10";
export const BNA_1981_START: IsoDate = "1983-01-01";
export const HK_ORDER_START: IsoDate = "1987-07-01";
/** The 1990 Act scheme cannot have applied to anyone before this year. */
export const ACT_1990_EARLIEST: IsoDate = "1990-01-01";
export const HANDOVER: IsoDate = "1997-07-01";
export const SLIDER_END: IsoDate = HANDOVER;

export function assertIsoDate(value: string, label: string): void {
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00Z`) : undefined;
  const real = parsed && !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  if (!real) throw new RangeError(`${label} is not a real date in the form YYYY-MM-DD: ${value}`);
}
