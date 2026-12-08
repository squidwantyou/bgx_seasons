/**
 * 反馈 #130：别人摸牌骰时，自己的手牌区会抖动/移位。
 *
 * 原因：手牌区里的 `.ss-draw-candidates` 占 `grid-column: span 2`，而此前它只按
 * 公开的 `game.pendingChoice.key === 'die_draw'` 渲染，没有判断「是不是我在选」。
 * 于是别人摸牌时，自己这边会插入一个空的候选条，把手牌整体挤偏。
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { MatchView, RandomSource } from '@bgx/protocol';
import { seasons } from '@bgx/seasons/server/engine';
import type { SeasonsGameView } from '@bgx/seasons/protocol/seasons';
import { SeasonsPanel } from './Panel';

/** 简单确定性随机源（mulberry32），只为让 setup 可复现。 */
function makeRng(seed: number): RandomSource {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int(maxExclusive) {
      return Math.floor(next() * maxExclusive);
    },
    pick(items) {
      return items[Math.floor(next() * items.length)]!;
    },
    shuffle(items) {
      const out = [...items];
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j]!, out[i]!];
      }
      return out;
    },
  };
}

function renderSeat(choosingSeat: number): string {
  // 用真实 setup 造一个刚开局的合法状态，再注入一条「摸牌骰」待选。
  const state = seasons.setup(2, {}, makeRng(7));
  state.pendingChoice = {
    kind: 'card_list',
    key: 'die_draw',
    choosingSeat,
    options: { keep: 1 },
  };
  const game = seasons.view(state, 0, true);
  const view: MatchView<SeasonsGameView> & { game: SeasonsGameView } = {
    matchId: 'panel-hand',
    gameId: 'seasons',
    gameName: '四季物语',
    status: 'active',
    visibility: 'public',
    seq: 1,
    version: 1,
    players: state.players.map((player) => ({
      seat: player.seat,
      userId: `p${player.seat}`,
      name: `玩家${player.seat}`,
      isYou: player.seat === 0,
      team: null,
      rating: 1500,
      ratingDelta: null,
    })),
    hostId: 'p0',
    minPlayers: 2,
    maxPlayers: 4,
    expectedPlayers: 2,
    solo: false,
    teamSizes: null,
    options: {},
    teams: null,
    ratingChanges: null,
    you: { userId: 'p0', seat: 0, spectator: false, team: null },
    currentSeat: 0,
    winner: null,
    aborted: false,
    canResign: true,
    createdAt: 0,
    startedAt: 0,
    endedAt: null,
    game,
  };
  return renderToStaticMarkup(
    <SeasonsPanel view={view} mySeat={0} disabled={false} onAction={() => {}} />,
  );
}

describe('手牌区与摸牌骰候选条 (#130)', () => {
  it('别人在摸牌时不渲染抽牌候选条，手牌区保持原样', () => {
    const html = renderSeat(1);
    expect(html).not.toContain('ss-draw-candidates');
    expect(html).toContain('手牌');
  });

  it('自己在摸牌时才渲染抽牌候选条', () => {
    const html = renderSeat(0);
    expect(html).toContain('ss-draw-candidates');
    expect(html).toContain('抽牌候选');
  });
});
