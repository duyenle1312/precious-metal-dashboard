import {
  GOLD_RANGES,
  type GoldPoint,
  type GoldPrice,
  type GoldRange,
} from "./gold-ranges";

// The service behind the charts on tavex.bg.
const TAVEX = "https://market-data.tavex.eu/v1";
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

type Candle = { close: number; endDateTime: string };
type Quote = { mid: number; dateTime: string };

const historyCache = new Map<
  GoldRange,
  { points: GoldPoint[]; fetchedAt: number }
>();

async function fetchTavex<T>(
  path: string,
  params: Record<string, string>,
): Promise<T> {
  const res = await fetch(`${TAVEX}/${path}?${new URLSearchParams(params)}`, {
    headers: { "User-Agent": "Mozilla/5.0 Portfolio Tracker" },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Tavex ${path}: HTTP ${res.status}`);
  const body = await res.json();
  return body.data ?? body;
}

async function getHistory(range: GoldRange): Promise<GoldPoint[]> {
  const now = Date.now();
  const cached = historyCache.get(range);
  const maxAge = range === "24H" ? MINUTE : 10 * MINUTE;
  if (cached && now - cached.fetchedAt < maxAge) return cached.points;

  const { days, interval } = GOLD_RANGES[range];
  // Look further back for 24H, so weekends still show the last trading day.
  const lookback = range === "24H" ? 5 : days;
  const isoSeconds = (time: number) =>
    new Date(time).toISOString().replace(/\.\d+Z$/, "Z");

  const candles = await fetchTavex<Candle[]>("chart-data/xignite-metals", {
    symbol: "XAU",
    currency: "EUR",
    priceType: "Mid",
    from: isoSeconds(now - lookback * DAY),
    to: isoSeconds(now),
    interval,
  });
  const points = candles
    .filter(({ close }) => close > 0)
    // The newest candle can end in the future.
    .map(({ close, endDateTime }) => ({
      time: Math.min(Date.parse(endDateTime), now),
      price: close,
    }));

  const last = points.at(-1);
  if (!last) throw new Error(`Tavex returned no gold history for ${range}`);
  const visible = points.filter(({ time }) => time >= last.time - days * DAY);
  historyCache.set(range, { points: visible, fetchedAt: now });
  return visible;
}

export async function getGoldPrice(range: GoldRange): Promise<GoldPrice> {
  const [history, quote] = await Promise.all([
    getHistory(range),
    fetchTavex<Quote>("spot-price/xignite-metals", { symbol: "XAUEUR" }),
  ]);
  const time = Date.parse(quote.dateTime);
  if (!(quote.mid > 0) || Number.isNaN(time)) {
    throw new Error("Tavex returned no gold spot price");
  }

  return {
    range,
    points: [
      ...history.filter((point) => point.time < time),
      { time, price: quote.mid },
    ],
    live: Date.now() - time < 15 * MINUTE,
  };
}
