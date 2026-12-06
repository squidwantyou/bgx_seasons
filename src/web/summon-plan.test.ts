import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from '@bgx/seasons/protocol/seasons-cards-all';
import type { SeasonsCardView, SeasonsPlayerView } from '@bgx/seasons/protocol/seasons';
import {
  initialSummonStep,
  printedSummonCost,
  remainingSummonCost,
  summonHasChoice,
  summonNeedsPaymentChoice,
} from './summon-plan';

const card = (i: number, extra: Partial<SeasonsCardView> = {}): SeasonsCardView =>
  ({ i, u: 1000 + i, ...extra }) as SeasonsCardView;
const player = (played: SeasonsCardView[] = []): SeasonsPlayerView =>
  ({ played } as SeasonsPlayerView);
const def = (i: number) => CARD_BY_ID.get(i)!;

describe('summon plan', () => {
  it('merges per-player cost and computes energy total', () => {
    expect(printedSummonCost(def(1), 2)).toMatchObject({ air: 2, crystal: 0 });
  });

  it('only asks for choices when a modifier actually applies', () => {
    expect(summonHasChoice(def(1), player(), 2, false)).toBe(false);
    expect(summonHasChoice(def(20), player([card(20)]), 2, false)).toBe(true);
    expect(summonHasChoice(def(20), player(), 2, true)).toBe(true);
    expect(summonHasChoice(def(31), player(), 2, false)).toBe(true);
  });

  it('never asks for a choice when the crystal orb covers the summon', () => {
    expect(summonHasChoice(def(1), player([card(93)]), 2, false)).toBe(false);
    expect(summonHasChoice(def(31), player([card(93)]), 2, false)).toBe(false);
  });

  it('starts at the step that matches the first decision', () => {
    expect(initialSummonStep(def(31), player(), 2)).toBe('declare');
    expect(initialSummonStep(def(20), player([card(20)]), 2)).toBe('discount');
    expect(initialSummonStep(def(1), player(), 2)).toBe('pay');
  });

  it('subtracts discounts per element and respects declared flexible cost', () => {
    expect(remainingSummonCost(def(1), 2, ['air'], [])).toMatchObject({ air: 1, crystal: 0 });
    expect(remainingSummonCost(def(31), 2, ['water'], ['water', 'fire']))
      .toMatchObject({ water: 0, fire: 1, air: 0, earth: 0 });
  });

  it('detects payments that must come from cards or winter staff', () => {
    const remaining = remainingSummonCost(def(20), 2, [], []);
    expect(summonNeedsPaymentChoice(player(), true, remaining)).toBe(true);
    expect(summonNeedsPaymentChoice(player([card(31, { stored: { water: 1 } })]), false,
      { water: 1, air: 0, fire: 0, earth: 0, crystal: 0 })).toBe(true);
    expect(summonNeedsPaymentChoice(player([card(31, { stored: { water: 1 }, lockedBy: 9 })]), false,
      { water: 1, air: 0, fire: 0, earth: 0, crystal: 0 })).toBe(false);
    expect(summonNeedsPaymentChoice(player([card(35, { stored: { water: 1 } })]), false,
      { water: 1, air: 0, fire: 0, earth: 0, crystal: 0 })).toBe(false);
  });
});
