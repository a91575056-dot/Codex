"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Repeat,
  Upload,
  PlusCircle,
  Target,
  FlaskConical,
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  ChartNoAxesCombined,
  ChartPie,
  FileText,
  Settings,
  ShieldCheck,
  ChevronRight,
  ArrowUpRight,
  Menu,
  X,
} from "lucide-react";
import { signOut } from "@/app/auth/actions";
import { Button } from "./ui/button";
import { ThemeControl } from "./theme-control";
import { Fragment } from "react";
import { FinTrackMark } from "./fintrack-mark";
import { PullToRefresh } from "./pull-to-refresh";
const links = [
  ["/", "Panou de control", LayoutDashboard, "General"],
  ["/transactions", "Tranzacții", ArrowLeftRight, "General"],
  ["/budgets", "Bugete", Wallet, "General"],
  ["/investments", "Investiții", ChartNoAxesCombined, "Planificare"],
  ["/goals", "Obiective", Target, "Planificare"],
  ["/debts", "Datorii și împrumuturi", Wallet, "Planificare"],
  ["/recurring", "Recurente", Repeat, "Planificare"],
  ["/transfers", "Transferuri", ArrowLeftRight, "Planificare"],
  ["/analytics", "Analize", ChartPie, "Perspective"],
  ["/reports", "Rapoarte", FileText, "Perspective"],
  ["/decision-lab", "Laborator de decizii", FlaskConical, "Perspective"],
  ["/quick-expense", "Cheltuială rapidă", PlusCircle, "Instrumente"],
  ["/import", "Import CSV", Upload, "Instrumente"],
  ["/iphone", "iPhone și scurtături", ShieldCheck, "Instrumente"],
  ["/settings", "Setări", Settings, "Instrumente"],
] as const;
export function Shell({
  children,
  demo = true,
  email,
  profileName,
  prefix = "",
}: {
  children: React.ReactNode;
  demo?: boolean;
  email?: string;
  profileName?: string;
  prefix?: string;
}) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const sidebar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const background = useRef<HTMLDivElement>(null);
  const bottomBar = useRef<HTMLElement>(null);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 640px)");
    let start: { x: number; y: number; time: number } | null = null;
    const begin = (event: TouchEvent) => {
      start = null;
      if (!media.matches || event.touches.length !== 1) return;
      const target = event.target as HTMLElement;
      if (
        target.closest(
          "input, textarea, select, [contenteditable], [data-no-swipe]",
        )
      )
        return;
      const touch = event.touches[0];
      // Leave the outermost edge to Safari's system back gesture.
      if (!open && (touch.clientX < 16 || touch.clientX > 40)) return;
      start = { x: touch.clientX, y: touch.clientY, time: Date.now() };
    };
    const end = (event: TouchEvent) => {
      if (!start || event.changedTouches.length !== 1) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - start.x;
      const dy = touch.clientY - start.y;
      if (
        Date.now() - start.time < 700 &&
        Math.abs(dx) > 70 &&
        Math.abs(dx) > Math.abs(dy) * 2
      ) {
        if (open && dx < 0) setOpen(false);
        if (!open && dx > 0) setOpen(true);
      }
      start = null;
    };
    const cancel = () => {
      start = null;
    };
    const resize = () => {
      if (!media.matches) setOpen(false);
    };
    document.addEventListener("touchstart", begin, { passive: true });
    document.addEventListener("touchend", end, { passive: true });
    document.addEventListener("touchcancel", cancel);
    media.addEventListener("change", resize);
    return () => {
      document.removeEventListener("touchstart", begin);
      document.removeEventListener("touchend", end);
      document.removeEventListener("touchcancel", cancel);
      media.removeEventListener("change", resize);
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const content = background.current;
    const tabs = bottomBar.current;
    const trigger = menuButton.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    if (content) content.inert = true;
    if (tabs) tabs.inert = true;
    sidebar.current?.querySelector<HTMLElement>("button")?.focus();
    const keyboard = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
      if (event.key !== "Tab") return;
      const items = Array.from(
        sidebar.current?.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled])",
        ) ?? [],
      ).filter((item) => item.getClientRects().length > 0);
      if (!items?.length) return;
      const first = items[0],
        last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", keyboard);
    return () => {
      document.body.style.overflow = previous;
      if (content) content.inert = false;
      if (tabs) tabs.inert = false;
      document.removeEventListener("keydown", keyboard);
      trigger?.focus({ preventScroll: true });
    };
  }, [open]);
  const home = prefix || "/";
  const transactions = `${prefix}/transactions`;
  const activeSection =
    path.replace(/^\/demo(?=\/|$)/, "").split("/")[1] || "home";
  const dockRoutes = [
    home,
    transactions,
    prefix + "/budgets",
    prefix + "/goals",
  ];
  const dockIndex = dockRoutes.indexOf(path);
  const activeDock = open || dockIndex < 0 ? 4 : dockIndex;
  return (
    <>
      <PullToRefresh disabled={open} />
      <a className="skip-link" href="#main">
        Sari la conținut
      </a>
      <div className="mobile-bar">
        <Link href={prefix || "/"} className="brand">
          <FinTrackMark /> FinTrack
        </Link>
        <div className="mobile-bar-actions">
          <Link
            className="orbit-mobile-capture"
            href={demo ? transactions : "/quick-expense"}
            aria-label={
              demo ? "Vezi tranzacțiile demonstrative" : "Cheltuială rapidă"
            }
          >
            <PlusCircle size={22} />
          </Link>
          <Button
            ref={menuButton}
            variant="outline"
            size="icon"
            aria-label={open ? "Închide meniul" : "Deschide meniul"}
            aria-expanded={open}
            aria-controls="sidebar"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>
      {open && (
        <button
          className="overlay"
          aria-label="Închide meniul"
          onClick={() => setOpen(false)}
        />
      )}
      <aside
        ref={sidebar}
        id="sidebar"
        className={`sidebar ${open ? "open" : ""}`}
        role={open ? "dialog" : undefined}
        aria-modal={open || undefined}
        aria-label="Meniul FinTrack"
      >
        <button
          className="drawer-close"
          aria-label="Închide meniul"
          onClick={() => setOpen(false)}
        >
          <X size={20} />
        </button>
        <Link href={prefix || "/"} className="brand">
          <FinTrackMark />
          FinTrack
        </Link>
        <p className="gesture-hint">Glisează spre stânga pentru a închide</p>
        <div className="orbit-drawer-theme">
          <span>Aspect</span>
          <ThemeControl />
        </div>
        <nav aria-label="Navigare principală">
          {links.map(([href, label, Icon, group], index) => (
            <Fragment key={href}>
              {(index === 0 || group !== links[index - 1][3]) && (
                <p className="nav-label">{group}</p>
              )}
              <Link
                key={href}
                href={
                  [
                    "/quick-expense",
                    "/transfers",
                    "/debts",
                    "/recurring",
                    "/import",
                    "/iphone",
                  ].includes(href)
                    ? href
                    : prefix + (href === "/" ? "" : href) || "/"
                }
                aria-current={
                  path ===
                  ([
                    "/quick-expense",
                    "/transfers",
                    "/debts",
                    "/recurring",
                    "/import",
                    "/iphone",
                  ].includes(href)
                    ? href
                    : prefix + (href === "/" ? "" : href) || "/")
                    ? "page"
                    : undefined
                }
                onClick={(event) => {
                  if (
                    href === "/" &&
                    !event.ctrlKey &&
                    !event.metaKey &&
                    !event.shiftKey &&
                    !event.altKey
                  ) {
                    event.preventDefault();
                    if (
                      window.location.pathname === home &&
                      !window.location.search &&
                      !window.location.hash
                    ) {
                      window.history.scrollRestoration = "manual";
                      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
                      window.location.reload();
                    } else window.location.assign(home);
                  } else setOpen(false);
                }}
                className={`nav-link ${path === (["/quick-expense", "/transfers", "/debts", "/recurring", "/import", "/iphone"].includes(href) ? href : prefix + (href === "/" ? "" : href) || "/") ? "active" : ""}`}
              >
                <Icon size={19} />
                {label}
                {path ===
                  ([
                    "/quick-expense",
                    "/transfers",
                    "/debts",
                    "/recurring",
                    "/import",
                    "/iphone",
                  ].includes(href)
                    ? href
                    : prefix + (href === "/" ? "" : href) || "/") && (
                  <span className="active-dot" />
                )}
              </Link>
            </Fragment>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="demo-note">
            <ShieldCheck size={23} />
            <strong>
              {demo ? "Un spațiu de explorare" : "Spațiul tău personal"}
            </strong>
            <p>
              {demo
                ? "Descoperă FinTrack cu date fictive, fără conturi conectate."
                : "Tranzacțiile tale sunt salvate în contul autentificat."}
            </p>
            <Link href={prefix + "/settings"}>
              {demo ? "Despre modul demo" : "Despre cont"}{" "}
              <ArrowUpRight size={14} />
            </Link>
          </div>
          <div className="profile">
            <span className="avatar">
              {demo
                ? "AD"
                : (profileName || "Cont personal")
                    .split(" ")
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join("")
                    .toUpperCase()}
            </span>
            <div>
              <strong>
                {demo ? "Alex Demo" : profileName || "Cont personal"}
              </strong>
              <small className="profile-email">
                {demo ? "Cont demonstrativ" : email}
              </small>
            </div>
            <i />
          </div>
          {!demo && (
            <div className="fin-mobile-account">
              <Link href="/demo">Explorează demo</Link>
              <form action={signOut}>
                <Button variant="outline">Deconectare</Button>
              </form>
            </div>
          )}
        </div>
      </aside>
      <div ref={background} className="main-shell">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Spațiul {demo ? "demonstrativ" : "personal"}</span>
            <ChevronRight size={14} />
            <strong>
              {links.find(
                ([href]) =>
                  path === (prefix + (href === "/" ? "" : href) || "/") ||
                  path === href,
              )?.[1] || "FinTrack"}
            </strong>
          </div>
          <div className="topbar-actions">
            <span className="demo-pill">
              <i /> {demo ? "Mod demonstrativ" : "Cont autentificat"}
            </span>
            <ThemeControl />
            {!demo && (
              <div className="session-bar">
                <Link href="/demo">Explorează DEMO separat</Link>
                <form action={signOut}>
                  <Button variant="outline">Deconectare</Button>
                </form>
              </div>
            )}
          </div>
        </header>
        <main id="main" data-fin-section={activeSection} tabIndex={-1}>
          {children}
        </main>
        <footer>
          FinTrack © 2026
          <span>
            Proiect de licență ·{" "}
            {demo ? "Toate datele sunt fictive" : "Date personale"}
          </span>
        </footer>
      </div>
      <nav
        ref={bottomBar}
        className="mobile-tabs ft-mobile-dock"
        data-active-tab={activeDock}
        aria-label="Acces rapid"
      >
        <a
          href={home}
          aria-current={path === home ? "page" : undefined}
          onClick={(event) => {
            if (
              event.ctrlKey ||
              event.metaKey ||
              event.shiftKey ||
              event.altKey
            )
              return;
            event.preventDefault();
            if (
              window.location.pathname === home &&
              !window.location.search &&
              !window.location.hash
            ) {
              window.history.scrollRestoration = "manual";
              window.scrollTo({ top: 0, left: 0, behavior: "instant" });
              window.location.reload();
            } else window.location.assign(home);
          }}
        >
          <span className="ft-dock-icon">
            <LayoutDashboard size={19} aria-hidden="true" />
          </span>
          <span className="ft-dock-label">Panou</span>
        </a>
        <Link
          href={transactions}
          aria-current={path === transactions ? "page" : undefined}
        >
          <span className="ft-dock-icon">
            <ArrowLeftRight size={19} aria-hidden="true" />
          </span>
          <span className="ft-dock-label">Tranzacții</span>
        </Link>
        <Link
          href={prefix + "/budgets"}
          aria-current={path === prefix + "/budgets" ? "page" : undefined}
        >
          <span className="ft-dock-icon">
            <Wallet size={19} aria-hidden="true" />
          </span>
          <span className="ft-dock-label">Bugete</span>
        </Link>
        <Link
          href={prefix + "/goals"}
          aria-current={path === prefix + "/goals" ? "page" : undefined}
        >
          <span className="ft-dock-icon">
            <Target size={19} aria-hidden="true" />
          </span>
          <span className="ft-dock-label">Economii</span>
        </Link>
        <button
          onClick={() => setOpen(true)}
          aria-label="Deschide meniul"
          aria-expanded={open}
          aria-controls="sidebar"
          data-current={activeDock === 4 || undefined}
        >
          <span className="ft-dock-icon">
            <Menu size={19} aria-hidden="true" />
          </span>
          <span className="ft-dock-label">Mai multe</span>
        </button>
      </nav>
    </>
  );
}
