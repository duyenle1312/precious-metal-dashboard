import type { NextRequest } from "next/server";
import { getGoldPrice } from "@/lib/gold-price";
import { isGoldRange } from "@/lib/gold-ranges";

export async function GET(request: NextRequest) {
  const range = request.nextUrl.searchParams.get("range");
  if (!isGoldRange(range)) {
    return Response.json({ error: "Unknown range" }, { status: 400 });
  }

  try {
    return Response.json(await getGoldPrice(range));
  } catch (error) {
    console.warn("[gold] Price unavailable", error);
    return Response.json({ error: "Price unavailable" }, { status: 502 });
  }
}
