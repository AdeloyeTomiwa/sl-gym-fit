import { NextResponse } from "next/server";

import { getPlatformOverview } from "@/lib/platform-data";

export function GET() {
  const overview = getPlatformOverview();

  return NextResponse.json({
    classes: overview.classes,
    bookings: overview.classBookings,
  });
}