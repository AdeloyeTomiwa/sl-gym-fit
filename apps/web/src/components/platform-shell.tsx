import Link from "next/link";
import { ReactNode } from "react";

const navigation = [
  { href: "/dashboard", label: "Overview" },
  { href: "/register", label: "Register" },
  { href: "/plans", label: "Plans" },
  { href: "/classes", label: "Classes" },
  { href: "/trainers", label: "Trainers" },
  { href: "/members", label: "Members" },
  { href: "/portal", label: "Member Portal" },
  { href: "/branches", label: "Branches" },
  { href: "/billing", label: "Billing" },
  { href: "/payments", label: "Payments" },
  { href: "/checkins", label: "Check-ins" },
  { href: "/operations", label: "Operations" },
  { href: "/reports", label: "Reports" },
  { href: "/audit", label: "Audit" },
];

export function PlatformShell({
  children,
  title,
  eyebrow,
  description,
}: {
  children: ReactNode;
  title: string;
  eyebrow: string;
  description: string;
}) {
  return (
    <main className="shell flex-1">
      <section className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-8 sm:px-10 lg:px-12">
        <header className="glass-panel rounded-[2rem] p-5 sm:p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-3">
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-accent-strong">{eyebrow}</p>
              <div>
                <h1 className="font-heading text-3xl font-semibold tracking-tight text-surface-ink sm:text-4xl">
                  {title}
                </h1>
                <p className="mt-2 max-w-2xl text-base leading-7 text-surface-ink/76">{description}</p>
              </div>
            </div>
            <nav className="flex flex-wrap gap-3">
              {navigation.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-full border border-line bg-surface-strong px-4 py-2 text-sm font-semibold text-surface-ink transition-colors hover:bg-white"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>
        {children}
      </section>
    </main>
  );
}