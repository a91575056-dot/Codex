const dayFormat = new Intl.DateTimeFormat("ro-RO", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
export function ledgerDate(day: string) {
  const date = new Date(day + "T12:00:00Z");
  return Number.isFinite(date.getTime()) ? dayFormat.format(date) : day;
}
export function ledgerDays<T>(
  rows: readonly T[],
  getDate: (row: T) => string,
  grouped = true,
) {
  const groups: { day: string; rows: T[] }[] = [];
  for (const row of rows) {
    const day = grouped ? getDate(row).slice(0, 10) : "";
    const previous = groups.at(-1);
    if (previous?.day === day) previous.rows.push(row);
    else groups.push({ day, rows: [row] });
  }
  return groups;
}
