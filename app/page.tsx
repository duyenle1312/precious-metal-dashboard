import { connection } from "next/server";
import { type ValuedHolding, valuePortfolio } from "@/lib/portfolio";
import { getPrices } from "@/lib/prices";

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
  const { offers, updatedAt } = await getPrices();
  const { gold, silver, total, cost, gain, missing } = valuePortfolio(offers);

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-10 sm:py-20">
      <header>
        <h1 className="text-lg text-lining-soft">
          If you sold everything today
        </h1>
        <p className="mt-2 font-display text-6xl leading-none sm:text-8xl">
          {euro.format(total)}
        </p>
        {missing.length > 0 ? (
          <p className="mt-6 max-w-prose text-loss">
            No dealer is quoting a price for {missing.join(", ")}, so this total
            is incomplete. Reload to try again.
          </p>
        ) : (
          <p className="mt-6 text-lg">
            <span className={gain >= 0 ? "text-gain" : "text-loss"}>
              {euro.format(Math.abs(gain))} {gain >= 0 ? "more" : "less"} (
              {percent.format(Math.abs(gain) / cost)})
            </span>{" "}
            than the {euro.format(cost)} you paid
          </p>
        )}
      </header>

      {total > 0 && (
        <div className="ingot mt-12" aria-hidden="true">
          <div className="metal-gold" style={{ flexGrow: gold.value }}>
            {gold.value > 0 && percent.format(gold.value / total)}
          </div>
          <div className="metal-silver" style={{ flexGrow: silver.value }}>
            {silver.value > 0 && percent.format(silver.value / total)}
          </div>
        </div>
      )}

      <div className="mt-14 grid gap-14 md:grid-cols-2 md:gap-16">
        <MetalSection title="Gold" {...gold} />
        <MetalSection title="Silver" {...silver} />
      </div>

      <footer className="mt-16 text-sm text-lining-soft">
        Each piece shows the highest price a dealer will pay you for it. Checked{" "}
        {checkedAt.format(updatedAt)}.
      </footer>
    </main>
  );
}

function MetalSection({
  title,
  items,
  value,
}: {
  title: string;
  items: ValuedHolding[];
  value: number;
}) {
  return (
    <section>
      <div className="flex items-baseline justify-between font-display text-3xl">
        <h2>{title}</h2>
        <p>{euro.format(value)}</p>
      </div>
      <ul className="mt-6 space-y-7">
        {items.map((item) => (
          <HoldingRow key={item.id} item={item} />
        ))}
      </ul>
    </section>
  );
}

function HoldingRow({ item }: { item: ValuedHolding }) {
  const { offer, quantity } = item;

  return (
    <li className="flex items-center gap-4">
      <div className="flex w-20 shrink-0" aria-hidden="true">
        {Array.from({ length: quantity }, (_, i) => (
          <span
            key={i}
            className={item.metal === "gold" ? "bar metal-gold" : "coin metal-silver"}
          >
            {/* Only the top piece of a stack shows its engraving. */}
            {i === quantity - 1 && item.weight}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <h3>
          {quantity > 1 && `${quantity} × `}
          {item.name}
          <span className="sr-only">, {item.weight}</span>
        </h3>
        {offer ? (
          <a
            href={offer.url}
            target="_blank"
            rel="noreferrer"
            className="text-sm text-lining-soft underline decoration-lining-soft/40 underline-offset-4 hover:text-gilt hover:decoration-gilt"
          >
            <span className="font-semibold text-gilt">{offer.dealer}</span> pays{" "}
            {euro.format(offer.price)}
            {quantity > 1 && " each"}
          </a>
        ) : (
          <p className="text-sm text-loss">No offer right now</p>
        )}
      </div>
      <p className="text-lg tabular-nums">
        {offer ? euro.format(item.value) : "–"}
      </p>
    </li>
  );
}
