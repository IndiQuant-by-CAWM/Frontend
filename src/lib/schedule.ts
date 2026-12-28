/**
 * When a Core round closes: 09:00 IST on every NSE trading session.
 *
 * Holidays from NSE circular NSE/CMTR/71775. shortcut: 2027 has only Republic
 * Day, add the rest when NSE publishes its 2027 list.
 */
const HOLIDAYS = new Set([
  "2026-10-02",
  "2026-10-20",
  "2026-11-10",
  "2026-11-24",
  "2026-12-25",
  "2027-01-26",
]);

const DAY = 86_400_000;
const IST = 19_800_000;
const CLOSE = 9 * 3_600_000;

const isSession = (day: number) => {
  const d = new Date(day);
  const weekday = d.getUTCDay();
  return weekday > 0 && weekday < 6 && !HOLIDAYS.has(d.toISOString().slice(0, 10));
};

/** Time left until the next close, as HH:MM:SS. */
export function untilClose(now: number = Date.now()): string {
  const ist = now + IST;
  let day = Math.floor(ist / DAY) * DAY;
  while (!isSession(day) || day + CLOSE <= ist) day += DAY;
  const s = Math.floor((day + CLOSE - ist) / 1000);
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((x) => String(x).padStart(2, "0"))
    .join(":");
}
