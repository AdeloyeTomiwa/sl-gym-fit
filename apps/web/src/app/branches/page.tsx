import { PlatformShell } from "@/components/platform-shell";
import { formatNaira, getPlatformOverview } from "@/lib/platform-data";

export default function BranchesPage() {
  const overview = getPlatformOverview();

  return (
    <PlatformShell
      eyebrow="Branches"
      title="Multi-branch operating view"
      description="Track capacity, staffing, revenue contribution, and incident load across every gym location from a single branch console."
    >
      <section className="grid gap-6 lg:grid-cols-3">
        {overview.branches.map((branch) => (
          <article key={branch.id} className="glass-panel rounded-[2rem] p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-strong">{branch.city}</p>
            <h2 className="font-heading mt-3 text-2xl font-semibold text-surface-ink">{branch.name}</h2>
            <div className="mt-6 space-y-4">
              <div className="rounded-[1.3rem] bg-surface-strong p-4">
                <p className="text-sm text-surface-ink/65">Occupancy</p>
                <p className="mt-2 text-3xl font-semibold text-surface-ink">{branch.occupancyPercent}%</p>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-[1.3rem] bg-surface-strong p-4">
                  <p className="text-sm text-surface-ink/65">Members</p>
                  <p className="mt-2 text-2xl font-semibold text-surface-ink">{branch.members}</p>
                </div>
                <div className="rounded-[1.3rem] bg-surface-strong p-4">
                  <p className="text-sm text-surface-ink/65">On shift</p>
                  <p className="mt-2 text-2xl font-semibold text-surface-ink">{branch.trainersOnShift}</p>
                </div>
              </div>
              <div className="rounded-[1.3rem] bg-[#1f2f27] p-4 text-white">
                <p className="text-sm text-white/65">Monthly revenue</p>
                <p className="mt-2 text-2xl font-semibold">{formatNaira(branch.monthlyRevenueNgn)}</p>
              </div>
            </div>
          </article>
        ))}
      </section>
    </PlatformShell>
  );
}