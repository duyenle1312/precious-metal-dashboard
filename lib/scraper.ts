import * as cheerio from "cheerio";
import { type Dealer, type Holding, HOLDINGS } from "./holdings";

export type Offer = { dealer: Dealer; price: number; url: string };

/** Highest offer per holding id; null when no dealer quoted a price. */
export type BestOffers = Record<string, Offer | null>;

type PageReader = ($: cheerio.CheerioAPI) => number;

// Handles "47.72", "47,92", "1 115,85" and "1,115.85".
function parsePrice(text: string): number {
  const normalized = text
    .replace(/\s/g, "")
    .replace(/[.,](?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".");
  return parseFloat(normalized) || 0;
}

function visibleText($: cheerio.CheerioAPI) {
  $("script, style, noscript").remove();
  return $("body").text().replace(/\s+/g, " ");
}

function priceAfter(text: string, label: string): number {
  const start = text.indexOf(label);
  if (start === -1) return 0;
  const match = text
    .slice(start + label.length)
    .match(/^:?\s*(\d[\d\s.,]*)€/);
  return match ? parsePrice(match[1]) : 0;
}

// Prices are located by the text customers see, not by CSS class, because the
// dealers rename their classes regularly.
const READERS: Record<Dealer, PageReader> = {
  igold: ($) => priceAfter(visibleText($), "Купуваме "),

  // Tavex pages also quote related products, so anchor on this page's title.
  Tavex: ($) => {
    const title = $("h1").first().text().replace(/\s+/g, " ").trim();
    return title ? priceAfter(visibleText($), `${title} We buy`) : 0;
  },

  // topgold.bg shows a maintenance page as of Dec 2026, so its label could not
  // be checked. This is the last selector known to work.
  TopGold: ($) =>
    parsePrice(
      $(".dynamic-price-buy-869").first().text().replace(/[^\d.,]/g, ""),
    ),
};

async function fetchOffer(dealer: Dealer, url: string): Promise<Offer | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 Portfolio Tracker" },
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const price = READERS[dealer](cheerio.load(await res.text()));
    if (price > 0) return { dealer, price, url };
    console.warn(`[scraper] No buy price from ${dealer}: ${url}`);
  } catch (error) {
    console.warn(`[scraper] ${dealer} failed: ${url}`, error);
  }
  return null;
}

async function findBestOffer({ pages }: Holding): Promise<Offer | null> {
  const offers = await Promise.all(
    Object.entries(pages).map(([dealer, url]) =>
      fetchOffer(dealer as Dealer, url),
    ),
  );
  return offers.reduce(
    (best, offer) => (offer && offer.price > (best?.price ?? 0) ? offer : best),
    null,
  );
}

export async function scrapeBestOffers(): Promise<BestOffers> {
  return Object.fromEntries(
    await Promise.all(
      HOLDINGS.map(async (h) => [h.id, await findBestOffer(h)] as const),
    ),
  );
}
