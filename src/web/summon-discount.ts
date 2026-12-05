import { ELEMENTS, type Element } from '@bgx/seasons/protocol/seasons';

/**
 * 逐次选择费用减免时，已经减掉的元素要从应付费用里扣除，剩下的才是玩家「当前仍需支付」。
 * 反馈 #107：第二次减费询问应显示后者，而不是已减免的元素。
 */
export function remainingCost(
  declared: readonly Element[],
  discounted: readonly Element[],
): Record<Element, number> {
  return Object.fromEntries(ELEMENTS.map((element) => [element,
    declared.filter((item) => item === element).length -
      discounted.filter((item) => item === element).length])) as Record<Element, number>;
}
