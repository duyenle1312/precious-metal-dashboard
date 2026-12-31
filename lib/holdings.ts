export type Dealer = "igold" | "Tavex" | "TopGold";

export type Holding = {
  id: string;
  name: string;
  metal: "gold" | "silver";
  weight: string;
  quantity: number;
  /** Product page of this exact item at each dealer that trades it. */
  pages: Partial<Record<Dealer, string>>;
};

/** What the whole collection cost, in euro. */
export const PURCHASE_COST = 2482.13;

export const HOLDINGS: Holding[] = [
  {
    id: "kinebar10g",
    name: "Argor-Heraeus Kinebar",
    metal: "gold",
    weight: "10 g",
    quantity: 1,
    pages: {
      igold: "https://igold.bg/zlatno-kyulche-10-gr-argor-heraeus-kinebar",
      Tavex: "https://tavex.bg/en/gold/10-gram-argor-heraeus-gold-bar/",
      TopGold:
        "https://topgold.bg/product/10-grama-zlatno-kyulche-argor-heraeus-kinebar/",
    },
  },
  {
    id: "tavex1g",
    name: "Tavex gold bar",
    metal: "gold",
    weight: "1 g",
    quantity: 1,
    pages: {
      Tavex: "https://tavex.bg/en/gold/1-gram-tavex-gold-bar/",
    },
  },
  {
    id: "eagle",
    name: "American Eagle",
    metal: "silver",
    weight: "1 oz",
    quantity: 2,
    pages: {
      igold: "https://igold.bg/srebarna-moneta-1-oz-amerikanski-orel",
      Tavex: "https://tavex.bg/en/silver/1oz-american-eagle-silver-coin/",
    },
  },
  {
    id: "maple",
    name: "Canadian Maple Leaf",
    metal: "silver",
    weight: "1 oz",
    quantity: 2,
    pages: {
      igold: "https://igold.bg/srebarna-moneta-1-oz-klenov-list",
      Tavex: "https://tavex.bg/en/silver/1oz-canadian-maple-leaf-silver-coin/",
    },
  },
  {
    id: "britannia",
    name: "Britannia",
    metal: "silver",
    weight: "1 oz",
    quantity: 1,
    pages: {
      igold: "https://igold.bg/1-oz-srebarna-moneta-britania",
      Tavex:
        "https://tavex.bg/en/silver/1-oz-british-britannia-silver-coin-special-vat/",
    },
  },
  {
    id: "kangaroo",
    name: "Australian Kangaroo",
    metal: "silver",
    weight: "1 oz",
    quantity: 1,
    pages: {
      igold: "https://igold.bg/srebarna-moneta-1-oz-kenguru",
      Tavex: "https://tavex.bg/en/silver/1oz-australian-kangaroo-silver-coin/",
    },
  },
  {
    id: "horse2026",
    name: "Lunar Horse 2026",
    metal: "silver",
    weight: "1 oz",
    quantity: 1,
    pages: {
      igold: "https://igold.bg/srebarna-moneta-1-oz-lunar-kon-2026",
      Tavex:
        "https://tavex.bg/en/silver/1-oz-australian-lunar-year-of-the-horse-2026-silver-coin/",
    },
  },
  {
    id: "libertad",
    name: "Mexican Libertad",
    metal: "silver",
    weight: "1 oz",
    quantity: 1,
    // Tavex has no page for this coin.
    pages: {
      igold: "https://igold.bg/srebarna-moneta-1-oz-meksikanski-libertad",
    },
  },
];
