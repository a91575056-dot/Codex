import { z } from "zod";

const maxMinor = 1_000_000_000_000;
const amount = z.number().int().min(1).max(maxMinor);
export const budgetTransferSchema = z
  .object({
    source: z.uuid(),
    request: z.uuid(),
    expected: amount,
    destinations: z
      .array(z.object({ id: z.uuid(), amount_minor: amount }))
      .min(1)
      .max(19),
  })
  .refine(
    ({ source, destinations }) =>
      destinations.every((d) => d.id !== source) &&
      new Set(destinations.map((d) => d.id)).size === destinations.length,
    "Alege categorii diferite de cea sursă.",
  )
  .refine(
    ({ expected, destinations }) =>
      destinations.reduce((sum, d) => sum + d.amount_minor, 0) <= expected,
    "Suma depășește disponibilul.",
  );

export function parseTransferAmount(value: string): number | null {
  const clean = value.trim();
  if (!clean) return 0;
  if (!/^\d{1,11}(?:[.,]\d{1,2})?$/.test(clean)) return null;
  const [whole, decimals = ""] = clean.split(/[.,]/);
  const minor = Number(whole) * 100 + Number(decimals.padEnd(2, "0"));
  return minor <= maxMinor ? minor : null;
}

export function divideTransferAmount(minor: number, count: number): number[] {
  const base = Math.floor(minor / count);
  const remainder = minor % count;
  return Array.from({ length: count }, (_, i) => base + Number(i < remainder));
}
