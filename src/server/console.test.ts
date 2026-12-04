import { describe, expect, it } from 'vitest';
import {
  seasonsActionSchema, seasonsOptionsSchema, type SeasonsAction,
} from '@bgx/seasons/protocol/seasons';
import { SEASONS_CARDS } from '@bgx/seasons/protocol/seasons-cards-all';
import { createRng } from '@bgx/game-kit/random';
import { seasons, type SeasonsState } from './engine.js';

const ctx = { now: 0, rng: createRng('console-actions') };
const empty = () => ({ water: 0, air: 0, fire: 0, earth: 0 });
function ready(): SeasonsState {
  const state = seasons.setup(2, { consoleMode: ['enabled'] }, createRng('console'));
  return { ...state, phase: 'play', turnOwner: 0, currentPicker: 0, dicePicked: [0, 1],
    pendingChoice: null, pendingCards: null, pendingQueue: [],
    deck: state.deck.filter((card) => card.i !== 73),
    season: { index: 0, dice: [
      { id: 1, letter: 'w', face: 1, pip: 1, rewards: {}, pickedBy: 0 },
      { id: 2, letter: 'w', face: 1, pip: 1, rewards: {}, pickedBy: 1 },
      { id: 3, letter: 'w', face: 1, pip: 1, rewards: {}, pickedBy: null },
    ] },
    players: state.players.map((player) => ({ ...player, hand: [], played: [], cardMarks: {},
      energies: empty(), maxEnergy: 7, gauge: 8, crystals: 100, canTransmute: true, badgesUsed: 0 })),
  };
}
function act(state: SeasonsState, action: SeasonsAction, seat = 0): SeasonsState {
  const result = seasons.reduce(state, seat, action, ctx);
  if (!result.ok) throw new Error(`${result.code}: ${result.message}`);
  return result.state;
}
function bare(state: SeasonsState) {
  const { undo: _undo, actionSeq: _seq, ...rest } = state;
  return rest;
}
const allActions: SeasonsAction[] = [
  { type: 'console-crystals', value: 123 },
  { type: 'console-energy', elements: { ...empty(), water: 1, fire: 2 } },
  { type: 'console-gauge', value: 15 },
  { type: 'console-badges', value: 3 },
  { type: 'console-hand', cardIds: [3, 94] },
];

describe('optional room console and server timing', () => {
  it('defaults off and accepts only the explicit checkbox option', () => {
    const normal = seasons.setup(2, {}, createRng('normal'));
    expect(normal).not.toHaveProperty('consoleEnabled');
    expect(normal).not.toHaveProperty('nextConsoleUid');
    expect(seasons.view(normal, 0).consoleEnabled).toBe(false);
    expect(seasonsOptionsSchema.safeParse({ consoleMode: ['enabled'] }).success).toBe(true);
    for (const consoleMode of [true, 'enabled', ['enabled', 'enabled'], ['unknown']]) {
      expect(seasonsOptionsSchema.safeParse({ consoleMode }).success).toBe(false);
    }
    expect(seasons.view(ready(), 0).canUseConsole).toBe(true);
    expect(seasons.view(ready(), 1).canUseConsole).toBe(false);
    expect(seasons.view(ready(), null).canUseConsole).toBe(false);
  });
  for (const action of allActions) {
    it(`${action.type} rejects wrong timing and forged disabled-room requests without mutations`, () => {
      const choices = { kind: 'branch', key: 'test', choosingSeat: 0,
        options: { branches: [{ id: 'skip', label: '跳过' }] } };
      const blocked: SeasonsState[] = [
        { ...ready(), consoleEnabled: false },
        { ...ready(), consoleEnabled: undefined },
        { ...ready(), phase: 'draft' },
        { ...ready(), phase: 'organize' },
        { ...ready(), phase: 'ended' },
        { ...ready(), turnOwner: 1 },
        { ...ready(), turnOwner: null },
        { ...ready(), pendingChoice: choices },
        { ...ready(), pendingQueue: [choices] },
      ];
      const badge = ready();
      badge.players[0]!.badgeDraw = [{ i: 3, u: 9999 }];
      blocked.push(badge);
      for (const state of blocked) {
        const before = structuredClone(state);
        expect(seasons.view(state, 0).canUseConsole).toBe(false);
        expect(seasons.reduce(state, 0, action, ctx).ok).toBe(false);
        expect(state).toEqual(before);
      }
      expect(seasons.reduce(ready(), 1, action, ctx).ok).toBe(false);
    });
  }
  it('gives every seated player the console during their own idle turn', () => {
    const state = { ...ready(), turnOwner: 1 };
    const next = act(state, { type: 'console-crystals', value: 12 }, 1);
    expect(next.players[1]!.crystals).toBe(12);
    expect(next.players[0]!.crystals).toBe(100);
    expect(next.log.at(-1)!.msg).toBe('玩家 2通过控制台，将水晶数改为 12');
  });
});

