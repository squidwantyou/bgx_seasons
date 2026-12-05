import { describe, expect, it } from 'vitest';
import { remainingCost } from './summon-discount';

describe('remainingCost (#107)', () => {
  it('减免一个元素后，剩余费用不再包含它', () => {
    expect(remainingCost(['water', 'air', 'earth'], ['earth'])).toEqual({
      water: 1, air: 1, fire: 0, earth: 0,
    });
  });

  it('两次减免后只剩最后一种元素', () => {
    expect(remainingCost(['water', 'air', 'earth'], ['earth', 'water'])).toEqual({
      water: 0, air: 1, fire: 0, earth: 0,
    });
  });

  it('同种元素多份费用时只扣一份', () => {
    expect(remainingCost(['water', 'water', 'air'], ['water'])).toEqual({
      water: 1, air: 1, fire: 0, earth: 0,
    });
  });
});
