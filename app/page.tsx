import Image from "next/image";
import { connection } from "next/server";
import { HOLDINGS } from "@/lib/holdings";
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

// The group photo at the top, left to right.
const HERO_PIECES = [
  { id: "eagle", className: "w-[36%]" },
  { id: "kinebar10g", className: "z-10 -mx-[22%] w-[58%]" },
  { id: "horse2026", className: "z-20 w-[36%]" },
];

export default async function Dashboard() {
  await connection(); // Always render with live prices, never at build time.
  const { offers, updatedAt } = await getPrices();
  const { gold, silver, total, cost, gain, missing } = valuePortfolio(offers);

  return (
    <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-10 sm:py-14">
      <header className="grid items-center gap-8 md:grid-cols-[1fr_1.15fr] md:gap-12">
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
        <div
          className="photo-panel flex h-72 items-center justify-center rounded-3xl sm:h-96"
          aria-hidden="true"
        >
          {HERO_PIECES.map(({ id, className }) => {
            const piece = HOLDINGS.find((holding) => holding.id === id);
            return (
              piece && (
                <Photo key={id} src={piece.image} preload className={className} />
              )
            );
          })}
        </div>
      </header>

      <MetalSection title="Gold" {...gold} columns="sm:grid-cols-2" />
      <MetalSection
        title="Silver"
        {...silver}
        columns="sm:grid-cols-2 lg:grid-cols-3"
      />

      <footer className="mt-14 border-t border-hairline pt-6 text-sm text-ink-soft">
        Each piece shows the highest price a dealer will pay you for it. Checked{" "}
        {checkedAt.format(updatedAt)}. Photos from igold and Tavex.
      </footer>
    </main>
  );
}

function Photo({
  src,
  alt = "",
  className = "",
  preload = false,
}: {
  src: string;
  alt?: string;
  className?: string;
  preload?: boolean;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      width={500}
      height={500}
      preload={preload}
      className={`photo ${className}`}
    />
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
        {Array.from({ length: quantity }, (_, i) => (
          <Photo
            key={i}
            src={item.image}
            alt={i === 0 ? `${item.name}, ${item.weight}` : ""}
            className={i > 0 ? "h-48 w-48 -ml-28" : "h-48 w-48"}
          />
        ))}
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
