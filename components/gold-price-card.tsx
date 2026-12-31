"use client";

import {
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useState,
} from "react";
import {
  GOLD_RANGES,
  type GoldPoint,
  type GoldPrice,
  type GoldRange,
} from "@/lib/gold-ranges";
import { cn } from "@/lib/utils";

const REFRESH_MS = 30_000;
const RANGES = Object.keys(GOLD_RANGES) as GoldRange[];

const euro = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
});
const signedEuro = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
  signDisplay: "exceptZero",
});
const signedPercent = new Intl.NumberFormat("en-IE", {
  style: "percent",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  signDisplay: "exceptZero",
});
const wholeNumber = new Intl.NumberFormat("en-IE");

const dateFormat = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "Europe/Sofia" });
const clock = dateFormat({ hour: "2-digit", minute: "2-digit" });
const dayMonth = dateFormat({ day: "numeric", month: "short" });
const monthYear = dateFormat({ month: "short", year: "numeric" });
const fullDate = dateFormat({ day: "numeric", month: "short", year: "numeric" });

function axisLabel(range: GoldRange, time: number) {
  if (range === "24H") return clock.format(time);
  if (range === "1Y" || range === "10Y") return monthYear.format(time);
  return dayMonth.format(time);
}

function pointLabel(range: GoldRange, time: number) {
  const date = fullDate.format(time);
  return GOLD_RANGES[range].days <= 30 ? `${date}, ${clock.format(time)}` : date;
}

export function GoldPriceCard({ initial }: { initial: GoldPrice | null }) {
  const [range, setRange] = useState<GoldRange>("24H");
  const [data, setData] = useState(initial);
  const [failed, setFailed] = useState(initial === null);
  const loadedRange = data?.range;

  useEffect(() => {
    const controller = new AbortController();

    async function refresh() {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/gold?range=${range}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const next: GoldPrice = await res.json();
        if (controller.signal.aborted) return;
        setData(next);
        setFailed(false);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    if (loadedRange !== range) refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [range, loadedRange]);

  const first = data?.points[0];
  const latest = data?.points.at(-1);
  const change = first && latest ? latest.price - first.price : 0;

  return (
    <section
      aria-labelledby="gold-price"
      className="rounded-2xl border border-hairline bg-white p-5 shadow-[0_10px_28px_-18px_rgb(60_52_40/0.35)] sm:p-6"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="gold-price" className="font-display text-3xl font-medium">
          Gold price
        </h2>
        {latest && (
          <p className="flex items-center gap-2 text-sm text-ink-soft">
            {data?.live && !failed && (
              <span aria-hidden className="size-2 rounded-full bg-gain" />
            )}
            {failed ? "Not updating" : data?.live ? "Live" : "Market closed"},{" "}
            {data?.live && !failed
              ? clock.format(latest.time)
              : `last price ${dayMonth.format(latest.time)}, ${clock.format(latest.time)}`}
          </p>
        )}
      </div>

      {data && first && latest ? (
        <>
          <p className="text-sm text-ink-soft">Per troy ounce</p>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3">
            <span className="text-3xl font-semibold">
              {euro.format(latest.price)}
            </span>
            <span
              className={cn(
                "font-medium",
                change >= 0 ? "text-gain" : "text-loss",
              )}
            >
              {signedEuro.format(change)} (
              {signedPercent.format(change / first.price)})
            </span>
            <span className="text-sm text-ink-soft">
              {GOLD_RANGES[data.range].label}
            </span>
          </p>
          <div
            className={cn(
              "transition-opacity",
              data.range !== range && !failed && "opacity-50",
            )}
          >
            <PriceChart
              key={data.range}
              range={data.range}
              points={data.points}
            />
          </div>
        </>
      ) : (
        <p className="mt-3 text-loss">
          The gold price isn&apos;t available right now. Trying again every 30
          seconds.
        </p>
      )}

      <div
        role="group"
        aria-label="Chart period"
        className="mt-4 grid grid-cols-7 gap-1 sm:flex sm:justify-end sm:gap-2"
      >
        {RANGES.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === range}
            onClick={() => setRange(option)}
            className={cn(
              "cursor-pointer rounded-full py-1.5 text-sm font-medium transition-colors sm:px-4",
              option === range
                ? "bg-[#e6d3a7]"
                : "bg-[#f6f3ec] hover:bg-hairline",
            )}
          >
            {option}
          </button>
        ))}
      </div>
    </section>
  );
}

/** Round gridline values that enclose every price. */
function priceTicks(points: GoldPoint[]) {
  const prices = points.map(({ price }) => price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const rough = Math.max((max - min) / 4, 1);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 2, 5, 10].map((n) => n * magnitude).find((n) => n >= rough) ?? rough;

  const ticks = [Math.floor(min / step) * step];
  while (ticks[ticks.length - 1] < max || ticks.length < 2) {
    ticks.push(ticks[ticks.length - 1] + step);
  }
  return ticks;
}

