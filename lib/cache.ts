import type { BestOffers } from "./scraper";

export type PriceSnapshot = { offers: BestOffers; updatedAt: number };

const TEN_MINUTES = 10 * 60 * 1000;

let cache: PriceSnapshot | null = null;

export function getCachedPrices() {
  return cache && Date.now() - cache.updatedAt < TEN_MINUTES ? cache : null;
}

export function setCachedPrices(snapshot: PriceSnapshot) {
  cache = snapshot;
}
