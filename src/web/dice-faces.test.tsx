/**
 * 反馈 #147：骰子另外五面过去只有右键入口，手机上等于没有，玩家看不到。
 *
 * 现在每颗骰子右上角有常驻「六」按钮（`.ss-die-faces`，点骰子本体仍然是选骰），
 * 骰面参考弹窗里把六面放大，并高亮当前朝上的那一面。
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { MatchView } from '@bgx/protocol';
import { seasons, type SeasonsState } from '@bgx/seasons/server/engine';
import type { SeasonsGameView } from '@bgx/seasons/protocol/seasons';
import { createRng } from '@bgx/game-kit/random';
import { SeasonsPanel } from './Panel';
import { DiceReference } from './DiceReference';

function ready(): SeasonsState {
  const state = seasons.setup(
    2,
    { extensions: ['base', 'ext1', 'ext2', 'promo'] },
    createRng('dice-faces'),
  );
  return {
    ...state,
    phase: 'play',
    turnOwner: 0,
    currentPicker: 0,
    dicePicked: [0, 1],
    pendingChoice: null,
    pendingCards: null,
    pendingQueue: [],
    season: {
      index: 0,
      dice: [
        { id: 1, letter: 'w', face: 2, pip: 1, rewards: {}, pickedBy: 0 },
        { id: 2, letter: 'w', face: 3, pip: 2, rewards: {}, pickedBy: 1 },
        { id: 3, letter: 'w', face: 1, pip: 3, rewards: {}, pickedBy: null },
      ],
    },
    players: state.players.map((player) => ({
      ...player,
      hand: [],
      played: [],
      cardMarks: {},
      energies: { water: 4, air: 4, fire: 4, earth: 4 },
      maxEnergy: 30,
      gauge: 8,
      crystals: 100,
      canTransmute: true,
      badgesUsed: 0,
      activatedThisTurn: [],
    })),
  };
}

function renderPanel(): string {
  const state = ready();
  const game = seasons.view(state, 0, true);
  const view: MatchView<SeasonsGameView> & { game: SeasonsGameView } = {
    matchId: 'dice-faces',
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

describe('骰面入口 (#147)', () => {
  it('每颗骰子都有常驻的六面按钮，且不替换原本的选骰按钮', () => {
    const html = renderPanel();
    expect(html.match(/class="ss-die-faces"/g)).toHaveLength(3);
    expect(html.match(/class="ss-die ss-die-w/g)).toHaveLength(3);
    expect(html).toContain('查看骰子 W 第 1 颗的六面');
    expect(html).toContain('查看骰子 W 第 3 颗的六面');
  });

  it('骰面参考列出六面，并高亮当前朝上的那一面', () => {
    const die = seasons.view(ready(), 0, true).dice[1]!;
    expect(die.face).toBe(3);
    expect(die.faces).toHaveLength(6);
    const html = renderToStaticMarkup(<DiceReference die={die} onClose={() => {}} />);
    expect(html.match(/ss-dice-reference-row/g)).toHaveLength(6);
    expect(html.match(/ss-reference-current/g)).toHaveLength(1);
    expect(html).toContain('朝上的第 3 面已高亮');
    expect(html).toContain('朝上 · 推进');
  });
});
