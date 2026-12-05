// Calendar days are stored at UTC midnight so a "day" never shifts with server timezone.
export const toDay = (s: string) => new Date(`${s}T00:00:00.000Z`);
export const dayStr = (d: Date) => d.toISOString().slice(0, 10);
export const todayStr = () => dayStr(new Date());
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
export const startOfWeek = (d: Date) => addDays(toDay(dayStr(d)), -((d.getUTCDay() + 6) % 7)); // Monday
export const startOfMonth = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1));
export const fmtDate = (d: Date | string, withYear = true) =>
  (typeof d === "string" ? toDay(d) : d).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", ...(withYear ? { year: "numeric" } : {}), timeZone: "UTC",
  });
