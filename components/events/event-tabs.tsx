"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function EventTabs({
  eventId,
  labels,
}: {
  eventId: string;
  labels: { overview: string; guests: string; rsvps: string; costs: string; checkin: string };
}) {
  const pathname = usePathname();
  const base = `/dashboard/events/${eventId}`;

  const tabs = [
    { href: base, label: labels.overview, exact: true },
    { href: `${base}/guests`, label: labels.guests, exact: false },
    { href: `${base}/rsvps`, label: labels.rsvps, exact: false },
    { href: `${base}/check-in`, label: labels.checkin, exact: false },
    { href: `${base}/costs`, label: labels.costs, exact: false },
  ];

  return (
    <nav className="mt-4 flex gap-1 overflow-x-auto rounded-pill border border-line bg-sand/40 p-1">
      {tabs.map((tab) => {
        const active = tab.exact ? pathname === tab.href : pathname.startsWith(tab.href);
        return (
          <Link
            key={tab.href}
            href={tab.href as "/dashboard"}
            className={cn(
              "whitespace-nowrap rounded-pill px-4 py-2 text-sm font-medium transition-colors",
              active ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
