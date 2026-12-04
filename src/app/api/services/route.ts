import { NextResponse } from "next/server";
import { listServiceCenters } from "@/lib/db";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const state = searchParams.get("state") || undefined;
  const district = searchParams.get("district") || undefined;
  const q = searchParams.get("q") || undefined;
  const centers = listServiceCenters({ state, district, q });
  return NextResponse.json({ centers });
}
