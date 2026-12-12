/**
 * T9.32（用户 2026-12-12 22:16）：面板元素槽改成「正规元素图案」而不是色块圆点。
 * 这里锁住契约：已有能量按 ELEMENTS 顺序铺真实元素图（elementArt），空槽数量 = maxEnergy − 总数。
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { SeasonsPlayerView } from '@bgx/seasons/protocol/seasons';
import { PlayerIdentity } from './PlayerIdentity';

function player(energies: SeasonsPlayerView['energies'], maxEnergy: number): SeasonsPlayerView {
  return {
    seat: 0,
    name: '测试玩家',
    crystals: 10,
    cardPoints: 0,
    hand: [],
    drafted: [],
    played: [],
    energies,
    maxEnergy,
    badgesUsed: 0,
    firstPlayer: true,
  } as unknown as SeasonsPlayerView;
}

const base = {
  name: '测试玩家',
  isMe: true,
  canAct: false,
  drawUpgrade: false,
  selectedDice: [],
  onBadge: () => {},
  isFirst: false,
  seat: 0,
};

describe('玩家面板元素槽', () => {
  it('用真实元素图标铺已有能量，并按上限补空槽', () => {
    const html = renderToStaticMarkup(
      <PlayerIdentity {...base} player={player({ water: 2, fire: 1, air: 0, earth: 0 }, 7)} />,
    );
    const tokens = html.match(/class="ss-energy-token"/g) ?? [];
    const empties = html.match(/ss-energy-token-empty/g) ?? [];
    expect(tokens).toHaveLength(3);
    expect(empties).toHaveLength(4);
    expect(html).toMatch(/assets\/seasons\/elements\/water/);
    expect(html).toMatch(/assets\/seasons\/elements\/fire/);
  });

  it('没有能量时只显示空槽，不显示任何元素图', () => {
    const html = renderToStaticMarkup(
      <PlayerIdentity {...base} player={player({ water: 0, fire: 0, air: 0, earth: 0 }, 5)} />,
    );
    expect((html.match(/class="ss-energy-token"/g) ?? [])).toHaveLength(0);
    expect((html.match(/ss-energy-token-empty/g) ?? [])).toHaveLength(5);
  });
});
