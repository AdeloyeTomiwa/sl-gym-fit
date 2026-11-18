import { NextResponse } from "next/server";

import { getPlatformOverview } from "@/lib/platform-data";

export function GET() {
  const overview = getPlatformOverview();

  return NextResponse.json({
    billing: overview.billingSnapshot,
    plans: overview.plans,
  });
}