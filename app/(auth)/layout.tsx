import Link from "next/link";
import { Logo } from "@/components/brand-mark";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12">
      <Link href="/" className="mb-8">
        <Logo />
      </Link>
      <div className="w-full max-w-md rounded-[1.75rem] border border-line/80 bg-surface p-8 shadow-[var(--shadow-card)] sm:p-10">
        {children}
      </div>
    </main>
  );
}
