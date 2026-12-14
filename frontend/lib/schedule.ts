export const WEEK_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const IST = 5.5 * 3600_000;

/** Reads the saved posting setting. "Manual" gives no days. */
export function parseDays(freq?: string): string[] {
  if (/manual/i.test(freq || "")) return [];
  const picked = WEEK_DAYS.filter((d) => new RegExp(`\\b${d}\\b`, "i").test(freq || ""));
  if (picked.length) return picked;
  if (/daily/i.test(freq || "")) return WEEK_DAYS;
  return /^5/.test(freq || "") ? WEEK_DAYS.slice(0, 5) : ["Mon", "Wed", "Fri"];
}

/** "YYYY-MM-DD" of a moment, in IST. */
export function istDate(value: string | number): string {
  return new Date(new Date(value).getTime() + IST).toISOString().slice(0, 10);
}

/** Next setup slot as "YYYY-MM-DDTHH:mm" in IST, or null when the user decides dates. */
export function nextSlot(freq?: string, time = "18:00"): string | null {
  const days = parseDays(freq);
  for (let i = 0; i <= 7 && days.length; i++) {
    const date = istDate(Date.now() + i * 86400_000);
    const day = WEEK_DAYS[(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7];
    const at = new Date(`${date}T${time}:00+05:30`).getTime();
    if (days.includes(day) && at > Date.now() + 10 * 60_000) return `${date}T${time}`;
  }
  return null;
}