function PriceChart({
  range,
  points,
}: {
  range: GoldRange;
  points: GoldPoint[];
}) {
  const [selected, setSelected] = useState<number | null>(null);

  const lastIndex = points.length - 1;
  const ticks = priceTicks(points);
  const bottom = ticks[0];
  const top = ticks[ticks.length - 1];
  // Percentages of the plot. Points are evenly spaced, so the hours when the
  // market is closed leave no gap.
  const x = (index: number) => (index / Math.max(lastIndex, 1)) * 100;
  const y = (price: number) => ((top - price) / (top - bottom)) * 100;

  const line = points
    .map(({ price }, i) => `${i ? "L" : "M"}${x(i)} ${y(price)}`)
    .join("");
  const area = `${line}L100 100L0 100Z`;

  const activeIndex = selected === null ? null : Math.min(selected, lastIndex);
  const active = activeIndex === null ? null : points[activeIndex];
  const cursor = activeIndex === null ? 0 : x(activeIndex);

  function selectAtPointer(event: PointerEvent<HTMLDivElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - box.left) / box.width;
    setSelected(Math.round(Math.min(Math.max(ratio, 0), 1) * lastIndex));
  }

  function selectWithKeys(event: KeyboardEvent) {
    const from = activeIndex ?? lastIndex;
    const target = {
      ArrowLeft: from - 1,
      ArrowRight: from + 1,
      PageDown: from - 10,
      PageUp: from + 10,
      Home: 0,
      End: lastIndex,
    }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    setSelected(Math.min(Math.max(target, 0), lastIndex));
  }

  const labelled = points[activeIndex ?? lastIndex];

  return (
    <div className="mt-5 grid grid-cols-[2.75rem_1fr] text-xs text-ink-soft tabular-nums">
      <div aria-hidden className="relative">
        {ticks.map((tick) => (
          <span
            key={tick}
            className="absolute left-0 -translate-y-1/2"
            style={{ top: `${y(tick)}%` }}
          >
            {wholeNumber.format(tick)}
          </span>
        ))}
      </div>

      <div
        role="slider"
        tabIndex={0}
        aria-label="Gold price history"
        aria-valuemin={0}
        aria-valuemax={lastIndex}
        aria-valuenow={activeIndex ?? lastIndex}
        aria-valuetext={`${euro.format(labelled.price)}, ${pointLabel(range, labelled.time)}`}
        className="relative h-52 cursor-crosshair touch-pan-y rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bronze"
        onPointerDown={selectAtPointer}
        onPointerMove={selectAtPointer}
        onPointerLeave={() => setSelected(null)}
        onPointerCancel={() => setSelected(null)}
        onKeyDown={selectWithKeys}
        onBlur={() => setSelected(null)}
      >
        {ticks.map((tick) => (
          <div
            key={tick}
            className="absolute inset-x-0 border-t border-hairline"
            style={{ top: `${y(tick)}%` }}
          />
        ))}

        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <defs>
            <linearGradient id="gold-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#dcb765" stopOpacity="0.7" />
              <stop offset="1" stopColor="#dcb765" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          <path d={area} fill="url(#gold-fill)" />
          <path
            d={line}
            fill="none"
            stroke="#b08a3e"
            strokeWidth="2"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {active && (
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {/* Fades everything before the selected moment. */}
            <div
              className="absolute -inset-y-1 left-0 bg-white/65"
              style={{ width: `${cursor}%` }}
            />
            <div
              className="absolute inset-x-0 border-t-2 border-dotted border-ink-soft"
              style={{ top: `${y(active.price)}%` }}
            />
            <div
              className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-foreground"
              style={{ left: `${cursor}%` }}
            />
            <div
              className="absolute size-3.5 -translate-1/2 rounded-full border-2 border-foreground bg-white p-0.5"
              style={{ left: `${cursor}%`, top: `${y(active.price)}%` }}
            >
              <div className="size-full rounded-full bg-foreground" />
            </div>
            <div
              className={cn(
                "absolute top-2 rounded-md border border-hairline bg-white px-3 py-2 whitespace-nowrap shadow-md",
                cursor > 50 ? "-translate-x-[calc(100%+1rem)]" : "translate-x-4",
              )}
              style={{ left: `${cursor}%` }}
            >
              <p className="text-sm">{pointLabel(range, active.time)}</p>
              <p className="text-lg font-semibold text-foreground">
                {euro.format(active.price)}
              </p>
            </div>
          </div>
        )}
      </div>

      <div
        aria-hidden
        className="relative col-start-2 mt-3 h-4 whitespace-nowrap"
      >
        {[0, 0.25, 0.5, 0.75, 1].map((share) => (
          <span
            key={share}
            className={cn(
              "absolute",
              share === 1 ? "right-0" : share > 0 && "-translate-x-1/2",
              // Too narrow for five labels on a phone.
              (share === 0.25 || share === 0.75) && "hidden sm:block",
            )}
            style={share < 1 ? { left: `${share * 100}%` } : undefined}
          >
            {axisLabel(range, points[Math.round(share * lastIndex)].time)}
          </span>
        ))}
      </div>
    </div>
  );
}
