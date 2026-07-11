import { cn } from "@/lib/utils";
import { brand } from "@/lib/brand";

/** The botanical sprig emblem from the moodboard. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={cn("size-8 text-gold-500", className)}
    >
      <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M24 41V19" />
        <path d="M24 27c-3.4 0-6.6-1.7-8.4-4.6C13.6 19.2 13 15.6 13 12c3.6 0 7.2.6 10.1 2.4 2.9 1.8 4.6 5 4.6 8.4" />
        <path d="M24 24c0-3.4 1.7-6.6 4.6-8.4C31.5 13.8 35.1 13 38.7 13c0 3.6-.6 7.2-2.4 10.1-1.8 2.9-5 4.6-8.4 4.6" />
        <path d="M24 19c-2.5-1.2-4.2-3.7-4.2-6.6 0-.9.2-1.8.5-2.6.8.4 1.5 1 2.1 1.7M24 19c2.5-1.2 4.2-3.7 4.2-6.6 0-.9-.2-1.8-.5-2.6-.8.4-1.5 1-2.1 1.7" />
      </g>
      <circle cx="24" cy="7.5" r="2.1" fill="currentColor" />
    </svg>
  );
}

/** Full logo lockup: emblem + wordmark. */
export function Logo({
  className,
  showMark = true,
}: {
  className?: string;
  showMark?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      {showMark && <BrandMark className="size-7" />}
      <span className="font-serif text-xl leading-none text-ink">{brand.shortName}</span>
    </span>
  );
}
