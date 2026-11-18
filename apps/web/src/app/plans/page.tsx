import Link from "next/link";

import { PlatformShell } from "@/components/platform-shell";
import { formatNaira, getPlatformOverview } from "@/lib/platform-data";

export default function PlansPage() {
  const overview = getPlatformOverview();

  return (
    <PlatformShell
      eyebrow="Membership plans"
      title="Commercial-grade packages for walk-ins, committed members, and corporate teams"
      description="Present original plan structure, naira pricing, member perks, and self-service sign-up flow without copying competitor branding or layout decisions."
    >
      <section className="grid gap-6 xl:grid-cols-3">
        {overview.plans.map((plan) => (
          <article key={plan.id} className="glass-panel rounded-[2rem] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">{plan.cadence}</p>
                <h2 className="font-heading mt-3 text-3xl font-semibold text-surface-ink">{plan.name}</h2>
              </div>
              {plan.popular ? (
                <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-white">
                  Popular
                </span>
              ) : null}
            </div>

            <p className="mt-5 text-4xl font-semibold tracking-tight text-surface-ink">{formatNaira(plan.priceNgn)}</p>

            <div className="mt-6 space-y-3">
              {plan.access.map((item) => (
                <div key={item} className="rounded-[1.1rem] bg-surface-strong px-4 py-3 text-sm text-surface-ink/80">
                  {item}
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {plan.perks.map((perk) => (
                <span key={perk} className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-strong">
                  {perk}
                </span>
              ))}
            </div>

            <Link
              href="/portal"
              className="mt-8 inline-flex rounded-full bg-[#1f2f27] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#16221c]"
            >
              Start registration flow
            </Link>
          </article>
        ))}
      </section>
    </PlatformShell>
  );
}