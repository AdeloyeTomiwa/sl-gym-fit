import { NextResponse } from "next/server";

import { getPlatformOverview } from "@/lib/platform-data";

export function GET() {
  return NextResponse.json(
    getPlatformOverview().members.map((member) => ({
      memberId: member.id,
      fullName: member.fullName,
      status: member.status,
      checkInsThisMonth: member.checkInsThisMonth,
    })),
  );
}