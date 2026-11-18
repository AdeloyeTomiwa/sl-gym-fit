import { DashboardShell } from "@/components/dashboard-shell";
import { getPlatformOverview } from "@/lib/platform-data";

export default function DashboardPage() {
  const overview = getPlatformOverview();

  return <DashboardShell overview={overview} />;
}