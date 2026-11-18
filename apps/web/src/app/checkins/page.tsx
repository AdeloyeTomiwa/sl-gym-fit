import { PlatformShell } from "@/components/platform-shell";
import { getPlatformOverview } from "@/lib/platform-data";

export default function CheckinsPage() {
  const overview = getPlatformOverview();

  return (
    <PlatformShell
      eyebrow="Attendance"
      title="Check-in and attendance monitoring"
      description="Surface member visit activity, front-desk throughput, and attendance momentum for operators managing busy gym floors."
    >
      <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {overview.members.map((member) => (
          <article key={member.id} className="glass-panel rounded-[2rem] p-6">
            <h2 className="text-xl font-semibold text-surface-ink">{member.fullName}</h2>
            <p className="mt-2 text-sm text-surface-ink/66">{member.status} member</p>
            <p className="mt-5 text-4xl font-semibold text-surface-ink">{member.checkInsThisMonth}</p>
            <p className="mt-1 text-sm text-surface-ink/66">check-ins this month</p>
          </article>
        ))}
      </section>
    </PlatformShell>
  );
}