describe('console panel edits and public audit log', () => {
  for (const [type, key, max] of [
    ['console-crystals', 'crystals', Number.MAX_SAFE_INTEGER],
    ['console-gauge', 'gauge', 15],
    ['console-badges', 'badgesUsed', 3],
  ] as const) {
    it(`${type} sets rather than adds, validates limits and logs one actual change`, () => {
      for (const value of [0, max]) {
        const initial = ready();
        const next = act(initial, { type, value });
        expect(next.players[0]![key]).toBe(value);
        expect(next.players[1]).toEqual(initial.players[1]);
        expect(next.log).toHaveLength(initial.log.length + 1);
        const entry = next.log.at(-1)!;
        expect(entry.msg).toMatch(/^玩家 1通过控制台，/);
        expect(entry).not.toHaveProperty('seats');
        expect(entry.resolution?.source).toEqual({ seat: 0, label: '控制台' });
        if (value === initial.players[0]![key]) expect(entry.resolution?.changes).toBeUndefined();
        else expect(entry.resolution?.changes).toEqual([expect.objectContaining({
          delta: value - initial.players[0]![key], total: value,
        })]);
      }
      for (const value of [-1, 0.5, NaN, Infinity, max + 1]) {
        const action = { type, value };
        expect(seasonsActionSchema.safeParse(action).success).toBe(false);
        expect(seasons.reduce(ready(), 0, action, ctx).ok).toBe(false);
      }
    });
  }
  it('sets crystals directly even when normal crystal gains would be suppressed', () => {
    const state = ready();
    state.players[0]!.played = [{ i: 88, u: 9088 }];
    const next = act(state, { type: 'console-crystals', value: 234 });
    expect(next.players[0]!.crystals).toBe(234);
    expect(next.players[0]!.played).toEqual(state.players[0]!.played);
  });
  it('records no-op assignments publicly too', () => {
    const state = ready();
    const next = act(state, { type: 'console-crystals', value: 100 });
    expect(next.log).toHaveLength(state.log.length + 1);
    expect(next.log.at(-1)!.msg).toBe('玩家 1通过控制台，将水晶数改为 100');
    expect(next.log.at(-1)!.resolution?.changes).toBeUndefined();
  });
  it('adds reserve elements, uses icon tokens and leaves card storage untouched', () => {
    const state = ready();
    state.players[0]!.energies.water = 2;
    state.players[0]!.played = [{ i: 4, u: 9004, stored: { water: 2 } }];
    const next = act(state, { type: 'console-energy', elements: { water: 1, air: 0, fire: 2, earth: 0 } });
    expect(next.players[0]!.energies).toEqual({ water: 3, air: 0, fire: 2, earth: 0 });
    expect(next.players[0]!.played).toEqual(state.players[0]!.played);
    expect(next.pendingChoice).toBeNull();
    expect(next.log).toHaveLength(state.log.length + 1);
    expect(next.log.at(-1)!.msg).toBe('玩家 1通过控制台，获得 1{{water}}、2{{fire}}');
    expect(next.log.at(-1)!.resolution?.changes).toHaveLength(2);
  });
  it('uses the normal overflow discard choice and keeps its resolution in one undo step', () => {
    const state = ready();
    state.players[0]!.energies.water = 6;
    const pending = act(state, { type: 'console-energy', elements: { ...empty(), fire: 3 } });
    expect(pending.pendingChoice).toMatchObject({ kind: 'energy_discard', choosingSeat: 0,
      options: { amount: 2 } });
    expect(seasons.view(pending, 0).canUseConsole).toBe(false);
    const next = act(pending, { type: 'resolve-choice', choice: { water: 1, fire: 1 } });
    expect(next.players[0]!.energies).toEqual({ water: 5, air: 0, fire: 2, earth: 0 });
    expect(next.pendingChoice).toBeNull();
    expect(next.undo?.frames).toHaveLength(1);
    expect(bare(act(next, { type: 'undo' }))).toEqual(bare(state));
  });
  it('limits each grant to current storage capacity, not merely free slots', () => {
    const state = ready();
    state.players[0]!.maxEnergy = 9;
    state.players[0]!.energies.water = 9;
    const next = act(state, { type: 'console-energy', elements: { ...empty(), fire: 9 } });
    expect(next.pendingChoice?.options.amount).toBe(9);
    for (const elements of [empty(), { ...empty(), fire: 10 }, { ...empty(), fire: -1 },
      { ...empty(), water: 1.5 }, { fire: 1 }, { ...empty(), water: 1, unknown: 1 }]) {
      expect(seasons.reduce(state, 0, { type: 'console-energy', elements } as SeasonsAction, ctx).ok).toBe(false);
    }
  });
});

