import Link from "next/link";
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  FileText,
  History,
  PieChart,
  Settings2,
  Target,
  Wallet,
} from "lucide-react";

const icons = {
  wallet: Wallet,
  history: History,
  goals: Target,
  analytics: ChartNoAxesCombined,
  reports: FileText,
  settings: Settings2,
  holdings: PieChart,
};
export function SectionFigure({
  kind,
  label,
  value,
  note,
  children,
}: {
  kind: keyof typeof icons;
  label: string;
  value: React.ReactNode;
  note?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const Icon = icons[kind];
  return (
    <section className={`orbit-figure orbit-figure-${kind}`} aria-label={label}>
      <div className="orbit-figure-main">
        <p>
          <Icon size={16} aria-hidden="true" /> {label}
        </p>
        <strong>{value}</strong>
        {note && <small>{note}</small>}
      </div>
      {children}
    </section>
  );
}

export function InsightsTabs({
  active,
  prefix = "",
}: {
  active: "analytics" | "reports";
  prefix?: string;
}) {
  return (
    <nav className="orbit-segments" aria-label="Perspective financiare">
      <Link
        aria-current={active === "analytics" ? "page" : undefined}
        href={prefix + "/analytics"}
      >
        <ChartNoAxesCombined size={16} aria-hidden="true" /> Analize
      </Link>
      <Link
        aria-current={active === "reports" ? "page" : undefined}
        href={prefix + "/reports"}
      >
        <FileText size={16} aria-hidden="true" /> Rapoarte
      </Link>
    </nav>
  );
}

export function JumpLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link className="orbit-figure-link" href={href}>
      {children}
      <ArrowUpRight size={15} aria-hidden="true" />
    </Link>
  );
}
