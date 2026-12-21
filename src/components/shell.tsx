"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type TouchEvent as ReactTouchEvent,
} from "react";
import {
  PlusCircle,
  Target,
  LayoutDashboard,
  HandCoins,
  ArrowLeftRight,
  Wallet,
  Settings,
  ChevronRight,
  ChevronLeft,
  Menu,
  X,
} from "lucide-react";
import { signOut } from "@/app/auth/actions";
import { Button } from "./ui/button";
import { ThemeControl } from "./theme-control";
import { Fragment } from "react";
import { FinTrackMark } from "./fintrack-mark";
import { PullToRefresh } from "./pull-to-refresh";
import {
  adjacentSection,
  beginContentSwipe,
  dragAxis,
  dragWithResistance,
  releaseDrag,
  type DragTrack,
} from "@/lib/swipe-gesture";
const links = [
  ["/", "Panou de control", LayoutDashboard, "Banii tăi"],
  ["/transactions", "Tranzacții", ArrowLeftRight, "Banii tăi"],
  ["/budgets", "Bugete", Wallet, "Planificare"],
  ["/goals", "Economii", Target, "Planificare"],
  ["/transfers", "Transferuri", ArrowLeftRight, "Planificare"],
  ["/debts", "Împrumuturi", HandCoins, "Planificare"],
  ["/settings", "Setări", Settings, "Cont"],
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
  const visibleLinks = demo
    ? links.filter(([href]) => href !== "/debts")
    : links;
  const router = useRouter();
  const navGesture = useRef<(DragTrack & { zone: string }) | null>(null);
  const ignoreTapUntil = useRef(0);
  const [open, setOpen] = useState(false);
  const sidebar = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const menuOpener = useRef<HTMLButtonElement | null>(null);
  const background = useRef<HTMLDivElement>(null);
  const bottomBar = useRef<HTMLElement>(null);
  const pendingDockTimer = useRef<number | null>(null);
  useLayoutEffect(() => {
    const dock = bottomBar.current;
    dock?.style.removeProperty("--ft-dock-pending");
    if (pendingDockTimer.current !== null)
      window.clearTimeout(pendingDockTimer.current);
    return () => {
      if (pendingDockTimer.current !== null)
        window.clearTimeout(pendingDockTimer.current);
    };
  }, [path, open]);

  useEffect(() => {
    if (!open) return;
    const drawer = sidebar.current;
    if (!drawer) return;
    const media = window.matchMedia("(max-width: 640px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let start: DragTrack | null = null;
    let dropClick = 0;
    const cancel = () => {
      start = null;
      drawer.removeAttribute("data-drawer-dragging");
      drawer.style.removeProperty("--ft-drawer-drag");
    };
    const begin = (event: TouchEvent) => {
      cancel();
      dropClick = 0;
      if (
        !media.matches ||
        event.touches.length !== 1 ||
        document.querySelector("dialog[open]")
      )
        return;
      if (
        event.target instanceof Element &&
        event.target.closest(
          "input,textarea,select,button,[contenteditable],[data-no-swipe]",
        )
      )
        return;
      const touch = event.touches[0];
      const point = beginContentSwipe(
        touch,
        Date.now(),
        window.innerWidth,
        null,
      );
      if (point) start = { ...point, axis: null, finger: touch.identifier };
    };
    const move = (event: TouchEvent) => {
      if (!start) return;
      if (
        event.touches.length !== 1 ||
        event.touches[0].identifier !== start.finger
      ) {
        cancel();
        return;
      }
      const touch = event.touches[0];
      start.axis = dragAxis(start, touch, start.axis);
      if (start.axis === "y") {
        cancel();
        return;
      }
      if (start.axis !== "x" || reduce.matches) return;
      drawer.dataset.drawerDragging = "";
      drawer.style.setProperty(
        "--ft-drawer-drag",
        Math.min(
          0,
          Math.max(-drawer.clientWidth, touch.clientX - start.clientX),
        ) + "px",
      );
    };
    const end = (event: TouchEvent) => {
      const touch = event.changedTouches[0];
      const direction =
        start &&
        event.changedTouches.length === 1 &&
        touch.identifier === start.finger
          ? releaseDrag(start, touch, Date.now(), 68)
          : null;
      if (start?.axis === "x" || direction) dropClick = Date.now() + 380;
      cancel();
      if (direction === "left") setOpen(false);
    };
    const suppressClick = (event: MouseEvent) => {
      if (event.detail > 0 && Date.now() < dropClick) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const resize = () => {
      if (!media.matches) setOpen(false);
    };
    drawer.addEventListener("touchstart", begin, { passive: true });
    drawer.addEventListener("touchmove", move, { passive: true });
    drawer.addEventListener("touchend", end, { passive: true });
    drawer.addEventListener("touchcancel", cancel);
    drawer.addEventListener("click", suppressClick, true);
    media.addEventListener("change", resize);
    return () => {
      cancel();
      drawer.removeEventListener("touchstart", begin);
      drawer.removeEventListener("touchmove", move);
      drawer.removeEventListener("touchend", end);
      drawer.removeEventListener("touchcancel", cancel);
      drawer.removeEventListener("click", suppressClick, true);
      media.removeEventListener("change", resize);
    };
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const content = background.current;
    const tabs = bottomBar.current;
    const trigger = menuOpener.current ?? menuButton.current;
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
  const backHref =
    path === "/quick-expense"
      ? transactions
      : path === "/iphone"
        ? prefix + "/settings"
        : home;
  const backName =
    backHref === transactions
      ? "Tranzacții"
      : backHref.endsWith("/settings")
        ? "Setări"
        : "Panou";
  function clearNav() {
    navGesture.current = null;
    bottomBar.current?.removeAttribute("data-dock-dragging");
    bottomBar.current?.removeAttribute("data-dock-preview");
    bottomBar.current?.style.removeProperty("--ft-dock-drag");
  }
  function startNav(e: ReactTouchEvent<HTMLElement>, zone: string) {
    clearNav();
    ignoreTapUntil.current = 0;
    if (
      e.touches.length !== 1 ||
      open ||
      document.querySelector("dialog[open]")
    )
      return;
    if (
      zone === "back" &&
      e.target instanceof Element &&
      e.target.closest(".mobile-bar-actions")
    )
      return;
    if (zone === "dock" && dockIndex < 0) return;
    const touch = e.touches[0];
    const point = beginContentSwipe(touch, Date.now(), window.innerWidth, null);
    if (point)
      navGesture.current = {
        ...point,
        zone,
        axis: null,
        finger: touch.identifier,
      };
  }
  function moveNav(e: ReactTouchEvent<HTMLElement>, zone: string) {
    const active = navGesture.current;
    if (!active || active.zone !== zone) return;
    if (e.touches.length !== 1 || e.touches[0].identifier !== active.finger) {
      clearNav();
      return;
    }
    const point = e.touches[0];
    active.axis = dragAxis(active, point, active.axis);
    if (active.axis === "y") {
      clearNav();
      return;
    }
    if (zone !== "dock" || active.axis !== "x" || !bottomBar.current) return;
    const dock = bottomBar.current;
    const delta = point.clientX - active.clientX;
    const candidate = adjacentSection(
      dockIndex,
      dockRoutes.length + 1,
      delta < 0 ? "left" : "right",
    );
    if (candidate !== null && Math.abs(delta) >= 20)
      dock.setAttribute("data-dock-preview", String(candidate));
    else dock.removeAttribute("data-dock-preview");
    const width = dock.firstElementChild?.getBoundingClientRect().width || 62;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dock.dataset.dockDragging = "";
      dock.style.setProperty(
        "--ft-dock-drag",
        dragWithResistance(
          delta,
          -width,
          candidate === null && delta > 0 ? 0 : width,
        ) + "px",
      );
    }
  }
  function endNav(e: ReactTouchEvent<HTMLElement>, zone: string) {
    const start = navGesture.current,
      point = e.changedTouches[0];
    const direction =
      start?.zone === zone &&
      e.changedTouches.length === 1 &&
      point.identifier === start.finger
        ? releaseDrag(start, point, Date.now(), 48)
        : null;
    if (start?.axis === "x" || direction)
      ignoreTapUntil.current = Date.now() + 380;
    clearNav();
    if (!direction) return;
    if (zone === "back") {
      if (direction === "right" && path !== backHref) router.push(backHref);
      return;
    }
    const next = adjacentSection(dockIndex, dockRoutes.length + 1, direction);
    const dock = bottomBar.current;
    if (next !== null && dock) {
      dock.style.setProperty("--ft-dock-pending", String(next));
      if (pendingDockTimer.current !== null)
        window.clearTimeout(pendingDockTimer.current);
      pendingDockTimer.current = window.setTimeout(
        () => dock.style.removeProperty("--ft-dock-pending"),
        650,
      );
    }
    if (next === dockRoutes.length) {
      menuOpener.current = dock?.querySelector("button") ?? null;
      setOpen(true);
    } else if (next !== null) router.push(dockRoutes[next]);
  }
  function suppressSwipeClick(e: React.MouseEvent<HTMLElement>) {
    if (e.detail > 0 && Date.now() < ignoreTapUntil.current) {
      e.preventDefault();
      e.stopPropagation();
    }
  }
  function reselect(e: React.MouseEvent<HTMLAnchorElement>, href: string) {
    if (path !== href || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey)
      return;
    e.preventDefault();
    const reduce = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: reduce ? "instant" : "smooth" });
  }
  return (
    <>
      <PullToRefresh disabled={open} />
      <a className="skip-link" href="#main">
        Sari la conținut
      </a>
      <div
        className="mobile-bar"
        data-route-back={dockIndex < 0 ? "" : undefined}
        onTouchStart={(e) => dockIndex < 0 && startNav(e, "back")}
        onTouchMove={(e) => dockIndex < 0 && moveNav(e, "back")}
        onTouchEnd={(e) => dockIndex < 0 && endNav(e, "back")}
        onTouchCancel={clearNav}
        onClickCapture={suppressSwipeClick}
      >
        {dockIndex < 0 ? (
          <Link
            href={backHref}
            className="ft-mobile-back"
            aria-label={`Înapoi la ${backName}`}
          >
            <ChevronLeft size={21} aria-hidden="true" />
            <span>{backName}</span>
          </Link>
        ) : (
          <Link href={home} className="brand">
            <FinTrackMark /> FinTrack
          </Link>
        )}
        <div className="mobile-bar-actions">
          <Link
            className="orbit-mobile-capture"
            href={
              demo ? transactions : "/transactions?create=add#transaction-form"
            }
            aria-label={
              demo ? "Vezi tranzacțiile demonstrative" : "Adaugă în FinTrack"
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
            onClick={(e) => {
              menuOpener.current = e.currentTarget;
              setOpen(!open);
            }}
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
          {visibleLinks.map(([href, label, Icon, group], index) => (
            <Fragment key={href}>
              {(index === 0 || group !== visibleLinks[index - 1][3]) && (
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
        onTouchStart={(e) => startNav(e, "dock")}
        onTouchMove={(e) => moveNav(e, "dock")}
        onTouchEnd={(e) => endNav(e, "dock")}
        onTouchCancel={clearNav}
        onClickCapture={suppressSwipeClick}
      >
        <Link
          href={home}
          aria-current={path === home ? "page" : undefined}
          onClick={(e) => reselect(e, home)}
        >
          <span className="ft-dock-icon">
            <LayoutDashboard size={19} aria-hidden="true" />
          </span>
          <span className="ft-dock-label">Panou</span>
        </Link>
        <Link
          href={transactions}
          onClick={(e) => reselect(e, transactions)}
          aria-current={path === transactions ? "page" : undefined}
        >
          <span className="ft-dock-icon">
            <ArrowLeftRight size={19} aria-hidden="true" />
          </span>
          <span className="ft-dock-label">Tranzacții</span>
        </Link>
        <Link
          href={prefix + "/budgets"}
          onClick={(e) => reselect(e, prefix + "/budgets")}
          aria-current={path === prefix + "/budgets" ? "page" : undefined}
        >
          <span className="ft-dock-icon">
            <Wallet size={19} aria-hidden="true" />
          </span>
          <span className="ft-dock-label">Bugete</span>
        </Link>
        <Link
          href={prefix + "/goals"}
          onClick={(e) => reselect(e, prefix + "/goals")}
          aria-current={path === prefix + "/goals" ? "page" : undefined}
        >
          <span className="ft-dock-icon">
            <Target size={19} aria-hidden="true" />
          </span>
          <span className="ft-dock-label">Economii</span>
        </Link>
        <button
          onClick={(e) => {
            menuOpener.current = e.currentTarget;
            setOpen(true);
          }}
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
