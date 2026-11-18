import { NextResponse } from "next/server";

import { getPlatformOverview } from "@/lib/platform-data";

export function GET() {
  const overview = getPlatformOverview();

  return NextResponse.json({
    guestPasses: overview.guestPasses,
    freezes: overview.freezes,
    notifications: overview.notifications,
    incidents: overview.incidents,
  });
}