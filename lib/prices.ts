import { getCachedPrices, setCachedPrices, type PriceSnapshot } from "./cache";
import { scrapeBestOffers } from "./scraper";

export async function getPrices(): Promise<PriceSnapshot> {
  const cached = getCachedPrices();
  if (cached) return cached;

  const snapshot = { offers: await scrapeBestOffers(), updatedAt: Date.now() };

  // Don't hold on to a snapshot with gaps: retry on the next visit instead.
  if (Object.values(snapshot.offers).every(Boolean)) setCachedPrices(snapshot);
  return snapshot;
}
