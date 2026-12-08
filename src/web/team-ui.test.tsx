import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { StartedMatchView } from '@bgx/game-kit/web';
import { seasons, type SeasonsState } from '@bgx/seasons/server/engine';
import {
  seasonsDefaultOptions,
  type SeasonsGameView,
  type SeasonsPlayerScore,
  type SeasonsTeamScore,
} from '@bgx/seasons/protocol/seasons';
import { createRng } from '@bgx/game-kit/random';
import { FinalScoreDialog } from './FinalScoreDialog';
import { plugin } from './index';

const TEAMS = [
  { id: 0, name: '红队', seats: [0, 1] },
  { id: 1, name: '蓝队', seats: [2, 3] },
];

function scores(): SeasonsPlayerScore[] {
  return [0, 1, 2, 3].map((seat) => ({
    seat,
    crystals: seat < 2 ? 20 : 8,
    cardPoints: 0,
    effectPoints: 0,
    handSize: 0,
    handPenalty: 0,
    badgesUsed: 0,
    badgePenalty: 0,
    cardsInPlay: 0,
    energyLeft: 0,
    score: seat < 2 ? 20 : 8,
  }));
}

function teamScores(draw = false): SeasonsTeamScore[] {
  return [
    { id: 0, name: '红队', seats: [0, 1], crystals: 40, cardPoints: 0, effectPoints: 0,
      handPenalty: 0, badgePenalty: 0, cardsInPlay: 0, score: 40, rank: draw ? 1 : 1 },
    { id: 1, name: '蓝队', seats: [2, 3], crystals: 16, cardPoints: 0, effectPoints: 0,
      handPenalty: 0, badgePenalty: 0, cardsInPlay: 0, score: 16, rank: draw ? 1 : 2 },
  ];
}

function endedGame(draw = false): SeasonsGameView {
  const base = seasons.setup(4, { ...seasonsDefaultOptions, mode: 'team' }, createRng('team-ui'), {
    teams: TEAMS,
  });
  const resultScores = scores();
  if (draw) for (const score of resultScores) score.score = 10;
  const resultTeams = draw
    ? teamScores(true).map((team) => ({ ...team, score: 20 }))
    : teamScores();
  const state: SeasonsState = {
    ...base,
    phase: 'ended',
    result: {
      players: resultScores,
      winner: draw ? null : 0,
      draw,
      teams: resultTeams,
      winnerTeam: draw ? null : 0,
    },
  };
  return seasons.view(state, 0, true);
}

function matchView(game: SeasonsGameView, status: 'active' | 'finished' = 'finished') {
  return {
    status,
    winner: game.result?.winner ?? null,
    game,
    players: [0, 1, 2, 3].map((seat) => ({
      seat,
      name: `玩家${seat}`,
      team: seat < 2 ? 0 : 1,
    })),
  } as unknown as StartedMatchView<SeasonsGameView>;
}

describe('seasons 2v2 前端', () => {
  it('headline 按队伍而不是个人座位判断胜负', () => {
    const game = endedGame();
    expect(plugin.headline(matchView(game), 0)).toBe('你赢了');
    expect(plugin.headline(matchView(game), 1)).toBe('你赢了');
    expect(plugin.headline(matchView(game), 2)).toBe('这局输了');
    expect(plugin.headline(matchView(game), null)).toBe('红队 获胜');
  });

  it('队伍总分相同显示平局', () => {
    const game = endedGame(true);
    expect(plugin.headline(matchView(game), 0)).toBe('平局');
    expect(plugin.headline(matchView(game), null)).toBe('平局');
  });

  it('终局结算显示队伍总分与胜队', () => {
    const html = renderToStaticMarkup(
      <FinalScoreDialog game={endedGame()} mySeat={0} nameOf={(seat) => `玩家${seat}`} onClose={() => {}} />,
    );
    expect(html).toContain('红队');
    expect(html).toContain('蓝队');
    expect(html).toContain('红队 获胜');
    expect(html).toContain('ss-final-team-score');
    expect(html).toContain('玩家0');
  });
});
