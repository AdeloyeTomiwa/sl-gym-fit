import { formatNaira, type PlatformOverview } from "@/lib/platform-data";

type DashboardShellProps = {
  overview: PlatformOverview;
};

function SnapshotCard({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "accent" | "success";
}) {
  const toneClass =
    tone === "accent"
      ? "bg-accent text-white border-transparent"
      : tone === "success"
        ? "bg-[#0f7b54] text-white border-transparent"
        : "bg-surface-strong text-surface-ink border-line";

  return (
    <div className={`rounded-[1.5rem] border p-5 ${toneClass}`}>
      <p className="text-sm opacity-75">{label}</p>
      <p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>
    </div>
  );
}

export function DashboardShell({ overview }: DashboardShellProps) {
  return (
    <main className="shell flex-1">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-8 sm:px-10 lg:px-12">
        <header className="glass-panel rounded-[2rem] p-6 sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-accent-strong">
                Platform dashboard
              </p>
              <h1 className="font-heading mt-3 text-4xl font-semibold tracking-tight text-surface-ink sm:text-5xl">
                Gym operations command center
              </h1>
              <p className="mt-3 max-w-2xl text-base leading-7 text-surface-ink/78">
                Unified visibility into members, collections, trainer coverage, and branch incidents across your network.
              </p>
            </div>
            <div className="rounded-[1.5rem] border border-line bg-surface-strong px-5 py-4 text-sm text-surface-ink/72">
              Last sync: {new Date(overview.generatedAt).toLocaleString("en-NG")}
            </div>
          </div>
        </header>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <SnapshotCard label="Active members" value={overview.memberSnapshot.active.toLocaleString("en-NG")} />
          <SnapshotCard
            label="Revenue collected"
            value={formatNaira(overview.billingSnapshot.collectedNgn)}
            tone="accent"
          />
          <SnapshotCard
            label="Expiring this week"
            value={overview.memberSnapshot.expiringThisWeek.toLocaleString("en-NG")}
          />
          <SnapshotCard
            label="Pending onboarding"
            value={overview.memberSnapshot.pendingOnboarding.toLocaleString("en-NG")}
            tone="success"
          />
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-strong">
                  Branch performance
                </p>
                <h2 className="font-heading mt-2 text-3xl font-semibold tracking-tight text-surface-ink">
                  Capacity, member base, and monthly revenue
                </h2>
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {overview.branches.map((branch) => (
                <article key={branch.id} className="rounded-[1.5rem] border border-line bg-surface-strong p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div>
                      <h3 className="text-xl font-semibold text-surface-ink">{branch.name}</h3>
                      <p className="text-sm text-surface-ink/66">{branch.city} • {branch.trainersOnShift} trainers on shift</p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[420px]">
                      <div>
                        <p className="text-sm text-surface-ink/66">Occupancy</p>
                        <p className="text-lg font-semibold text-surface-ink">{branch.occupancyPercent}%</p>
                      </div>
                      <div>
                        <p className="text-sm text-surface-ink/66">Members</p>
                        <p className="text-lg font-semibold text-surface-ink">{branch.members.toLocaleString("en-NG")}</p>
                      </div>
                      <div>
                        <p className="text-sm text-surface-ink/66">Monthly revenue</p>
                        <p className="text-lg font-semibold text-surface-ink">{formatNaira(branch.monthlyRevenueNgn)}</p>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div className="grid gap-6">
            <section className="rounded-[2rem] bg-[#1f2f27] p-6 text-white shadow-[0_20px_60px_rgba(16,28,23,0.28)] sm:p-8">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/60">Collections risk</p>
              <div className="mt-5 space-y-4">
                <div className="rounded-[1.4rem] bg-white/8 p-4">
                  <p className="text-sm text-white/66">Outstanding</p>
                  <p className="mt-2 text-3xl font-semibold">{formatNaira(overview.billingSnapshot.outstandingNgn)}</p>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-[1.4rem] bg-white/8 p-4">
                    <p className="text-sm text-white/66">Failed renewals</p>
                    <p className="mt-2 text-2xl font-semibold">{overview.billingSnapshot.failedRenewals}</p>
                  </div>
                  <div className="rounded-[1.4rem] bg-white/8 p-4">
                    <p className="text-sm text-white/66">Transfers pending</p>
                    <p className="mt-2 text-2xl font-semibold">{overview.billingSnapshot.transferReconciliationPending}</p>
                  </div>
                </div>
              </div>
            </section>

            <section className="glass-panel rounded-[2rem] p-6 sm:p-8">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-strong">Incidents</p>
              <div className="mt-5 space-y-3">
                {overview.incidents.map((incident) => (
                  <article key={incident.id} className="rounded-[1.4rem] border border-line bg-surface-strong p-4">
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="text-base font-semibold text-surface-ink">{incident.title}</h3>
                      <span className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-accent-strong">
                        {incident.severity}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-surface-ink/68">{incident.owner} • {incident.status}</p>
                  </article>
                ))}
              </div>
            </section>
          </div>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-strong">Trainer utilization</p>
            <div className="mt-5 space-y-4">
              {overview.trainers.map((trainer) => (
                <div key={trainer.id} className="rounded-[1.4rem] border border-line bg-surface-strong p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-semibold text-surface-ink">{trainer.name}</h3>
                      <p className="text-sm text-surface-ink/66">{trainer.specialty}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold text-surface-ink">{trainer.utilizationPercent}%</p>
                      <p className="text-sm text-surface-ink/66">{trainer.clientsToday} clients today</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-strong">Activity feed</p>
            <div className="mt-5 space-y-4">
              {overview.activityFeed.map((item) => (
                <article key={item.id} className="rounded-[1.4rem] border border-line bg-surface-strong p-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">{item.time}</p>
                    <p className="text-sm text-surface-ink/62">{item.actor}</p>
                  </div>
                  <p className="mt-3 text-base leading-7 text-surface-ink/80">{item.action}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}