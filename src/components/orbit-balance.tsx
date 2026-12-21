"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Landmark, ArrowUpRight, CreditCard, Banknote } from "lucide-react";
import { money } from "@/lib/finance";
import type { WalletBalance } from "@/lib/wallets";
import {
  beginContentSwipe,
  finishContentSwipe,
  type SwipeStart,
} from "@/lib/swipe-gesture";

export function OrbitBalance({
  balance,
  wallets,
  settingsHref,
  children,
}: {
  balance: number;
  wallets?: Record<"MDL" | "EUR", WalletBalance>;
  settingsHref: string;
  children: React.ReactNode;
}) {
  const [currency, setCurrency] = useState<"MDL" | "EUR">("MDL");
  const start = useRef<SwipeStart | null>(null);
  const wallet = wallets?.[currency];
  const heroAmount = money(
    currency === "EUR" ? (wallet?.total ?? 0) : balance,
    currency,
  ).replace(/\s+(?:MDL|EUR)$/u, "");
  return (
    <div className="ft-studio-balance ft-orbit-balance stat-card">
      <div
        className="ft-orbit-swipe-region"
        onTouchStart={(e) => {
          start.current =
            wallets && e.touches.length === 1
              ? beginContentSwipe(
                  e.touches[0],
                  Date.now(),
                  window.innerWidth,
                  e.target,
                )
              : null;
        }}
        onTouchEnd={(e) => {
          const started = start.current;
          start.current = null;
          const direction =
            e.changedTouches.length === 1
              ? finishContentSwipe(started, e.changedTouches[0], Date.now())
              : null;
          if (direction) setCurrency(direction === "left" ? "EUR" : "MDL");
        }}
        onTouchCancel={() => {
          start.current = null;
        }}
      >
        <div className="ft-orbit-balance-label">
          <span>Sold total</span>
          {!wallets && <span className="ft-orbit-currency">MDL</span>}
        </div>
        <div className="ft-studio-balance-line" aria-live="polite">
          <strong
            className="ft-studio-balance-amount stat-value"
            key={currency}
          >
            {heroAmount}
            <span> {currency}</span>
          </strong>
        </div>
        {wallets && (
          <div
            className="ft-orbit-currencies"
            role="group"
            aria-label="Moneda soldului"
          >
            {(["MDL", "EUR"] as const).map((c) => (
              <button
                key={c}
                type="button"
                aria-pressed={currency === c}
                onClick={() => setCurrency(c)}
              >
                {c}
              </button>
            ))}
          </div>
        )}
        <Link href={settingsHref} className="ft-orbit-account-link">
          <Landmark size={14} aria-hidden="true" /> Conturi{" "}
          <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
        {wallet ? (
          <dl
            className="ft-studio-wallet"
            aria-label={`Solduri separate ${currency}`}
          >
            <div>
              <dt>
                <CreditCard size={15} aria-hidden="true" /> Card
              </dt>
              <dd>{money(wallet.card, currency)}</dd>
            </div>
            <div>
              <dt>
                <Banknote size={15} aria-hidden="true" /> Numerar
              </dt>
              <dd>{money(wallet.cash, currency)}</dd>
            </div>
            {wallet.other !== 0 && (
              <div>
                <dt>Alte conturi</dt>
                <dd>{money(wallet.other, currency)}</dd>
              </div>
            )}
          </dl>
        ) : (
          <p className="ft-studio-wallet-note">Conturi în lei moldovenești</p>
        )}
      </div>
      {children}
    </div>
  );
}
