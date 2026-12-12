import type { CSSProperties } from 'react';
import type { Element } from '@bgx/seasons/protocol/seasons';
import { ELEMENTS } from '@bgx/seasons/protocol/seasons';
import { elementArt, tableArt } from './art';

/**
 * 四季固定顺序与配色（与 server/rules/const.ts 的 SEASONS 顺序一致：冬→春→夏→秋）。
 * 每季一张手绘卡面 `season-<key>.webp`，卡面只负责氛围，文字全部由 DOM 渲染。
 */
export const SEASONS = [
  { key: 'winter', name: '冬', color: '#8fb6d8', deep: '#2f5573' },
  { key: 'spring', name: '春', color: '#a8cc92', deep: '#41653a' },
  { key: 'summer', name: '夏', color: '#e2b96a', deep: '#7d5718' },
  { key: 'autumn', name: '秋', color: '#d99477', deep: '#6f3527' },
] as const;

const YEAR_NUMERALS = ['I', 'II', 'III', 'IV'] as const;
const ELEMENT_NAMES: Record<Element, string> = { water: '水', air: '风', fire: '火', earth: '土' };

/**
 * 每季晶化价值（索引 = 季节序号 冬春夏秋）。
 * 镜像 `bgx_seasons/src/server/rules/const.ts` 的 `TRANSMUTE_VALUE`；
 * `season-rates.test.ts` 会逐项比对，改规则时必须同步。
 */
export const SEASON_RATES: Record<Element, readonly [number, number, number, number]> = {
  water: [1, 1, 2, 3],
  air: [1, 2, 3, 1],
  fire: [2, 3, 1, 1],
  earth: [3, 1, 1, 2],
};

/** 四季晶化盘：2×2 手绘季节卡（每季四种元素的晶化值）+ 中央年份/月份徽章。 */
export function SeasonBoard({
  seasonIndex,
  month,
  year,
}: {
  seasonIndex: number;
  month: number;
  year: number;
}) {
  const active = Math.min(3, Math.max(0, seasonIndex));
  const monthInSeason = (month % 3) + 1;
  const numeral = YEAR_NUMERALS[Math.min(3, Math.max(0, year - 1))] ?? 'I';
  const seasonName = SEASONS[active].name;
  return (
    <div className="ss-seasons" role="group" aria-label={`第 ${year} 年 ${seasonName}季的四季晶化比率`}>
      <div className="ss-seasons-head">
        <span className="ss-seasons-year" aria-hidden>{numeral}</span>
        <span className="ss-seasons-meta">第 {year} 年 · {seasonName}季 · 第 {monthInSeason} 月</span>
      </div>
      <div className="ss-seasons-grid">
        {SEASONS.map((season, index) => {
          const art = tableArt(`season-${season.key}`);
          const current = index === active;
          return (
            <article
              key={season.key}
              className={`ss-season-card${current ? ' ss-season-current' : ''}`}
              style={{ '--ss-season-deep': season.deep } as CSSProperties}
              aria-label={`${season.name}季晶化：${ELEMENTS.map((element) => `${ELEMENT_NAMES[element]}${SEASON_RATES[element][index]}`).join(' ')}`}
            >
              {art && <img className="ss-season-art" src={art} alt="" />}
              <span className="ss-season-name">{season.name}</span>
              <ul className="ss-season-rates">
                {ELEMENTS.map((element) => (
                  <li key={element} className="ss-season-rate">
                    <img src={elementArt(element)} alt={ELEMENT_NAMES[element]} />
                    <b>{SEASON_RATES[element][index]}</b>
                  </li>
                ))}
              </ul>
            </article>
          );
        })}
      </div>
    </div>
  );
}
