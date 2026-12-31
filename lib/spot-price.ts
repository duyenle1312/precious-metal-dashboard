import {
  type Metal,
  METALS,
  type Range,
  RANGES,
  type SpotPoint,
  type SpotPrice,
} from "./spot";

// The service behind the charts on tavex.bg.
const TAVEX = "https://market-data.tavex.eu/v1";
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

type Candle = { close: number; endDateTime: string };
type Quote = { mid: number; dateTime: string };

const historyCache = new Map<
  `${Metal} ${Range}`,
  { points: SpotPoint[]; fetchedAt: number }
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

async function getHistory(metal: Metal, range: Range): Promise<SpotPoint[]> {
  const key = `${metal} ${range}` as const;
  const now = Date.now();
  const cached = historyCache.get(key);
  const maxAge = range === "24H" ? MINUTE : 10 * MINUTE;
  if (cached && now - cached.fetchedAt < maxAge) return cached.points;

  const { days, interval } = RANGES[range];
  // Look further back for 24H, so weekends still show the last trading day.
  const lookback = range === "24H" ? 5 : days;
  const isoSeconds = (time: number) =>
    new Date(time).toISOString().replace(/\.\d+Z$/, "Z");

  const candles = await fetchTavex<Candle[]>("chart-data/xignite-metals", {
    symbol: METALS[metal].symbol,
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
  if (!last) throw new Error(`Tavex returned no ${metal} history for ${range}`);
  const visible = points.filter(({ time }) => time >= last.time - days * DAY);
  historyCache.set(key, { points: visible, fetchedAt: now });
  return visible;
}

export async function getSpotPrice(
  metal: Metal,
  range: Range,
): Promise<SpotPrice> {
  const [history, quote] = await Promise.all([
    getHistory(metal, range),
    fetchTavex<Quote>("spot-price/xignite-metals", {
      symbol: `${METALS[metal].symbol}EUR`,
    }),
  ]);
  const time = Date.parse(quote.dateTime);
  if (!(quote.mid > 0) || Number.isNaN(time)) {
    throw new Error(`Tavex returned no ${metal} spot price`);
  }

  return {
    metal,
    range,
    points: [
      ...history.filter((point) => point.time < time),
      { time, price: quote.mid },
    ],
    live: Date.now() - time < 15 * MINUTE,
  };
}
