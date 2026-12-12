import { SEASONS } from './season-data';

const YEAR_NUMERALS = ['I', 'II', 'III', 'IV'] as const;

/** 牌桌左上角的年份/季节/月份胶囊：`II 第 2 年 · 冬季 · 第 3 月`。 */
export function SeasonCapsule({ seasonIndex, month, year }: {
  seasonIndex: number;
  month: number;
  year: number;
}) {
  const active = Math.min(3, Math.max(0, seasonIndex));
  const monthInSeason = (month % 3) + 1;
  const numeral = YEAR_NUMERALS[Math.min(3, Math.max(0, year - 1))] ?? 'I';
  const seasonName = SEASONS[active].name;
  return (
    <div className="ss-seasons-head" role="status"
      aria-label={`第 ${year} 年 ${seasonName}季 第 ${monthInSeason} 月`}>
      <span className="ss-seasons-year" aria-hidden>{numeral}</span>
      <span className="ss-seasons-meta">第 {year} 年 · {seasonName}季 · 第 {monthInSeason} 月</span>
    </div>
  );
}
