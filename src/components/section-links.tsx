import Link from "next/link";
import {
  ArrowUpRight,
  CalendarClock,
  ChartNoAxesCombined,
  FileText,
  HandCoins,
  Repeat2,
  Upload,
  Wallet,
  Smartphone,
  ShieldCheck,
} from "lucide-react";

const icons = {
  upload: Upload,
  transfer: Repeat2,
  recurring: CalendarClock,
  debt: HandCoins,
  reports: FileText,
  analytics: ChartNoAxesCombined,
  budgets: Wallet,
  device: Smartphone,
  security: ShieldCheck,
};
export type SectionLink = {
  href: string;
  title: string;
  caption: string;
  icon: keyof typeof icons;
};
export function SectionLinks({
  label,
  links,
}: {
  label: string;
  links: SectionLink[];
}) {
  return (
    <nav className="ft-section-links" aria-label={label}>
      {links.map(({ href, title, caption, icon }) => {
        const Icon = icons[icon];
        return (
          <Link href={href} key={href}>
            <span className="ft-link-icon">
              <Icon size={18} aria-hidden="true" />
            </span>
            <span>
              <strong>{title}</strong>
              <small>{caption}</small>
            </span>
            <ArrowUpRight
              size={14}
              className="ft-link-arrow"
              aria-hidden="true"
            />
          </Link>
        );
      })}
    </nav>
  );
}
