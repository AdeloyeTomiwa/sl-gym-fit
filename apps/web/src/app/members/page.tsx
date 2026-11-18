import { PlatformShell } from "@/components/platform-shell";
import { getBranchName, getPlanName, getPlatformOverview } from "@/lib/platform-data";

const statusClass: Record<string, string> = {
  active: "bg-[#dff4ea] text-[#0f7b54]",
  pending: "bg-[#fff0d9] text-[#8a5a10]",
  frozen: "bg-[#dce7f7] text-[#34568f]",
  expired: "bg-[#f5dddd] text-[#8b2d2d]",
};

export default function MembersPage() {
  const overview = getPlatformOverview();

  return (
    <PlatformShell
      eyebrow="Membership"
      title="Member roster and renewal readiness"
      description="Front-desk and membership teams can monitor onboarding, plan mix, renewal dates, and branch ownership from one roster."
    >
      <section className="glass-panel overflow-hidden rounded-[2rem]">
        <div className="grid gap-px bg-line sm:grid-cols-4">
          <div className="bg-surface-strong p-5">
            <p className="text-sm text-surface-ink/65">Active</p>
            <p className="mt-2 text-3xl font-semibold text-surface-ink">{overview.memberSnapshot.active}</p>
          </div>
          <div className="bg-surface-strong p-5">
            <p className="text-sm text-surface-ink/65">Pending onboarding</p>
            <p className="mt-2 text-3xl font-semibold text-surface-ink">{overview.memberSnapshot.pendingOnboarding}</p>
          </div>
          <div className="bg-surface-strong p-5">
            <p className="text-sm text-surface-ink/65">Expiring this week</p>
            <p className="mt-2 text-3xl font-semibold text-surface-ink">{overview.memberSnapshot.expiringThisWeek}</p>
          </div>
          <div className="bg-surface-strong p-5">
            <p className="text-sm text-surface-ink/65">Suspended</p>
            <p className="mt-2 text-3xl font-semibold text-surface-ink">{overview.memberSnapshot.suspended}</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full border-separate border-spacing-0">
            <thead>
              <tr className="bg-[#f8f2e8] text-left text-sm text-surface-ink/70">
                <th className="px-5 py-4 font-medium">Member</th>
                <th className="px-5 py-4 font-medium">Branch</th>
                <th className="px-5 py-4 font-medium">Plan</th>
                <th className="px-5 py-4 font-medium">Status</th>
                <th className="px-5 py-4 font-medium">Renewal</th>
                <th className="px-5 py-4 font-medium">Payment method</th>
              </tr>
            </thead>
            <tbody>
              {overview.members.map((member) => (
                <tr key={member.id} className="border-t border-line bg-surface-strong text-sm text-surface-ink">
                  <td className="px-5 py-4 align-top">
                    <p className="font-semibold">{member.fullName}</p>
                    <p className="mt-1 text-surface-ink/65">{member.phone}</p>
                  </td>
                  <td className="px-5 py-4">{getBranchName(member.homeBranchId)}</td>
                  <td className="px-5 py-4">{getPlanName(member.planId)}</td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] ${statusClass[member.status]}`}>
                      {member.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">{new Date(member.renewalDate).toLocaleDateString("en-NG")}</td>
                  <td className="px-5 py-4 capitalize">{member.paymentMethod}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </PlatformShell>
  );
}