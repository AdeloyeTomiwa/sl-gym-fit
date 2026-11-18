import { PlatformShell } from "@/components/platform-shell";
import { formatNaira, getPlatformOverview } from "@/lib/platform-data";

export default function BillingPage() {
  const overview = getPlatformOverview();

  return (
    <PlatformShell
      eyebrow="Billing"
      title="Collections and plan pricing"
      description="Monitor collection health, failed renewals, transfer reconciliation, and membership pricing in naira."
    >
      <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <div className="rounded-[2rem] bg-[#1f2f27] p-6 text-white shadow-[0_20px_60px_rgba(16,28,23,0.28)] sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/60">Finance snapshot</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[1.4rem] bg-white/8 p-4">
              <p className="text-sm text-white/66">Collected</p>
              <p className="mt-2 text-3xl font-semibold">{formatNaira(overview.billingSnapshot.collectedNgn)}</p>
            </div>
            <div className="rounded-[1.4rem] bg-white/8 p-4">
              <p className="text-sm text-white/66">Outstanding</p>
              <p className="mt-2 text-3xl font-semibold">{formatNaira(overview.billingSnapshot.outstandingNgn)}</p>
            </div>
            <div className="rounded-[1.4rem] bg-white/8 p-4">
              <p className="text-sm text-white/66">Failed renewals</p>
              <p className="mt-2 text-3xl font-semibold">{overview.billingSnapshot.failedRenewals}</p>
            </div>
            <div className="rounded-[1.4rem] bg-white/8 p-4">
              <p className="text-sm text-white/66">Transfers pending</p>
              <p className="mt-2 text-3xl font-semibold">{overview.billingSnapshot.transferReconciliationPending}</p>
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent-strong">Plan catalog</p>
          <div className="mt-5 space-y-4">
            {overview.plans.map((plan) => (
              <article key={plan.id} className="rounded-[1.4rem] border border-line bg-surface-strong p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-surface-ink">{plan.name}</h2>
                    <p className="mt-1 text-sm uppercase tracking-[0.18em] text-surface-ink/60">{plan.cadence}</p>
                  </div>
                  <p className="text-2xl font-semibold text-surface-ink">{formatNaira(plan.priceNgn)}</p>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {plan.access.map((item) => (
                    <span key={item} className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-strong">
                      {item}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PlatformShell>
  );
}