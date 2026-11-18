import { PlatformShell } from "@/components/platform-shell";
import { formatNaira, getMemberName, getPlatformOverview } from "@/lib/platform-data";

export default function PaymentsPage() {
  const overview = getPlatformOverview();

  return (
    <PlatformShell
      eyebrow="Payments"
      title="Online and front-desk payment operations"
      description="Track paid, pending, and failed collections across card, transfer, cash, and corporate billing channels."
    >
      <section className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {overview.payments.map((payment) => (
          <article key={payment.id} className="glass-panel rounded-[2rem] p-6">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">{payment.method}</p>
            <p className="mt-3 text-3xl font-semibold text-surface-ink">{formatNaira(payment.amountNgn)}</p>
            <p className="mt-2 text-base font-semibold text-surface-ink">{getMemberName(payment.memberId)}</p>
            <p className="mt-1 text-sm text-surface-ink/66">{payment.status} • {new Date(payment.date).toLocaleDateString("en-NG")}</p>
          </article>
        ))}
      </section>
    </PlatformShell>
  );
}