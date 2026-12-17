const pad = (n: number) => String(n).padStart(2, '0');

/** 本地日期 → YYYY-MM-DD */
export function fmtDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayStr(): string {
  return fmtDate(new Date());
}

/** YYYY-MM-DD → 本地零点 Date */
export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(s: string, n: number): string {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return fmtDate(d);
}

export function diffDays(a: string, b: string): number {
  return Math.round((parseDate(a).getTime() - parseDate(b).getTime()) / 86400000);
}

export function isFuture(s: string): boolean {
  return diffDays(s, todayStr()) > 0;
}

const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

export function weekdayCN(s: string): string {
  return WEEKDAYS[parseDate(s).getDay()];
}

/** 12月16日 */
export function formatMD(s: string): string {
  const d = parseDate(s);
  return `${d.getMonth() + 1}月${d.getDate()}日`;
}

/** 12月16日 周二 */
export function formatMDW(s: string): string {
  return `${formatMD(s)} ${weekdayCN(s)}`;
}

/** 2026年12月 */
export function monthTitle(y: number, m: number): string {
  return `${y}年${m}月`;
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
}
