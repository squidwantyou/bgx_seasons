/** 徽章（权能标记）共用常量：场上徽章格、身份卡扣分与提示文案。 */
export const MAX_BADGES = 3;

export const BADGE_LABEL: Record<1 | 2 | 3 | 4, string> = {
  1: '换能量',
  2: '能量换水晶',
  3: '召唤等级 +1',
  4: '抽卡升级',
};

/** 使用 0/1/2/3 枚徽章分别扣 0/5/12/20 分。 */
export const BADGE_PENALTY = [0, 5, 12, 20] as const;

export type BadgeType = 1 | 2 | 3 | 4;
