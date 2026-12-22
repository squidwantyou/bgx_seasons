import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { MatchView, RandomSource } from '@bgx/protocol';
import { seasons, type SeasonsState } from '@bgx/seasons/server/engine';
import type { SeasonsGameView } from '@bgx/seasons/protocol/seasons';
import { SeasonsPanel } from './Panel';
import { DraftIntelDialog } from './DraftIntelDialog';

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

function pickRound(state: SeasonsState, playerCount: number): SeasonsState {
  let next = state;
  for (let seat = 0; seat < playerCount; seat++) {
    const uid = next.players[seat]!.draftHand[0]!.u;
    const result = seasons.reduce(next, seat, { type: 'draft-pick', cardUid: uid },
      { now: 0, rng: makeRng(3) });
    if (!result.ok) throw new Error(`draft-pick 失败：${result.code} ${result.message}`);
    next = result.state;
  }
  return next;
}

function renderSeat(state: SeasonsState, mySeat: number): string {
  const game = seasons.view(state, mySeat, true);
  const view: MatchView<SeasonsGameView> & { game: SeasonsGameView } = {
    matchId: 'panel-draft-intel',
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
    expectedPlayers: state.players.length,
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

describe('轮抽情报界面', () => {
  it('轮抽阶段状态栏有轮抽情报入口', () => {
    const state = seasons.setup(2, {}, makeRng(7));
    const html = renderSeat(state, 0);
    expect(html).toContain('aria-label="轮抽情报"');
    expect(html).toContain('>轮抽情报</button>');
  });

  it('二人局情报每三抓占一行，并显示未推断的轮次和推断总数', () => {
    let state = seasons.setup(2, {}, makeRng(7));
    state = pickRound(pickRound(state, 2), 2);
    const info = seasons.view(state, 0).draftInfo!;
    const html = renderToStaticMarkup(
      <DraftIntelDialog info={info} nameOf={(seat) => `玩家${seat}`} onClose={() => {}} />,
    );
    expect(html).toContain('轮抽情报');
    expect(html).toContain('已推断 1 张 / 其他玩家共 9 张抓牌');
    expect(html).toContain('ss-draft-intel-pair-grid');
    expect(html.match(/ss-draft-intel-cell/g)).toHaveLength(9);
    expect(html).toContain('第 1 抓');
    expect(html).toContain('无法推断');
    expect(html).toContain('第 2 抓');
    expect(html).toContain('尚未推断');
  });

  it('三人局情报按组显示，并说明组内无法对应到人', () => {
    let state = seasons.setup(3, {}, makeRng(7));
    for (let round = 0; round < 3; round++) state = pickRound(state, 3);
    const info = seasons.view(state, 0).draftInfo!;
    const html = renderToStaticMarkup(
      <DraftIntelDialog info={info} nameOf={(seat) => `玩家${seat}`} onClose={() => {}} />,
    );
    expect(html).toContain('第 2–3 抓');
    expect(html).toContain('各拿一张（无法对应到人）');
    expect(html).toContain('无法推断');
  });

  it('旁观者状态栏没有轮抽情报入口', () => {
    const state = seasons.setup(2, {}, makeRng(7));
    const game = seasons.view(state, null, true);
    const view: MatchView<SeasonsGameView> & { game: SeasonsGameView } = {
      matchId: 'spectator',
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
        isYou: false,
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
      you: { userId: 'spec', seat: null, spectator: true, team: null },
      currentSeat: 0,
      winner: null,
      aborted: false,
      canResign: false,
      createdAt: 0,
      startedAt: 0,
      endedAt: null,
      game,
    };
    const html = renderToStaticMarkup(
      <SeasonsPanel view={view} mySeat={null} disabled={false} onAction={() => {}} />,
    );
    expect(html).not.toContain('aria-label="轮抽情报"');
  });
});
