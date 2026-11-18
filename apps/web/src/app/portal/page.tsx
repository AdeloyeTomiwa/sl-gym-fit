import { PlatformShell } from "@/components/platform-shell";
import { formatNaira, getBranchName, getPlatformOverview, getPlanName } from "@/lib/platform-data";

export default function PortalPage() {
  const overview = getPlatformOverview();
  const member = overview.members[0];
  const memberRenewals = overview.renewals.filter((renewal) => renewal.memberId === member.id);
  const memberGuestPasses = overview.guestPasses.filter((guestPass) => guestPass.memberId === member.id);

  return (
    <PlatformShell
      eyebrow="Member portal"
      title="Self-service membership, renewals, guest passes, and freezes"
      description="A member-facing workspace for registration, renewals, visit management, class bookings, and plan visibility."
    >
      <section className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">Profile snapshot</p>
          <h2 className="font-heading mt-3 text-3xl font-semibold text-surface-ink">{member.fullName}</h2>
          <p className="mt-2 text-base text-surface-ink/70">{member.email} • {member.phone}</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-[1.3rem] bg-surface-strong p-4">
              <p className="text-sm text-surface-ink/65">Home branch</p>
              <p className="mt-2 text-lg font-semibold text-surface-ink">{getBranchName(member.homeBranchId)}</p>
            </div>
            <div className="rounded-[1.3rem] bg-surface-strong p-4">
              <p className="text-sm text-surface-ink/65">Current plan</p>
              <p className="mt-2 text-lg font-semibold text-surface-ink">{getPlanName(member.planId)}</p>
            </div>
            <div className="rounded-[1.3rem] bg-surface-strong p-4">
              <p className="text-sm text-surface-ink/65">Status</p>
              <p className="mt-2 text-lg font-semibold capitalize text-surface-ink">{member.status}</p>
            </div>
            <div className="rounded-[1.3rem] bg-surface-strong p-4">
              <p className="text-sm text-surface-ink/65">Check-ins this month</p>
              <p className="mt-2 text-lg font-semibold text-surface-ink">{member.checkInsThisMonth}</p>
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] bg-[#1f2f27] p-6 text-white shadow-[0_20px_60px_rgba(16,28,23,0.28)] sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/60">Renewals and visits</p>
          <div className="mt-5 space-y-4">
            {memberRenewals.map((renewal) => (
              <div key={renewal.id} className="rounded-[1.3rem] bg-white/8 p-4">
                <p className="text-sm text-white/66">Next renewal</p>
                <p className="mt-2 text-2xl font-semibold">{formatNaira(renewal.amountNgn)}</p>
                <p className="mt-1 text-sm text-white/66">Due {new Date(renewal.dueDate).toLocaleDateString("en-NG")} • {renewal.status}</p>
              </div>
            ))}
            {memberGuestPasses.map((guestPass) => (
              <div key={guestPass.id} className="rounded-[1.3rem] bg-white/8 p-4">
                <p className="text-sm text-white/66">Guest pass</p>
                <p className="mt-2 text-xl font-semibold">{guestPass.guestName}</p>
                <p className="mt-1 text-sm text-white/66">{new Date(guestPass.visitDate).toLocaleDateString("en-NG")} • {guestPass.status}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PlatformShell>
  );
}