import { ELEMENTS, seasonsActionSchema, type SeasonsAction } from '@bgx/seasons/protocol/seasons';
import { SEASONS_CARDS } from '@bgx/seasons/protocol/seasons-cards-all';
import type { ReduceResult } from '@bgx/game-kit/server';
import type { SeasonsState } from '../engine.js';
import { energyLogText, logPlayerChanges, playerLogName, pushLog } from './state.js';

type ConsoleAction = Extract<SeasonsAction, { type: `console-${string}` }>;
const CARD_IDS = new Set(SEASONS_CARDS.map((card) => card.id));

export function canUseConsole(state: SeasonsState, seat: number | null): boolean {
  return state.consoleEnabled === true && seat !== null && !!state.players[seat] &&
    state.phase === 'play' && state.turnOwner === seat && !state.pendingChoice &&
    state.pendingQueue.length === 0 && !state.players.some((player) => player.badgeDraw?.length);
}

export function reduceConsole(state: SeasonsState, seat: number, action: ConsoleAction): ReduceResult<SeasonsState> {
  if (!canUseConsole(state, seat)) {
    return { ok: false, code: 'console_unavailable', message: '控制台仅限启用控制台的对局，在本人回合空闲时使用' };
  }
  if (!seasonsActionSchema.safeParse(action).success) {
    return { ok: false, code: 'invalid_console', message: '控制台输入不合法' };
  }
  const player = state.players[seat]!;
  const updatePlayer = (values: Partial<typeof player>): SeasonsState => ({
    ...state, players: state.players.map((owner) => owner.seat === seat ? { ...owner, ...values } : owner),
  });
  let next = state;
  let summary: string;
  switch (action.type) {
    case 'console-crystals':
      next = updatePlayer({ crystals: action.value });
      summary = `将水晶数改为 ${action.value}`;
      break;
    case 'console-gauge':
      next = updatePlayer({ gauge: action.value });
      summary = `将召唤等级修改为 ${action.value}`;
      break;
    case 'console-badges':
      next = updatePlayer({ badgesUsed: action.value });
      summary = `将徽章使用次数修改为 ${action.value}`;
      break;
    case 'console-energy': {
      const total = ELEMENTS.reduce((sum, element) => sum + action.elements[element], 0);
      if (!Number.isSafeInteger(total) || total < 1 || total > player.maxEnergy) {
        return { ok: false, code: 'invalid_console', message: `本次获得元素总数须为 1 至 ${player.maxEnergy}` };
      }
      next = updatePlayer({
        energies: {
          water: player.energies.water + action.elements.water,
          air: player.energies.air + action.elements.air,
          fire: player.energies.fire + action.elements.fire,
          earth: player.energies.earth + action.elements.earth,
        },
      });
      summary = `获得 ${energyLogText(action.elements)}`;
      break;
    }
    case 'console-hand': {
      if (new Set(action.cardIds).size !== action.cardIds.length || action.cardIds.some((id) => !CARD_IDS.has(id))) {
        return { ok: false, code: 'invalid_console', message: '请选择正式卡表中的卡牌' };
      }
      // Include every zone, even retained draft references, and never reuse an externally issued UID.
      let uid = state.nextConsoleUid ?? 1;
      const refs = [
        ...state.deck, ...state.discard, ...(state.otusPool ?? []), ...(state.pendingCards ?? []),
        ...state.players.flatMap((owner) => [
          ...owner.hand, ...owner.played, ...owner.library2, ...owner.library3,
          ...owner.draftHand, ...owner.drafted, ...(owner.badgeDraw ?? []),
        ]),
      ];
      for (const card of refs) uid = Math.max(uid, card.u + 1);
      for (const owner of state.players) {
        for (const key of Object.keys(owner.cardMarks ?? {})) uid = Math.max(uid, Number(key) + 1);
      }
      if (!Number.isSafeInteger(uid + action.cardIds.length)) {
        return { ok: false, code: 'invalid_console', message: '卡牌实例编号已达到上限' };
      }
      const cards = action.cardIds.map((i) => ({ i, u: uid++ }));
      next = { ...updatePlayer({ hand: [...player.hand, ...cards] }), nextConsoleUid: uid };
      summary = `将${action.cardIds.map((id) => `「${SEASONS_CARDS.find((card) => card.id === id)!.nameZh}」`).join('、')}加入手牌`;
      break;
    }
  }
  const changes = logPlayerChanges(state, next).log.slice(state.log.length)
    .flatMap((entry) => entry.resolution?.changes ?? []);
  const log = pushLog(state.log, 'effect', `${playerLogName(seat)}通过控制台，${summary}`);
  log[log.length - 1] = { ...log[log.length - 1]!,
    resolution: { v: 1, source: { seat, label: '控制台' }, timing: 'action',
      ...(changes.length ? { changes } : {}) } };
  next = { ...next, log };
  return { ok: true, state: next, events: [{ type: 'console', seat, operation: action.type }] };
}
