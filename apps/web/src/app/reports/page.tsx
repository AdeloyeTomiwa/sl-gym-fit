import { PlatformShell } from "@/components/platform-shell";
import { getPlatformOverview } from "@/lib/platform-data";

export default function ReportsPage() {
  const overview = getPlatformOverview();

  return (
    <PlatformShell
      eyebrow="Reports"
      title="Commercial fitness reporting for operators and finance leaders"
      description="Track revenue performance, retention pressure, class demand, and branch momentum through focused management reporting."
    >
      <section className="grid gap-6 lg:grid-cols-3">
        {overview.reports.map((report) => (
          <article key={report.id} className="glass-panel rounded-[2rem] p-6 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">{report.title}</p>
            <p className="mt-4 text-4xl font-semibold tracking-tight text-surface-ink">{report.metric}</p>
            <p className="mt-2 text-sm font-semibold text-[#0f7b54]">{report.change}</p>
            <p className="mt-5 text-base leading-7 text-surface-ink/78">{report.detail}</p>
          </article>
        ))}
      </section>
    </PlatformShell>
  );
}