describe('external console cards remain ordinary unique game instances', () => {
  it('exposes all 94 official definitions independently of room expansions or pool', () => {
    const state = ready();
    expect(SEASONS_CARDS).toHaveLength(94);
    const ids = SEASONS_CARDS.map((card) => card.id);
    const next = act(state, { type: 'console-hand', cardIds: ids });
    expect(next.players[0]!.hand.map((card) => card.i)).toEqual(ids);
    expect(new Set(next.players[0]!.hand.map((card) => card.u)).size).toBe(94);
    expect(next.deck).toEqual(state.deck);
    expect(next.discard).toEqual(state.discard);
    expect(next.drawCount).toBe(state.drawCount);
    expect(next.rngSeed).toBe(state.rngSeed);
    expect(next.rngCursor).toBe(state.rngCursor);
    expect(next.log).toHaveLength(state.log.length + 1);
    for (const card of SEASONS_CARDS) expect(next.log.at(-1)!.msg).toContain(`「${card.nameZh}」`);
  });
  it('never reuses UIDs in any zone, card mark or a previously issued console batch', () => {
    const state = ready();
    state.otusPool = [{ i: 1, u: 9000 }];
    state.players[1]!.library3 = [{ i: 2, u: 10000 }];
    state.players[1]!.cardMarks = { 11000: {} };
    state.nextConsoleUid = 12000;
    const first = act(state, { type: 'console-hand', cardIds: [3] });
    const second = act(first, { type: 'console-hand', cardIds: [3] });
    expect(second.players[0]!.hand).toEqual([{ i: 3, u: 12000 }, { i: 3, u: 12001 }]);
    expect(second.otusPool).toEqual(state.otusPool);
    expect(second.players[1]).toEqual(state.players[1]);
  });
  it('rejects non-official IDs, empty or duplicate batches and forged extra fields', () => {
    for (const cardIds of [[], [222], [0], [95], [1, 1], [1.5], [NaN]]) {
      expect(seasons.reduce(ready(), 0, { type: 'console-hand', cardIds }, ctx).ok).toBe(false);
    }
    expect(seasons.reduce(ready(), 0,
      { type: 'console-hand', cardIds: [3], seat: 1 } as SeasonsAction, ctx).ok).toBe(false);
  });
  it('can summon an injected card using normal costs, entry effects and independent duplicates', () => {
    const state = ready();
    state.players[0]!.energies.earth = 4;
    let next = act(state, { type: 'console-hand', cardIds: [3] });
    next = act(next, { type: 'console-hand', cardIds: [3] });
    const cards = [...next.players[0]!.hand];
    next = act(next, { type: 'summon', cardUid: cards[0]!.u });
    expect(next.players[0]!.energies.earth).toBe(2);
    expect(next.players[0]!.crystals).toBe(109);
    expect(next.players[0]!.hand).toEqual([cards[1]]);
    next = act(next, { type: 'summon', cardUid: cards[1]!.u });
    expect(next.players[0]!.played.map(({ i, u }) => ({ i, u }))).toEqual(cards);
    expect(next.players[0]!.played.every((card) => card.paid?.join() === 'earth,earth')).toBe(true);
    expect(next.players[0]!.energies.earth).toBe(0);
    expect(next.players[0]!.crystals).toBe(118);
  });
  it('does not pretend an external addition was a draw or trigger Speedwall', () => {
    const state = ready();
    state.players[1]!.played = [{ i: 94, u: 9094 }];
    const next = act(state, { type: 'console-hand', cardIds: [3] });
    expect(next.pendingChoice).toBeNull();
    expect(next.pendingQueue).toEqual([]);
    expect(next.drawCount).toBe(state.drawCount);
    expect(next.singleDraws).toEqual(state.singleDraws);
  });
  it('publishes console card names uniformly but does not reveal other hand contents', () => {
    const state = ready();
    state.players[0]!.hand = [{ i: 10, u: 9010 }];
    const next = act(state, { type: 'console-hand', cardIds: [3, 94] });
    const own = seasons.view(next, 0);
    const rival = seasons.view(next, 1);
    const observer = seasons.view(next, null);
    expect(own.players[0]!.hand).toHaveLength(3);
    expect(rival.players[0]!.hand).toBeNull();
    expect(observer.players[0]!.hand).toBeNull();
    expect(own.log).toEqual(rival.log);
    expect(own.log).toEqual(observer.log);
    expect(own.log.at(-1)!.msg).toBe('玩家 1通过控制台，将「土之护符」、「叛逃者斯毕德威」加入手牌');
    expect(own.log.at(-1)!.msg).not.toContain('克罗恩的符咒');
  });
});

