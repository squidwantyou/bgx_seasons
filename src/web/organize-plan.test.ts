import { describe, expect, it } from 'vitest';
import {
  initialOrganizeSlots,
  organizePool,
  organizeYears,
  placeOrganizeCard,
  removeOrganizeCard,
} from './organize-plan';

describe('organize-plan（反馈 #155：三年同时分派）', () => {
  it('从服务端已存的第 1/2 年恢复；完成时才把第 3 年也填回', () => {
    const partial = initialOrganizeSlots([1, 2, 3], [4, 5], [6, 7, 8], false);
    expect(partial).toEqual([[1, 2, 3], [4, 5, null], [null, null, null]]);

    const done = initialOrganizeSlots([1, 2, 3], [4, 5, 6], [7, 8, 9], true);
    expect(done).toEqual([[1, 2, 3], [4, 5, 6], [7, 8, 9]]);
  });

  it('空位放入、满位交换，待分派牌顶掉目标牌时目标牌回到待分派', () => {
    const base = initialOrganizeSlots([1, 2], [3], [], false);
    const placed = placeOrganizeCard(base, 9, 0, 2);
    expect(placed[0]).toEqual([1, 2, 9]);
    expect(organizePool([1, 2, 3, 4, 9], placed)).toEqual([4]);

    // 9 与第 2 年的 3 交换：满三年之间也能调整。
    const swapped = placeOrganizeCard(placed, 9, 1, 0);
    expect(swapped[0]).toEqual([1, 2, 3]);
    expect(swapped[1]).toEqual([9, null, null]);

    // 待分派区的 4 放进已满的格子：目标牌被顶回待分派。
    const replaced = placeOrganizeCard(swapped, 4, 0, 0);
    expect(replaced[0]).toEqual([4, 2, 3]);
    expect(organizePool([1, 2, 3, 4, 9], replaced)).toEqual([1]);
  });

  it('撤回后回到待分派；3×3 未填满不能确认', () => {
    const full = initialOrganizeSlots([1, 2, 3], [4, 5, 6], [7, 8, 9], true);
    expect(organizeYears(full)).toEqual([[1, 2, 3], [4, 5, 6], [7, 8, 9]]);

    const missing = removeOrganizeCard(full, 5);
    expect(missing[1]).toEqual([4, null, 6]);
    expect(organizeYears(missing)).toBeNull();
    expect(organizePool([1, 2, 3, 4, 5, 6, 7, 8, 9], missing)).toEqual([5]);
  });
});
