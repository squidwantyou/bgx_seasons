/**
 * 反馈 #146：轮抽时看不出还剩几张牌在挑。
 *
 * 轮抽是同时选牌，`currentPicker` 只服务于选骰，之前拿它当等待座位，会在自己
 * 已经选完之后显示「等待 座位 N 行动」（N 还是错的）。现在改为统计本轮尚未
 * 选牌的玩家数（`draftPicked === false`），不泄露任何人的牌面。
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { MatchView, RandomSource } from '@bgx/protocol';
import { seasons, type SeasonsState } from '@bgx/seasons/server/engine';
import type { SeasonsGameView } from '@bgx/seasons/protocol/seasons';
import { SeasonsPanel } from './Panel';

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

function pickFirst(state: SeasonsState, seat: number): SeasonsState {
  const uid = state.players[seat]!.draftHand[0]!.u;
  const result = seasons.reduce(state, seat, { type: 'draft-pick', cardUid: uid }, { now: 0, rng: makeRng(3) });
  if (!result.ok) throw new Error(`draft-pick 失败：${result.code} ${result.message}`);
  return result.state;
}

function renderSeat(state: SeasonsState, mySeat: number): string {
  const game = seasons.view(state, mySeat, true);
  const view: MatchView<SeasonsGameView> & { game: SeasonsGameView } = {
    matchId: 'panel-draft',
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
      isYou: player.seat === mySeat,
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
    you: { userId: `p${mySeat}`, seat: mySeat, spectator: false, team: null },
    currentSeat: mySeat,
    winner: null,
    aborted: false,
    canResign: true,
    createdAt: 0,
    startedAt: 0,
    endedAt: null,
    game,
  };
  return renderToStaticMarkup(
    <SeasonsPanel view={view} mySeat={mySeat} disabled={false} onAction={() => {}} />,
  );
}

describe('轮抽进度提示 (#146)', () => {
  it('开局轮到自己时提示选牌，并显示 2 张正在被挑选', () => {
    const state = seasons.setup(2, {}, makeRng(7));
    const html = renderSeat(state, 0);
    expect(html).toContain('轮到你选牌');
    expect(html).toContain('还有 <b>2</b> 张牌正在被挑选');
    expect(html).toContain('轮抽 · 第 1 / 9 轮 · 还有 2 张正在被挑选');
  });

  it('自己选完牌后显示还有 1 张，而不是「等待 座位 1 行动」', () => {
    const state = pickFirst(seasons.setup(2, {}, makeRng(7)), 1);
    const html = renderSeat(state, 1);
    expect(html).toContain('等待其他玩家 · 还有 1 张牌正在被挑选');
    expect(html).toContain('还有 <b>1</b> 张牌正在被挑选');
    expect(html).not.toContain('等待 座位 1 行动');
  });

  it('对手视角同样只看到剩余张数，看不到别人的手牌', () => {
    const state = pickFirst(seasons.setup(2, {}, makeRng(7)), 1);
    const html = renderSeat(state, 0);
    expect(html).toContain('还有 <b>1</b> 张牌正在被挑选');
    expect(html).toContain('轮到你选牌');
  });
});
