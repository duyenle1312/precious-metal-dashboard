import { connection } from "next/server";
import { SpotPriceCard } from "@/components/spot-price-card";
import { TurnablePiece } from "@/components/turnable-piece";
import { type ValuedHolding, valuePortfolio } from "@/lib/portfolio";
import { getPrices } from "@/lib/prices";
import { getSpotPrice } from "@/lib/spot-price";

const euro = new Intl.NumberFormat("en-IE", {
  style: "currency",
  currency: "EUR",
});
const percent = new Intl.NumberFormat("en-IE", {
  style: "percent",
  maximumFractionDigits: 1,
});
const checkedAt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Sofia",
});

export default async function Dashboard() {
  await connection(); // Always render with live prices, never at build time.
  const [{ offers, updatedAt }, spotPrice] = await Promise.all([
    getPrices(),
    getSpotPrice("gold", "24H").catch((error) => {
      console.warn("[spot] Price unavailable", error);
      return null;
    }),
  ]);
  const { gold, silver, total, cost, gain, missing } = valuePortfolio(offers);

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-10 sm:py-14">
      <header className="flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-lg text-ink-soft">
            If you sold everything today
          </h1>
          <p className="mt-1 font-display text-7xl leading-none font-medium lining-nums lg:text-8xl">
            {euro.format(total)}
          </p>
          {missing.length > 0 ? (
            <p className="mt-5 max-w-prose text-loss">
              No dealer is quoting a price for {missing.join(", ")}, so this
              total is incomplete. Reload to try again.
            </p>
          ) : (
            <p className="mt-5 text-lg">
              <span className={gain >= 0 ? "text-gain" : "text-loss"}>
                {euro.format(Math.abs(gain))} {gain >= 0 ? "more" : "less"} (
                {percent.format(Math.abs(gain) / cost)})
              </span>{" "}
              than the {euro.format(cost)} you paid
            </p>
          )}
        </div>
        <dl className="flex flex-wrap gap-x-12 gap-y-4 lg:flex-col lg:text-right">
          <MetalTotal label="Total gold value" value={gold.value} />
          <MetalTotal label="Total silver value" value={silver.value} />
        </dl>
      </header>

      <div className="mt-10">
        <SpotPriceCard initial={spotPrice} />
      </div>

      <MetalSection title="Gold" {...gold} columns="sm:grid-cols-2" />
      <MetalSection
        title="Silver"
        {...silver}
        columns="sm:grid-cols-2 lg:grid-cols-3"
      />

      <footer className="mt-14 border-t border-hairline pt-6 text-sm text-ink-soft">
        Drag a piece to turn it, or click to flip it over. Each one shows the
        highest price a dealer will pay you for it. Checked{" "}
        {checkedAt.format(updatedAt)}. Live metal prices
        from Tavex. Photos from igold and Tavex.
      </footer>
    </main>
  );
}

function MetalTotal({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-ink-soft">{label}</dt>
      <dd className="font-display text-4xl font-medium lining-nums">
        {euro.format(value)}
      </dd>
    </div>
  );
}

function MetalSection({
  title,
  items,
  value,
  columns,
}: {
  title: string;
  items: ValuedHolding[];
  value: number;
  columns: string;
}) {
  return (
    <section className="mt-14">
      <div className="flex items-baseline justify-between font-display text-4xl font-medium lining-nums">
        <h2>{title}</h2>
        <p>{euro.format(value)}</p>
      </div>
      <ul className={`mt-5 grid gap-5 ${columns}`}>
        {items.map((item) => (
          <HoldingCard key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}

function HoldingCard({ item }: { item: ValuedHolding }) {
  const { offer, quantity } = item;

  return (
    <li className="rounded-2xl border border-hairline bg-white p-4 shadow-[0_10px_28px_-18px_rgb(60_52_40/0.35)]">
      <div className="photo-panel flex h-60 items-center justify-center rounded-xl">
        <TurnablePiece
          piece={item}
          quantity={quantity}
          pieceClassName={item.metal === "gold" ? "h-44" : "h-40 w-40"}
        />
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-3">
        <h3 className="font-display text-2xl leading-tight font-semibold lining-nums">
          {quantity > 1 && `${quantity} × `}
          {item.name}
        </h3>
        <p className="font-medium tabular-nums">
          {offer ? euro.format(item.value) : "–"}
        </p>
      </div>
      {offer ? (
        <a
          href={offer.url}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-block text-ink-soft underline decoration-hairline underline-offset-4 hover:text-foreground hover:decoration-bronze"
        >
          <span className="font-semibold text-bronze">{offer.dealer}</span> pays{" "}
          {euro.format(offer.price)}
          {quantity > 1 && " each"}
        </a>
      ) : (
        <p className="mt-1 text-loss">No offer right now</p>
      )}
    </li>
  );
}
