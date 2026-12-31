"use client";

import Image from "next/image";
import { type CSSProperties, type PointerEvent, useRef, useState } from "react";
import type { Holding } from "@/lib/holdings";

const DEGREES_PER_PIXEL = 0.9;
const EDGE_LAYERS = [-3, -2, -1, 0, 1, 2, 3];

type Props = {
  piece: Pick<Holding, "name" | "weight" | "metal" | "photos">;
  quantity?: number;
  preload?: boolean;
  /** Size of one piece. */
  pieceClassName: string;
  className?: string;
};

/** A product photo you can drag to turn, or click to flip to the other side. */
export function TurnablePiece({
  piece,
  quantity = 1,
  preload = false,
  pieceClassName,
  className = "",
}: Props) {
  const { front, back } = piece.photos;
  const [angle, setAngle] = useState(0);
  const [dragging, setDragging] = useState(false);
  const drag = useRef({ x: 0, from: 0, moved: false });

  const label = `${piece.name}, ${piece.weight}`;
  const showsBack = Math.abs(Math.round(angle / 180)) % 2 === 1;

  const start = (e: PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, from: angle, moved: false };
    setDragging(true);
  };
  const move = (e: PointerEvent) => {
    if (!dragging) return;
    const distance = e.clientX - drag.current.x;
    if (Math.abs(distance) > 4) drag.current.moved = true;
    setAngle(drag.current.from + distance * DEGREES_PER_PIXEL);
  };
  const end = () => {
    if (!dragging) return;
    setDragging(false);
    setAngle((current) => Math.round(current / 180) * 180);
  };
  // Also fires for Enter and Space; a drag has already done its turning.
  const flip = () => {
    if (!drag.current.moved) setAngle((current) => current + 180);
    drag.current.moved = false;
  };

  const pieces = Array.from({ length: quantity }, (_, i) => (
    <span
      key={i}
      className={`piece ${pieceClassName} ${i > 0 ? "-ml-[4.5rem]" : ""}`}
      data-metal={piece.metal}
      data-dragging={dragging || undefined}
    >
      {back &&
        EDGE_LAYERS.map((z) => (
          <span
            key={z}
            className="piece-edge"
            style={{ transform: `translateZ(${z}px)` }}
          />
        ))}
      <Image
        src={front}
        alt={back || i > 0 ? "" : label}
        width={400}
        height={400}
        preload={preload}
        draggable={false}
        className="piece-front"
      />
      {back && (
        <Image
          src={back}
          alt=""
          width={400}
          height={400}
          loading="eager"
          draggable={false}
          className="piece-back"
        />
      )}
    </span>
  ));

  const layout = `piece-shadow flex items-center justify-center ${className}`;
  if (!back) return <div className={layout}>{pieces}</div>;

  return (
    <button
      type="button"
      aria-label={`${label}, showing the ${showsBack ? "back" : "front"}. Turn over`}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onClick={flip}
      style={{ "--turn": `${angle}deg` } as CSSProperties}
      className={`${layout} cursor-grab touch-pan-y rounded-xl select-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bronze active:cursor-grabbing`}
    >
      {pieces}
    </button>
  );
}
