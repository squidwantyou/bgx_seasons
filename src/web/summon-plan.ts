import {
  ELEMENTS,
  type Element,
  type SeasonsCardCost,
  type SeasonsCardDef,
  type SeasonsPlayerView,
} from '@bgx/seasons/protocol/seasons';
import { CARD_BY_ID } from '@bgx/seasons/protocol/seasons-cards-all';

export type SummonStep = 'declare' | 'discount' | 'pay';

/** 卡面费用与按人数追加的费用段合并；缺省元素为 0。 */
export function printedSummonCost(def: SeasonsCardDef, playerCount: number): SeasonsCardCost {
  return {
    ...def.cost,
    ...def.costByPlayers?.[String(playerCount) as '2' | '3' | '4'],
  };
}

export function summonEnergyCost(cost: SeasonsCardCost): number {
  return ELEMENTS.reduce((sum, element) => sum + cost[element], 0);
}

/** 水晶球（#93）在场时，声望低于 12 的牌改为 5 水晶、免元素。 */
export function summonUsesOrb(def: SeasonsCardDef, player: SeasonsPlayerView): boolean {
  return def.points < 12 &&
    player.played.some((item) => item.i === 93 && !item.lockedBy);
}

/** 是否存在需要玩家决定的召唤费用分支（声明、减费或卡上元素支付）。 */
export function summonHasChoice(
  def: SeasonsCardDef,
  player: SeasonsPlayerView,
  playerCount: number,
  winterStaff: boolean,
): boolean {
  if (summonUsesOrb(def, player)) return false;
  const cost = printedSummonCost(def, playerCount);
  const energyCost = summonEnergyCost(cost);
  if (def.costFlexible) return true;
  if (energyCost <= 0) return false;
  if (winterStaff && cost.earth > 0) return true;
  return player.played.some((item) => {
    if (item.lockedBy) return false;
    const abilities = CARD_BY_ID.get(item.i)?.effect?.abilities ?? [];
    return (energyCost > 1 && abilities.some((ability) => ability.kind === 'cost_reduction')) ||
      (abilities.some((ability) => ability.kind === 'reserve_slot') &&
        !abilities.some((ability) => ability.kind === 'sealed_energy') &&
        ELEMENTS.some((element) => (item.stored?.[element] ?? 0) > 0 && cost[element] > 0));
  });
}

/** 打开召唤面板时先进入哪一步；只在 `summonHasChoice` 为真时调用。 */
export function initialSummonStep(
  def: SeasonsCardDef,
  player: SeasonsPlayerView,
  playerCount: number,
): SummonStep {
  if (def.costFlexible) return 'declare';
  const energyCost = summonEnergyCost(printedSummonCost(def, playerCount));
  const hasReduction = player.played.some((item) =>
    !item.lockedBy && CARD_BY_ID.get(item.i)?.effect?.abilities?.some((ability) => ability.kind === 'cost_reduction'));
  return energyCost > 1 && hasReduction ? 'discount' : 'pay';
}

/**
 * 声明费用减去已选减费后的剩余费用。
 * 灵活费用按玩家声明的元素计数，固定费用按卡面/人数费用计算。
 */
export function remainingSummonCost(
  def: SeasonsCardDef,
  playerCount: number,
  discounts: readonly Element[],
  declared: readonly Element[],
): SeasonsCardCost {
  const printed = printedSummonCost(def, playerCount);
  const result = { ...printed };
  for (const element of ELEMENTS) {
    const base = def.costFlexible
      ? declared.filter((item) => item === element).length
      : printed[element];
    result[element] = base - discounts.filter((item) => item === element).length;
  }
  return result;
}

/** 剩余费用必须从卡上储存元素支付吗（冬季权杖的土元素或储元素卡）。 */
export function summonNeedsPaymentChoice(
  player: SeasonsPlayerView,
  winterStaff: boolean,
  remaining: SeasonsCardCost,
): boolean {
  if (winterStaff && remaining.earth > 0) return true;
  return player.played.some((card) => {
    const abilities = CARD_BY_ID.get(card.i)?.effect?.abilities ?? [];
    return !card.lockedBy &&
      abilities.some((ability) => ability.kind === 'reserve_slot') &&
      !abilities.some((ability) => ability.kind === 'sealed_energy') &&
      ELEMENTS.some((element) => remaining[element] > 0 && (card.stored?.[element] ?? 0) > 0);
  });
}
