import type { NextRequest } from "next/server";
import { isMetal, isRange } from "@/lib/spot";
import { getSpotPrice } from "@/lib/spot-price";

export async function GET(request: NextRequest) {
  const metal = request.nextUrl.searchParams.get("metal");
  const range = request.nextUrl.searchParams.get("range");
  if (!isMetal(metal) || !isRange(range)) {
    return Response.json({ error: "Unknown metal or range" }, { status: 400 });
  }

  try {
    return Response.json(await getSpotPrice(metal, range));
  } catch (error) {
    console.warn("[spot] Price unavailable", error);
    return Response.json({ error: "Price unavailable" }, { status: 502 });
  }
}