describe('console undo and replay integration', () => {
  it('restores all five operations and their public logs in reverse order, then permits a new action', () => {
    const initial = ready();
    let next = initial;
    const snapshots = [initial];
    for (const action of allActions) {
      next = act(next, action);
      snapshots.push(next);
    }
    for (let index = allActions.length - 1; index >= 0; index--) {
      next = act(next, { type: 'undo' });
      expect(bare(next)).toEqual(bare(snapshots[index]!));
    }
    expect(seasons.view(next, 0).canUndo).toBe(false);
    next = act(next, { type: 'console-crystals', value: 9 });
    expect(next.log.at(-1)!.seq).toBe(initial.log.at(-1)!.seq! + 1);
    expect(next.players[0]!.crystals).toBe(9);
  });
  it('projects read-only replay views with the selected player perspective and public console logs', () => {
    const next = act(ready(), { type: 'console-hand', cardIds: [3, 94] });
    const replay = seasons.replay!;
    const snapshot = replay.snapshot(next);
    expect(snapshot).not.toHaveProperty('undo');
    const own = replay.project(snapshot, 0, snapshot.log.length);
    const rival = replay.project(snapshot, 1, snapshot.log.length);
    expect(own.players[0]!.hand).toHaveLength(2);
    expect(rival.players[0]!.hand).toBeNull();
    expect(own.log).toEqual(rival.log);
    expect(own.canUseConsole).toBe(false);
    expect(own.canUndo).toBe(false);
    expect(replay.describe(next).actionSeq).toBe(next.actionSeq);
  });
});
