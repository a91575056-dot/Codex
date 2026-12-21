import { FinTrackMark } from "@/components/fintrack-mark";
import { ThemeControl } from "@/components/theme-control";
import Link from "next/link";
export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="auth-shell">
      <div className="auth-brand-row">
        <Link className="brand" href="/">
          <FinTrackMark /> FinTrack
        </Link>
        <ThemeControl />
      </div>
      {children}
    </main>
  );
}
