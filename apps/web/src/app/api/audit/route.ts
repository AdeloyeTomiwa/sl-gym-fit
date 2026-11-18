import { NextResponse } from "next/server";

import { getPlatformOverview } from "@/lib/platform-data";

export function GET() {
  const overview = getPlatformOverview();

  return NextResponse.json({
    auditLogs: overview.auditLogs,
    roles: overview.roles,
  });
}