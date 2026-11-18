import { PlatformShell } from "@/components/platform-shell";
import { formatNaira, getBranchName, getPlatformOverview } from "@/lib/platform-data";

export default function TrainersPage() {
  const overview = getPlatformOverview();

  return (
    <PlatformShell
      eyebrow="Trainers and PT"
      title="Coach profiles and personal training offers"
      description="Support trainer discovery, personal training sales, and coach workload visibility in one original product surface."
    >
      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="grid gap-6 md:grid-cols-2">
          {overview.trainers.map((trainer) => (
            <article key={trainer.id} className="glass-panel rounded-[2rem] p-6">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">{getBranchName(trainer.branchId)}</p>
              <h2 className="font-heading mt-3 text-2xl font-semibold text-surface-ink">{trainer.name}</h2>
              <p className="mt-2 text-sm font-medium text-surface-ink/70">{trainer.specialty}</p>
              <p className="mt-4 text-base leading-7 text-surface-ink/78">{trainer.bio}</p>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-[1.2rem] bg-surface-strong p-4">
                  <p className="text-sm text-surface-ink/65">Clients today</p>
                  <p className="mt-2 text-2xl font-semibold text-surface-ink">{trainer.clientsToday}</p>
                </div>
                <div className="rounded-[1.2rem] bg-surface-strong p-4">
                  <p className="text-sm text-surface-ink/65">Utilization</p>
                  <p className="mt-2 text-2xl font-semibold text-surface-ink">{trainer.utilizationPercent}%</p>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">Personal training packages</p>
          <div className="mt-5 space-y-4">
            {overview.personalTrainingPackages.map((pkg) => (
              <article key={pkg.id} className="rounded-[1.4rem] border border-line bg-surface-strong p-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="text-xl font-semibold text-surface-ink">{pkg.title}</h2>
                    <p className="mt-1 text-sm text-surface-ink/66">{pkg.sessions} sessions • {pkg.focus}</p>
                  </div>
                  <p className="text-xl font-semibold text-surface-ink">{formatNaira(pkg.priceNgn)}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PlatformShell>
  );
}