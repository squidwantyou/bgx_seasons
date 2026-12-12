import type { Element } from '@bgx/seasons/protocol/seasons';
import { elementArt } from './art';

/** 四季固定顺序与配色（与 server/rules/const.ts 的 SEASONS 顺序一致：冬→春→夏→秋）。 */
export const SEASONS = [
  { name: '冬', color: '#4b7ea6', light: '#dce8f2', dark: '#2f5573' },
  { name: '春', color: '#6a9a5c', light: '#e2eedb', dark: '#476b3d' },
  { name: '夏', color: '#c18a3a', light: '#f6e8cc', dark: '#8a5f20' },
  { name: '秋', color: '#a9553a', light: '#f2ddd5', dark: '#77382a' },
] as const;

const YEAR_NUMERALS = ['I', 'II', 'III'] as const;
const ELEMENT_NAMES: Record<Element, string> = { water: '水', air: '风', fire: '火', earth: '土' };

const VIEW = 200;
const CENTER = VIEW / 2;
const R_INNER = 61;
const R_OUTER = 96;
const GAP_DEG = 5;

function polar(radius: number, deg: number): readonly [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [CENTER + radius * Math.cos(rad), CENTER + radius * Math.sin(rad)];
}

function arcPath(startDeg: number, endDeg: number, inner: number, outer: number): string {
  const large = endDeg - startDeg > 180 ? 1 : 0;
  const [ox0, oy0] = polar(outer, startDeg);
  const [ox1, oy1] = polar(outer, endDeg);
  const [ix1, iy1] = polar(inner, endDeg);
  const [ix0, iy0] = polar(inner, startDeg);
  return `M${ox0.toFixed(2)} ${oy0.toFixed(2)} A${outer} ${outer} 0 ${large} 1 ${ox1.toFixed(2)} ${oy1.toFixed(2)} `
    + `L${ix1.toFixed(2)} ${iy1.toFixed(2)} A${inner} ${inner} 0 ${large} 0 ${ix0.toFixed(2)} ${iy0.toFixed(2)} Z`;
}

/**
 * 季节罗盘：四段环形色带（当前季节点亮）+ 中央年份罗马数字 + 当月小点。
 * 月份与晶化价值是纯文字/矢量，不依赖位图，任意尺寸都清晰。
 */
export function SeasonDial({
  seasonIndex,
  month,
  year,
  values,
}: {
  seasonIndex: number;
  month: number;
  year: number;
  values: readonly { element: Element; value: number }[];
}) {
  const active = Math.min(3, Math.max(0, seasonIndex));
  const monthInSeason = (month % 3) + 1;
  const numeral = YEAR_NUMERALS[Math.min(2, Math.max(0, year - 1))] ?? 'I';
  return (
    <div className="ss-dial" role="img"
      aria-label={`第 ${year} 年，${SEASONS[active].name}季，本季第 ${monthInSeason} 月；`
        + `晶化 ${values.map(({ element, value }) => `${ELEMENT_NAMES[element]}${value}`).join(' ')}`}>
      <svg viewBox={`0 0 ${VIEW} ${VIEW}`} aria-hidden>
        <circle cx={CENTER} cy={CENTER} r={R_OUTER + 4} fill="#f7efdd" stroke="#c9b184" strokeWidth="1.2" />
        {SEASONS.map((season, index) => {
          const start = -90 + index * 90 + GAP_DEG / 2;
          const end = -90 + (index + 1) * 90 - GAP_DEG / 2;
          const current = index === active;
          const [midX, midY] = polar((R_INNER + R_OUTER) / 2, (start + end) / 2);
          return (
            <g key={season.name}>
              <path
                d={arcPath(start, end, R_INNER, R_OUTER)}
                fill={current ? season.color : season.light}
                stroke={current ? season.dark : season.color}
                strokeOpacity={current ? 1 : 0.42}
                strokeWidth={current ? 1.4 : 0.8}
              />
              <text
                x={midX.toFixed(1)}
                y={midY.toFixed(1)}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="15"
                fontWeight="700"
                fontFamily="Georgia, 'Times New Roman', serif"
                fill={current ? '#fff8e6' : season.dark}
                fillOpacity={current ? 1 : 0.62}
              >{season.name}</text>
            </g>
          );
        })}
        <circle cx={CENTER} cy={CENTER} r={R_INNER - 6} fill="#fff9ec" stroke="#d9c8a2" strokeWidth="0.8" />
        <text
          x={CENTER} y={CENTER - 4}
          textAnchor="middle" dominantBaseline="central"
          fontSize="42" fontWeight="700"
          fontFamily="Georgia, 'Times New Roman', serif"
          fill="#8a5f20"
        >{numeral}</text>
        {[1, 2, 3].map((slot) => (
          <circle
            key={slot}
            cx={CENTER - 12 + (slot - 1) * 12}
            cy={CENTER + 27}
            r={slot === monthInSeason ? 3.6 : 2.4}
            fill={slot === monthInSeason ? SEASONS[active].color : '#00000000'}
            stroke={slot === monthInSeason ? SEASONS[active].dark : '#b7a687'}
            strokeWidth="1"
          />
        ))}
        <text
          x={CENTER} y={CENTER + 44}
          textAnchor="middle" dominantBaseline="central"
          fontSize="8.5" fill="#7a6642" letterSpacing="0.5"
        >第 {monthInSeason} 月</text>
      </svg>
    </div>
  );
}
