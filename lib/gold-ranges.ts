export const GOLD_RANGES = {
  "24H": { days: 1, interval: "PT5M", label: "past 24 hours" },
  "1W": { days: 7, interval: "PT1H", label: "past week" },
  "1M": { days: 30, interval: "PT6H", label: "past month" },
  "3M": { days: 91, interval: "PT12H", label: "past 3 months" },
  "6M": { days: 182, interval: "P1D", label: "past 6 months" },
  "1Y": { days: 365, interval: "P1D", label: "past year" },
  "10Y": { days: 3652, interval: "P1M", label: "past 10 years" },
} as const;

export type GoldRange = keyof typeof GOLD_RANGES;

/** Mid-market spot price of one troy ounce, in euro. */
export type GoldPoint = { time: number; price: number };

export type GoldPrice = {
  range: GoldRange;
  /** Oldest first; the last point is the current price. */
  points: GoldPoint[];
  /** False when the last quote is old, i.e. the market is closed. */
  live: boolean;
};

export function isGoldRange(value: string | null): value is GoldRange {
  return value !== null && Object.hasOwn(GOLD_RANGES, value);
}
