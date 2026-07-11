import { Logo } from "@/components/brand-mark";
import { Container } from "@/components/ui/container";
import { brand } from "@/lib/brand";
import type { Dictionary } from "@/lib/i18n";

export function SiteFooter({ dict }: { dict: Dictionary }) {
  const year = 2026;
  const f = dict.footer;

  const columns = [
    {
      title: f.product,
      links: [
        { href: "#packages", label: f.links.packages },
        { href: "#how-it-works", label: f.links.howItWorks },
        { href: "/login", label: f.links.login },
      ],
    },
    {
      title: f.company,
      links: [{ href: "/contact", label: f.links.contact }],
    },
    {
      title: f.legal,
      links: [
        { href: "/privacy", label: f.links.privacy },
        { href: "/terms", label: f.links.terms },
        { href: "/content-policy", label: f.links.contentPolicy },
        { href: "/refund-policy", label: f.links.refundPolicy },
      ],
    },
  ];

  return (
    <footer className="border-t border-line/70 bg-surface/60">
      <Container className="py-14">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="max-w-xs">
            <Logo />
            <p className="mt-4 text-sm leading-relaxed text-muted">{f.tagline}</p>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h4 className="font-sans text-xs font-semibold uppercase tracking-widest text-muted">
                {col.title}
              </h4>
              <ul className="mt-4 space-y-2.5">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-sm text-ink-soft transition-colors hover:text-gold-600"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-line/70 pt-6 text-sm text-muted sm:flex-row sm:items-center">
          <p>
            © {year} {brand.name}. {f.rights}
          </p>
          <p className="text-2xs uppercase tracking-widest">{brand.domain}</p>
        </div>
      </Container>
    </footer>
  );
}
