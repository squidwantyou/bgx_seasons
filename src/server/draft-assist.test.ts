import { describe, expect, it } from 'vitest';
import { seasonsDefaultOptions } from '@bgx/seasons/protocol/seasons';
import { createRng } from '@bgx/game-kit/random';
import { seasons, type SeasonsState } from './engine.js';

function draftAll(playerCount: number, seed = 'draft-assist') {
  const ctx = { now: 0, rng: createRng(seed) };
  let state = seasons.setup(playerCount, seasonsDefaultOptions, createRng(seed));
  // picks[round][seat] = uid
  const picks: number[][] = [];
  for (let round = 1; round <= 9; round++) {
    picks[round] = [];
    for (let seat = 0; seat < playerCount; seat++) {
      const card = state.players[seat]!.draftHand[0]!;
      picks[round]![seat] = card.u;
      const result = seasons.reduce(state, seat, { type: 'draft-pick', cardUid: card.u }, ctx);
      if (!result.ok) throw new Error(`draft-pick 失败：${result.code} ${result.message}`);
      state = result.state;
    }
  }
  return { state, picks };
}

function pickRound(state: SeasonsState, playerCount: number, seed: string): SeasonsState {
  const ctx = { now: 0, rng: createRng(seed) };
  let next = state;
  for (let seat = 0; seat < playerCount; seat++) {
    const card = next.players[seat]!.draftHand[0]!;
    const result = seasons.reduce(next, seat, { type: 'draft-pick', cardUid: card.u }, ctx);
    expect(result.ok).toBe(true);
    next = result.state;
  }
  return next;
}

describe('轮抽情报', () => {
  it('二人局：每名玩家都能推断出对方第 2–9 抓，第 1 抓无法推断', () => {
    const { state, picks } = draftAll(2);
    const expectedRounds = [2, 3, 4, 5, 6, 7, 8, 9];
    for (const seat of [0, 1]) {
      const other = 1 - seat;
      const info = seasons.view(state, seat).draftInfo!;
      expect(info.seat).toBe(seat);
      expect(info.playerCount).toBe(2);
      expect(info.unknownCount).toBe(1);
      expect(info.groups).toHaveLength(8);
      const byRound = new Map(info.groups.map((group) => [group.rounds[0]!, group]));
      for (const round of expectedRounds) {
        const group = byRound.get(round);
        expect(group).toBeDefined();
        expect(group!.cards).toHaveLength(1);
        expect(group!.rounds).toEqual([round]);
        expect(group!.seats).toEqual([other]);
        expect(group!.cards[0]!.u).toBe(picks[round]![other]);
        expect(group!.cards[0]!.u).not.toBe(picks[round]![seat]);
      }
      expect(info.groups.flatMap((group) => group.cards).map((card) => card.u))
        .not.toContain(picks[1]![other]);
    }
  });

  it('二人局：轮抽进行中就能看到已经推断出的抓牌', () => {
    let state = seasons.setup(2, seasonsDefaultOptions, createRng('mid-draft'));
    // 第 1 轮后手牌还没回到手中，暂时没有可推断的抓牌。
    state = pickRound(state, 2, 'mid-draft');
    expect(seasons.view(state, 0).draftInfo?.groups).toEqual([]);
    const beforeRound2 = state.players[1]!.draftHand;
    const round2Pick = beforeRound2[0]!;
    state = pickRound(state, 2, 'mid-draft');
    const info = seasons.view(state, 0).draftInfo!;
    expect(info.groups).toHaveLength(1);
    expect(info.groups[0]!.rounds).toEqual([2]);
    expect(info.groups[0]!.seats).toEqual([1]);
    expect(info.groups[0]!.cards[0]!.u).toBe(round2Pick.u);
  });

  it('三人局：每组的牌正好对应其中一轮被对应座位拿走的牌', () => {
    const { state, picks } = draftAll(3, 'draft-assist-3p');
    for (let seat = 0; seat < 3; seat++) {
      const info = seasons.view(state, seat).draftInfo!;
      expect(info.unknownCount).toBe(3);
      const seen = new Set<number>();
      for (const group of info.groups) {
        expect(group.cards.length).toBeGreaterThan(0);
        expect(group.cards).toHaveLength(group.rounds.length);
        expect(group.cards).toHaveLength(group.seats.length);
        group.rounds.forEach((round, index) => {
          expect(group.seats[index]).not.toBe(seat);
          expect(group.cards[index]!.u).toBe(picks[round]![group.seats[index]!]);
          expect(seen.has(group.cards[index]!.u)).toBe(false);
          seen.add(group.cards[index]!.u);
          expect(group.cards[index]!.u).not.toBe(picks[round]![seat]);
        });
      }
      expect(seen.size).toBe(15);
    }
  });

  it('四人局：每人推断出 21 张其他玩家的拿牌', () => {
    const { state, picks } = draftAll(4, 'draft-assist-4p');
    for (let seat = 0; seat < 4; seat++) {
      const info = seasons.view(state, seat).draftInfo!;
      expect(info.unknownCount).toBe(6);
      const cards = info.groups.flatMap((group) => group.cards);
      expect(cards).toHaveLength(21);
      expect(new Set(cards.map((card) => card.u)).size).toBe(21);
      for (const group of info.groups) {
        group.rounds.forEach((round, index) => {
          const cardSeat = group.seats[index]!;
          expect(cardSeat).not.toBe(seat);
          expect(group.cards[index]!.u).toBe(picks[round]![cardSeat]);
        });
      }
    }
  });

  it('旁观者看不到轮抽情报，天命局和旧存档也没有', () => {
    const { state } = draftAll(3, 'privacy');
    expect(seasons.view(state, null).draftInfo).toBeUndefined();

    const fate = seasons.setup(3, { ...seasonsDefaultOptions, opening: 'fate' },
      createRng('fate'));
    for (let seat = 0; seat < 3; seat++) {
      expect(seasons.view(fate, seat).draftInfo).toBeUndefined();
    }

    const legacy: SeasonsState = { ...state };
    delete legacy.draftKnowledge;
    expect(seasons.view(legacy, 0).draftInfo).toBeUndefined();
  });

  it('每个座位的轮抽情报彼此独立', () => {
    const { state } = draftAll(4, 'private');
    const a = seasons.view(state, 0).draftInfo!;
    const b = seasons.view(state, 1).draftInfo!;
    const ownA = state.players[0]!.drafted.map((card) => card.u);
    const ownB = state.players[1]!.drafted.map((card) => card.u);
    const cardsA = a.groups.flatMap((group) => group.cards).map((card) => card.u);
    const cardsB = b.groups.flatMap((group) => group.cards).map((card) => card.u);
    // A 的推断里只会出现其他人的牌，B 亦然。
    expect(cardsA.some((uid) => ownA.includes(uid))).toBe(false);
    expect(cardsB.some((uid) => ownB.includes(uid))).toBe(false);
    // 两份情报不同：各自包含对方的拿牌。
    expect(cardsA.some((uid) => ownB.includes(uid))).toBe(true);
    expect(cardsB.some((uid) => ownA.includes(uid))).toBe(true);
  });
});
