"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { FinanceData } from "@/types/finance";

const ChartPlaceholder = () => (
  <div
    className="chart-canvas chart-placeholder"
    role="status"
    aria-label="Se încarcă graficul"
  />
);
const RingPlaceholder = () => (
  <div
    className="donut chart-placeholder"
    role="status"
    aria-label="Se încarcă graficul"
  />
);

const Cash = dynamic(
  () => import("./charts").then((module) => module.CashChart),
  {
    loading: ChartPlaceholder,
  },
);
const Savings = dynamic(
  () => import("./charts").then((module) => module.SavingsChart),
  {
    loading: ChartPlaceholder,
  },
);
const Allocation = dynamic(
  () => import("./charts").then((module) => module.AllocationChart),
  {
    loading: RingPlaceholder,
  },
);
const Expenses = dynamic(
  () => import("./charts").then((module) => module.ExpenseChart),
  {
    loading: RingPlaceholder,
  },
);

function NearViewport({
  children,
  placeholder,
}: {
  children: ReactNode;
  placeholder: ReactNode;
}) {
  const container = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "240px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <div ref={container}>{visible ? children : placeholder}</div>;
}

export function CashChart(props: {
  data: FinanceData["cashFlow"];
  demo?: boolean;
}) {
  return (
    <NearViewport placeholder={<ChartPlaceholder />}>
      <Cash {...props} />
    </NearViewport>
  );
}

export function SavingsChart(props: { data: FinanceData["cashFlow"] }) {
  return (
    <NearViewport placeholder={<ChartPlaceholder />}>
      <Savings {...props} />
    </NearViewport>
  );
}

export function AllocationChart(props: { data: FinanceData["allocation"] }) {
  return props.data.length ? (
    <NearViewport placeholder={<RingPlaceholder />}>
      <Allocation {...props} />
    </NearViewport>
  ) : (
    <p className="empty-state">Nu există valori pozitive pentru distribuție.</p>
  );
}

export function ExpenseChart(props: {
  data: { name: string; amount: number }[];
}) {
  return props.data.some(({ amount }) => amount > 0) ? (
    <NearViewport placeholder={<RingPlaceholder />}>
      <Expenses {...props} />
    </NearViewport>
  ) : (
    <p className="empty-state">
      Nicio cheltuială înregistrată în luna curentă.
    </p>
  );
}
