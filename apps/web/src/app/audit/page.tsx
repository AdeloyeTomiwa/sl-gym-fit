import { PlatformShell } from "@/components/platform-shell";
import { getPlatformOverview } from "@/lib/platform-data";

export default function AuditPage() {
  const overview = getPlatformOverview();

  return (
    <PlatformShell
      eyebrow="Audit and RBAC"
      title="Operational traceability and role-based controls"
      description="Expose admin accountability, critical events, and the role privileges that govern branch and finance actions."
    >
      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">Audit log</p>
          <div className="mt-5 space-y-4">
            {overview.auditLogs.map((entry) => (
              <article key={entry.id} className="rounded-[1.4rem] border border-line bg-surface-strong p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-surface-ink">{entry.event}</h2>
                    <p className="text-sm text-surface-ink/66">{entry.actor} • {entry.role}</p>
                  </div>
                  <p className="text-sm text-surface-ink/66">{new Date(entry.timestamp).toLocaleString("en-NG")}</p>
                </div>
                <p className="mt-3 text-sm text-surface-ink/78">{entry.context}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">Role access model</p>
          <div className="mt-5 space-y-4">
            {overview.roles.map((role) => (
              <article key={role.role} className="rounded-[1.4rem] border border-line bg-surface-strong p-4">
                <h2 className="text-lg font-semibold text-surface-ink">{role.role}</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {role.privileges.map((privilege) => (
                    <span key={privilege} className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-strong">
                      {privilege}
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