/**
 * 反馈 #155：轮抽后的三年组牌改成固定 3×3 槽位。
 *
 * 九年三列、每列三张。确认前可任意调整：点空位放入、点已有牌与选中牌交换，
 * 满三年之间也能直接互换，不必先撤回。这里只放纯函数，面板只负责渲染与发动作。
 */

export type OrganizeSlots = (number | null)[][];

export function emptyOrganizeSlots(): OrganizeSlots {
  return [
    [null, null, null],
    [null, null, null],
    [null, null, null],
  ];
}

/** 从服务端已存的第 1/2 年恢复槽位；已完成时把第 3 年也填回去（刷新/重连）。 */
export function initialOrganizeSlots(
  year1: readonly number[],
  year2: readonly number[],
  year3: readonly number[],
  done: boolean,
): OrganizeSlots {
  const slots = emptyOrganizeSlots();
  year1.slice(0, 3).forEach((uid, index) => { slots[0]![index] = uid; });
  year2.slice(0, 3).forEach((uid, index) => { slots[1]![index] = uid; });
  if (done) year3.slice(0, 3).forEach((uid, index) => { slots[2]![index] = uid; });
  return slots;
}

/**
 * 把已选牌放到 (year, index)。目标格已有别的牌时两者交换；目标为空则移动；
 * 选中牌还在待分派区时，目标格原来的牌退回待分派区。
 */
export function placeOrganizeCard(
  slots: OrganizeSlots,
  selected: number,
  year: number,
  index: number,
): OrganizeSlots {
  if (!slots[year] || index < 0 || index > 2) return slots;
  const target = slots[year]![index] ?? null;
  if (target === selected) return slots;
  const next = slots.map((row) => [...row]);
  for (const row of next) {
    const at = row.indexOf(selected);
    if (at >= 0) row[at] = target;
  }
  next[year]![index] = selected;
  return next;
}

/** 把一张牌从槽位撤回待分派区。 */
export function removeOrganizeCard(slots: OrganizeSlots, uid: number): OrganizeSlots {
  return slots.map((row) => row.map((slot) => (slot === uid ? null : slot)));
}

/** 3×3 全部填满才允许确认；否则返回 null。 */
export function organizeYears(
  slots: OrganizeSlots,
): [[number, number, number], [number, number, number], [number, number, number]] | null {
  if (slots.length !== 3) return null;
  const years: [number, number, number][] = [];
  for (const row of slots) {
    if (row.length !== 3 || row.some((uid) => uid === null)) return null;
    years.push(row as [number, number, number]);
  }
  return years as [[number, number, number], [number, number, number], [number, number, number]];
}

/** 已分派 uid 集合之外的牌就是待分派区。 */
export function organizePool(drafted: readonly number[], slots: OrganizeSlots): number[] {
  const assigned = new Set(slots.flat().filter((uid): uid is number => uid !== null));
  return drafted.filter((uid) => !assigned.has(uid));
}
