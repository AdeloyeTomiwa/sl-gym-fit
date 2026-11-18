import { NextResponse } from "next/server";

import { getPlatformOverview } from "@/lib/platform-data";

export function GET() {
  return NextResponse.json(getPlatformOverview().payments);
}