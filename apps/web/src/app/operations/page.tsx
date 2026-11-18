import { PlatformShell } from "@/components/platform-shell";
import { getBranchName, getMemberName, getPlatformOverview } from "@/lib/platform-data";

export default function OperationsPage() {
  const overview = getPlatformOverview();

  return (
    <PlatformShell
      eyebrow="Operations"
      title="Front-desk check-ins, freezes, guest passes, and notifications"
      description="The operating layer for day-to-day gym workflows across access, attendance, exceptions, and member communication."
    >
      <section className="grid gap-6 xl:grid-cols-3">
        <div className="glass-panel rounded-[2rem] p-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">Guest passes</p>
          <div className="mt-5 space-y-3">
            {overview.guestPasses.map((guestPass) => (
              <article key={guestPass.id} className="rounded-[1.2rem] border border-line bg-surface-strong p-4">
                <h2 className="font-semibold text-surface-ink">{guestPass.guestName}</h2>
                <p className="mt-1 text-sm text-surface-ink/66">Host: {getMemberName(guestPass.memberId)}</p>
                <p className="mt-1 text-sm text-surface-ink/66">{getBranchName(guestPass.branchId)} • {guestPass.status}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-[2rem] p-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">Freeze requests</p>
          <div className="mt-5 space-y-3">
            {overview.freezes.map((freeze) => (
              <article key={freeze.id} className="rounded-[1.2rem] border border-line bg-surface-strong p-4">
                <h2 className="font-semibold text-surface-ink">{getMemberName(freeze.memberId)}</h2>
                <p className="mt-1 text-sm text-surface-ink/66">{freeze.reason}</p>
                <p className="mt-1 text-sm text-surface-ink/66">{freeze.startDate} to {freeze.endDate} • {freeze.status}</p>
              </article>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-[2rem] p-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">Notifications</p>
          <div className="mt-5 space-y-3">
            {overview.notifications.map((notification) => (
              <article key={notification.id} className="rounded-[1.2rem] border border-line bg-surface-strong p-4">
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-semibold uppercase tracking-[0.15em] text-surface-ink">{notification.channel}</h2>
                  <span className="text-sm text-surface-ink/66">{notification.status}</span>
                </div>
                <p className="mt-2 text-sm text-surface-ink/80">{notification.purpose}</p>
                <p className="mt-1 text-sm text-surface-ink/66">{notification.recipient}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PlatformShell>
  );
}