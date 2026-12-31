export const METALS = {
  gold: { name: "Gold", symbol: "XAU" },
  silver: { name: "Silver", symbol: "XAG" },
} as const;

export type Metal = keyof typeof METALS;

export const RANGES = {
  "24H": { days: 1, interval: "PT5M", label: "past 24 hours" },
  "1W": { days: 7, interval: "PT1H", label: "past week" },
  "1M": { days: 30, interval: "PT6H", label: "past month" },
  "3M": { days: 91, interval: "PT12H", label: "past 3 months" },
  "6M": { days: 182, interval: "P1D", label: "past 6 months" },
  "1Y": { days: 365, interval: "P1D", label: "past year" },
  "10Y": { days: 3652, interval: "P1M", label: "past 10 years" },
} as const;

export type Range = keyof typeof RANGES;

/** Mid-market spot price of one troy ounce, in euro. */
export type SpotPoint = { time: number; price: number };

export type SpotPrice = {
  metal: Metal;
  range: Range;
  /** Oldest first; the last point is the current price. */
  points: SpotPoint[];
  /** False when the last quote is old, i.e. the market is closed. */
  live: boolean;
};

export function isMetal(value: string | null): value is Metal {
  return value !== null && Object.hasOwn(METALS, value);
}

export function isRange(value: string | null): value is Range {
  return value !== null && Object.hasOwn(RANGES, value);
}
