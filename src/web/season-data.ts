/**
 * 四季固定顺序与配色（与 server/rules/const.ts 的 SEASONS 顺序一致：冬→春→夏→秋）。
 * 只放数据，供胶囊与季节盘的文字/配色使用。
 */
export const SEASONS = [
  { key: 'winter', name: '冬', color: '#8fb6d8', deep: '#2f5573' },
  { key: 'spring', name: '春', color: '#a8cc92', deep: '#41653a' },
  { key: 'summer', name: '夏', color: '#e2b96a', deep: '#7d5718' },
  { key: 'autumn', name: '秋', color: '#d99477', deep: '#6f3527' },
] as const;
