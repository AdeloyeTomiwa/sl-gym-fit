export default function Home() {
  const metrics = [
    { label: "Active members", value: "2,480+" },
    { label: "Lagos branches", value: "12" },
    { label: "Automated renewals", value: "96%" },
    { label: "Staff response time", value: "4 min" },
  ];

  const operations = [
    "Membership onboarding with Nigerian phone and emergency-contact data",
    "Plan pricing in naira with daily, monthly, quarterly, and corporate billing",
    "Front-desk check-ins, attendance heatmaps, and trainer assignment workflows",
    "Role-based dashboards for owners, operations managers, finance, and coaches",
  ];

  const modules = [
    {
      title: "Membership lifecycle",
      description:
        "Convert walk-ins to paying members, track freezes, renewals, waivers, and retention risks from a single operating view.",
    },
    {
      title: "Payments and collections",
      description:
        "Manage cash, transfer, and card collections in naira with invoice states, reconciliation status, and failed-renewal follow-up.",
    },
    {
      title: "Branch operations",
      description:
        "Monitor turnstile activity, class capacity, trainer schedules, equipment incidents, and SLA breaches per location.",
    },
    {
      title: "Classes and bookings",
      description:
        "Run class schedules, coach assignments, booking caps, waitlists, and attendance workflows with clear branch-level visibility.",
    },
    {
      title: "Member portal",
      description:
        "Let members manage plans, renewals, guest passes, class access, and support requests without front-desk friction.",
    },
    {
      title: "Audit and role control",
      description:
        "Track finance decisions, access changes, and operational actions with accountability built into the admin experience.",
    },
  ];

  return (
    <main className="shell flex-1">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-6 py-8 sm:px-10 lg:px-12">
        <div className="glass-panel flex flex-col gap-10 overflow-hidden rounded-[2rem] p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-3xl space-y-6">
              <div className="inline-flex items-center rounded-full border border-line bg-surface-strong px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-surface-ink">
                SL Gym Platform • Nigeria-first operations stack
              </div>
              <div className="space-y-4">
                <h1 className="font-heading text-5xl font-semibold leading-none tracking-tight text-surface-ink sm:text-6xl lg:text-7xl">
                  Run memberships, branches, billing, and gym-floor operations from one command center.
                </h1>
                <p className="max-w-2xl text-lg leading-8 text-surface-ink/78 sm:text-xl">
                  Built for modern gym operators managing member growth, check-ins, collections, trainer workflows, and branch performance across Nigeria.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <a
                  className="inline-flex items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition-transform duration-200 hover:-translate-y-0.5 hover:bg-accent-strong"
                  href="#modules"
                >
                  Explore platform modules
                </a>
                <a
                  className="inline-flex items-center justify-center rounded-full border border-line bg-surface-strong px-6 py-3 text-sm font-semibold text-surface-ink transition-colors duration-200 hover:bg-white"
                  href="/portal"
                >
                  Open member portal
                </a>
              </div>
            </div>

            <aside className="w-full max-w-md rounded-[1.75rem] border border-line bg-[#1f2f27] p-5 text-white shadow-[0_20px_60px_rgba(16,28,23,0.28)]">
              <div className="mb-6 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-[0.28em] text-white/55">Operations pulse</p>
                  <h2 className="font-heading mt-2 text-2xl font-semibold">Today at a glance</h2>
                </div>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/75">
                  Live sync
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {metrics.map((metric) => (
                  <div key={metric.label} className="rounded-2xl border border-white/10 bg-white/6 p-4">
                    <p className="text-sm text-white/68">{metric.label}</p>
                    <p className="mt-2 text-3xl font-semibold">{metric.value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 rounded-2xl bg-white/8 p-4">
                <p className="text-sm text-white/68">Collections snapshot</p>
                <div className="mt-3 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-4xl font-semibold">N18.4M</p>
                    <p className="mt-1 text-sm text-white/68">MTD revenue processed</p>
                  </div>
                  <div className="rounded-full bg-[#ef6a2e] px-3 py-1 text-xs font-semibold text-white">
                    +14.2%
                  </div>
                </div>
              </div>
            </aside>
          </div>

          <div className="grid gap-4 border-t border-line pt-6 md:grid-cols-4">
            {metrics.map((metric) => (
              <div key={metric.label} className="rounded-[1.5rem] bg-surface-strong p-4">
                <p className="text-sm text-surface-ink/70">{metric.label}</p>
                <p className="mt-2 text-2xl font-semibold text-surface-ink">{metric.value}</p>
              </div>
            ))}
          </div>
        </div>

        <section id="operations" className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent-strong">
              Why this platform exists
            </p>
            <h2 className="font-heading mt-4 text-3xl font-semibold tracking-tight text-surface-ink sm:text-4xl">
              Nigerian gym operators need software that matches the way branches, staff, and payments actually work.
            </h2>
            <div className="mt-6 grid gap-4">
              {operations.map((item) => (
                <div key={item} className="rounded-[1.5rem] border border-line bg-surface-strong p-4 text-base leading-7 text-surface-ink/80">
                  {item}
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] bg-[#ef6a2e] p-6 text-white shadow-[0_24px_70px_rgba(194,75,23,0.24)] sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-white/70">Operational fit</p>
            <h2 className="font-heading mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              Designed for front desk, finance, trainers, and owners at the same time.
            </h2>
            <div className="mt-8 space-y-4">
              <div className="rounded-[1.5rem] bg-white/12 p-4">
                <p className="text-sm text-white/70">Payment methods</p>
                <p className="mt-2 text-xl font-semibold">Cash, bank transfer, card, corporate invoicing</p>
              </div>
              <div className="rounded-[1.5rem] bg-white/12 p-4">
                <p className="text-sm text-white/70">Member support</p>
                <p className="mt-2 text-xl font-semibold">Freeze requests, dependent accounts, waivers, and attendance alerts</p>
              </div>
              <div className="rounded-[1.5rem] bg-white/12 p-4">
                <p className="text-sm text-white/70">Branch scale</p>
                <p className="mt-2 text-xl font-semibold">Single location and multi-branch setups with centralized reporting</p>
              </div>
            </div>
          </div>
        </section>

        <section id="modules" className="grid gap-6 lg:grid-cols-3">
          {modules.map((module) => (
            <article key={module.title} className="glass-panel rounded-[2rem] p-6 sm:p-8">
              <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent-strong">Core module</p>
              <h2 className="font-heading mt-4 text-2xl font-semibold tracking-tight text-surface-ink">
                {module.title}
              </h2>
              <p className="mt-4 text-base leading-7 text-surface-ink/78">{module.description}</p>
            </article>
          ))}
        </section>

        <section className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-accent-strong">Built for serious operators</p>
            <h2 className="font-heading mt-4 text-3xl font-semibold tracking-tight text-surface-ink sm:text-4xl">
              Public website, member experience, branch operations, and finance controls in one product system.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-surface-ink/78">
              The platform covers online registration, plan sales, payments, class booking, trainer-led services, branch reporting, operational exceptions, audit logging, and role-aware admin actions.
            </p>
          </div>

          <div className="rounded-[2rem] bg-[#1f2f27] p-6 text-white shadow-[0_20px_60px_rgba(16,28,23,0.28)] sm:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-white/62">Feature map</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                "Public website",
                "Online registration",
                "Membership plans",
                "Online payments",
                "Member portal",
                "Branch management",
                "Classes and booking",
                "Attendance and check-in",
                "Trainer services",
                "Guest passes",
                "Freezes and renewals",
                "Audit and RBAC",
              ].map((item) => (
                <div key={item} className="rounded-[1.25rem] bg-white/8 px-4 py-3 text-sm font-medium text-white/82">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
