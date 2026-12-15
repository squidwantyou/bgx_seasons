/**
 * 反馈 #45：完成组牌后若其他玩家还没锁定，应能撤回重选。
 *
 * 引擎 organize-reset 现在会清空已锁定的 hand/library2/library3 并置 organizeDone=false；
 * 面板在 done 状态给出「修改组牌」按钮，撤回后恢复「确认锁定三年」。
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { MatchView } from '@bgx/protocol';
import { createRng } from '@bgx/game-kit/random';
import { seasons, type SeasonsState } from '@bgx/seasons/server/engine';
import { seasonsDefaultOptions, type SeasonsGameView } from '@bgx/seasons/protocol/seasons';
import { SeasonsPanel } from './Panel';

const ctx = { now: 0, rng: createRng('organize-reset-test') };

function organized(): SeasonsState {
  let state = seasons.setup(2, seasonsDefaultOptions, createRng('organize-reset-test'));
  while (state.phase === 'draft') {
    for (const seat of [0, 1]) {
      const card = state.players[seat]?.draftHand[0];
      if (!card) throw new Error('轮抽手牌为空');
      const result = seasons.reduce(state, seat, { type: 'draft-pick', cardUid: card.u }, ctx);
      if (!result.ok) throw new Error(result.code);
      state = result.state;
    }
  }
  return state;
}

function lockSeatZero(state: SeasonsState): SeasonsState {
  const uids = state.players[0]?.drafted.map((card) => card.u) ?? [];
  const result = seasons.reduce(
    state,
    0,
    {
      type: 'organize-all',
      years: [
        [uids[0] ?? 0, uids[1] ?? 0, uids[2] ?? 0],
        [uids[3] ?? 0, uids[4] ?? 0, uids[5] ?? 0],
        [uids[6] ?? 0, uids[7] ?? 0, uids[8] ?? 0],
      ],
    },
    ctx,
  );
  if (!result.ok) throw new Error(result.code);
  return result.state;
}

function renderSeatZero(state: SeasonsState): string {
  const game = seasons.view(state, 0, true) as SeasonsGameView;
  const view: MatchView<SeasonsGameView> & { game: SeasonsGameView } = {
    matchId: 'organize-reset',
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

describe('组牌完成后可修改 (#45)', () => {
  it('已完成等待他人时显示「修改组牌」，不再显示锁定按钮', () => {
    const done = lockSeatZero(organized());
    expect(done.phase).toBe('organize');
    expect(done.players[0]?.organizeDone).toBe(true);
    const html = renderSeatZero(done);
    expect(html).toContain('修改组牌');
    expect(html).not.toContain('确认锁定三年');
    expect(html).toContain('等待其他玩家完成组牌');
  });

  it('撤回后恢复可编辑，显示「确认锁定三年」', () => {
    const done = lockSeatZero(organized());
    const reset = seasons.reduce(done, 0, { type: 'organize-reset' }, ctx);
    expect(reset.ok).toBe(true);
    if (!reset.ok) return;
    const html = renderSeatZero(reset.state);
    expect(html).not.toContain('修改组牌');
    expect(html).toContain('确认锁定三年');
  });
});
