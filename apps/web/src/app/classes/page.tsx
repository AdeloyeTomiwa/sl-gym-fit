import { PlatformShell } from "@/components/platform-shell";
import { getBranchName, getPlatformOverview, getTrainerName } from "@/lib/platform-data";

export default function ClassesPage() {
  const overview = getPlatformOverview();

  return (
    <PlatformShell
      eyebrow="Classes and bookings"
      title="Class programming, booking pressure, and coach allocation"
      description="Showcase live class demand, coach assignment, and booking capacity across locations for both member experience and operations control."
    >
      <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">Class schedule</p>
          <div className="mt-5 space-y-4">
            {overview.classes.map((item) => (
              <article key={item.id} className="rounded-[1.4rem] border border-line bg-surface-strong p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-surface-ink">{item.name}</h2>
                    <p className="mt-1 text-sm text-surface-ink/66">
                      {getBranchName(item.branchId)} • {getTrainerName(item.coachId)} • {item.durationMinutes} mins
                    </p>
                  </div>
                  <span className="rounded-full bg-[#1f2f27] px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-white">
                    {item.level}
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div>
                    <p className="text-sm text-surface-ink/65">Start</p>
                    <p className="font-semibold text-surface-ink">{new Date(item.startTime).toLocaleString("en-NG")}</p>
                  </div>
                  <div>
                    <p className="text-sm text-surface-ink/65">Booked</p>
                    <p className="font-semibold text-surface-ink">{item.booked}/{item.capacity}</p>
                  </div>
                  <div>
                    <p className="text-sm text-surface-ink/65">Availability</p>
                    <p className="font-semibold text-surface-ink">{item.capacity - item.booked} seats left</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent-strong">Booking stream</p>
          <div className="mt-5 space-y-3">
            {overview.classBookings.map((booking) => (
              <article key={booking.id} className="rounded-[1.2rem] border border-line bg-surface-strong p-4">
                <p className="text-sm text-surface-ink/66">Class booking</p>
                <p className="mt-2 text-base font-semibold text-surface-ink">{booking.status}</p>
                <p className="mt-1 text-sm text-surface-ink/66">Class: {booking.classId} • Member: {booking.memberId}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PlatformShell>
  );
}