import { PlatformShell } from "@/components/platform-shell";
import { getPlatformOverview } from "@/lib/platform-data";

export default function RegisterPage() {
  const overview = getPlatformOverview();

  return (
    <PlatformShell
      eyebrow="Registration"
      title="Original member onboarding flow for Nigerian gym sales teams"
      description="Support public sign-up, branch selection, plan selection, payment intent, and emergency-contact capture in one conversion surface."
    >
      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">Registration path</p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {[
              "Choose branch",
              "Pick membership plan",
              "Enter personal and emergency details",
              "Select payment channel",
              "Issue welcome credentials",
              "Activate check-in access",
            ].map((step, index) => (
              <div key={step} className="rounded-[1.3rem] border border-line bg-surface-strong p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-strong">Step {index + 1}</p>
                <p className="mt-2 text-base font-semibold text-surface-ink">{step}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-[2rem] bg-[#1f2f27] p-6 text-white shadow-[0_20px_60px_rgba(16,28,23,0.28)] sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/62">Starter options</p>
          <div className="mt-5 space-y-4">
            {overview.plans.map((plan) => (
              <div key={plan.id} className="rounded-[1.3rem] bg-white/8 p-4">
                <p className="text-lg font-semibold">{plan.name}</p>
                <p className="mt-1 text-sm text-white/70">{plan.cadence} membership</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PlatformShell>
  );
}