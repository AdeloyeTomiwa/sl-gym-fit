import { NextResponse } from "next/server";

import { getPlatformOverview } from "@/lib/platform-data";

export function GET() {
  const overview = getPlatformOverview();
  const member = overview.members[0];

  return NextResponse.json({
    member,
    renewals: overview.renewals.filter((renewal) => renewal.memberId === member.id),
    guestPasses: overview.guestPasses.filter((guestPass) => guestPass.memberId === member.id),
    freezes: overview.freezes.filter((freeze) => freeze.memberId === member.id),
  });
}