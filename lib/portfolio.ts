import { type Holding, HOLDINGS, PURCHASE_COST } from "./holdings";
import type { BestOffers, Offer } from "./scraper";

export type ValuedHolding = Holding & { offer: Offer | null; value: number };

const sum = (items: ValuedHolding[]) =>
  items.reduce((total, item) => total + item.value, 0);

export function valuePortfolio(offers: BestOffers) {
  const items: ValuedHolding[] = HOLDINGS.map((holding) => {
    const offer = offers[holding.id] ?? null;
    return { ...holding, offer, value: (offer?.price ?? 0) * holding.quantity };
  });

  const gold = items.filter((item) => item.metal === "gold");
  const silver = items.filter((item) => item.metal === "silver");
  const total = sum(items);

  return {
    gold: { items: gold, value: sum(gold) },
    silver: { items: silver, value: sum(silver) },
    total,
    cost: PURCHASE_COST,
    gain: total - PURCHASE_COST,
    missing: items.filter((item) => !item.offer).map((item) => item.name),
  };
}
