import {
  useEffect,
  useCallback,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { CARD_BY_ID } from '@bgx/seasons/protocol/seasons-cards-all';
import { Terminal, Undo2 } from 'lucide-react';
import {
  ELEMENTS,
  type Element,
  type SeasonsAction,
  type SeasonsCardView,
  type SeasonsDieView,
  type SeasonsElementSource,
  type SeasonsGameView,
  type SeasonsPlayerView,
} from '@bgx/seasons/protocol/seasons';
import type { GamePanelProps } from '@bgx/game-kit/web';
import { cardArt, dieArt, elementArt, tableArt } from './art';
import { CARD_COPY } from './card-copy';
import { ChoiceModal } from './ChoiceModal';
import { TableCard, CardInspection, CardMarkerSources, type MarkerSource } from './cards/TableCard';
import { InspectionDetail } from './cards/InspectionDetail';
import { ReserveBank, payableSources, sourceKey } from './ReserveBank';
import { PlayerIdentity } from './PlayerIdentity';
import { SeasonCapsule } from './SeasonCapsule';
import { BADGE_PENALTY, type BadgeType } from './badges';
import { ElementAllocation } from './ElementAllocation';
import { ElementCost } from './energy/ElementStack';
import { remainingCost } from './summon-discount';
import { initialSummonStep, remainingSummonCost, summonHasChoice, summonNeedsPaymentChoice } from './summon-plan';
import {
  initialOrganizeSlots,
  organizePool,
  organizeYears,
  placeOrganizeCard,
  removeOrganizeCard,
} from './organize-plan';
import { DiceReference } from './DiceReference';
import { LogPanel } from './LogPanel';
import { useSeasonsReplay } from './ReplayControls';
import { FeedbackDialog } from '@bgx/game-kit/feedback';
import { FinalScoreDialog } from './FinalScoreDialog';
import { ConsoleDialog } from './ConsoleDialog';
import { Glossary } from './Glossary';
import { DraftIntelDialog } from './DraftIntelDialog';
import './styles.css';
import './table.css';
import './score-controls.css';
import './replay-payment.css';
import './console.css';

const seatLabel = (seat: number) => `座位 ${seat + 1}`;
const ELEMENT_NAME: Record<Element, string> = {
  water: '水',
  air: '风',
  fire: '火',
  earth: '土',
};


function sourceCount(
  player: SeasonsPlayerView,
  element: Element,
  selected: readonly SeasonsElementSource[],
  cardUid: number,
): number {
  const used = selected.filter(
    (source) => source.element === element && (source.cardUid ?? 0) === cardUid,
  ).length;
  if (cardUid === 0) return player.energies[element] - used;
  const card = player.played.find((item) => item.u === cardUid);
  return (card?.stored?.[element] ?? 0) - used;
}

/** 中央三块空白年牌的中心；只叠数字与描边，不覆盖牌面。 */

/** 官方四季盘（400 基准）：12 个月份数字在盘缘上的位置（1 月约在 1 点钟，顺时针）。 */
const WHEEL_BASIS = 400;
const MONTH_PLACEMENT = [
  [246, 28], [326, 74], [372, 154], [372, 246],
  [326, 326], [246, 372], [154, 372], [74, 326],
  [28, 246], [28, 154], [74, 74], [154, 28],
] as const;
const YEAR_NUMERALS = ['I', 'II', 'III', 'IV'] as const;

type DrawDecision = {
  cards: SeasonsCardView[];
  keep: number;
  titled: string;
};

function cardName(id: number): string {
  return CARD_COPY[id]?.nameZh ?? CARD_BY_ID.get(id)?.nameZh ?? `卡牌 #${id}`;
}

function isActivatable(id: number): boolean {
  const effect = CARD_BY_ID.get(id)?.effect;
  return Boolean(effect && (effect.trigger === 'activation' || effect.triggers.includes('activation')));
}

function abilityOptions(id: number): { key: string; label: string }[] {
  return (CARD_BY_ID.get(id)?.effect?.abilities ?? [])
    .filter((ability) => ability.kind === 'activation_ability' && ability.key)
    .map((ability) => ({ key: ability.key!, label: ability.label ?? ability.key! }));
}

function playerName(view: GamePanelProps<SeasonsGameView>['view'], seat: number): string {
  return view.players.find((player) => player.seat === seat)?.name ?? `玩家 ${seat + 1}`;
}

function CardFace(props: {
  card: SeasonsCardView; onClick?: () => void; disabled?: boolean; selected?: boolean; label?: string;
  onInspect?: (card: SeasonsCardView, x: number, y: number) => void;
  reserve?: Partial<Record<Element, number>>;
}) { return <TableCard {...props} />; }

function AbilityPicker({
  card,
  onPick,
  onCancel,
}: {
  card: SeasonsCardView;
  onPick: (key: string) => void;
  onCancel: () => void;
}) {
  return (
    <div className="ss-inline-choice" role="group" aria-label="选择激活效果">
        <h3>选择激活效果 · {cardName(card.i)}</h3>
        <div className="ss-modal-actions ss-modal-column">
          {abilityOptions(card.i).map((ability) => (
            <button type="button" className="ss-button" key={ability.key} onClick={() => onPick(ability.key)}
              disabled={!!card.activationErrors?.[ability.key]} title={card.activationErrors?.[ability.key]}>
              {ability.label}
              {card.activationErrors?.[ability.key] && <small>{card.activationErrors[ability.key]}</small>}
            </button>
          ))}
          <button type="button" className="ss-button ss-button-ghost" onClick={onCancel}>取消</button>
        </div>
    </div>
  );
}

function OrganizeBoard({
  drafted,
  year1,
  year2,
  year3,
  done,
  active,
  onConfirm,
  onReset,
  onInspect,
}: {
  drafted: SeasonsCardView[];
  year1: number[];
  year2: number[];
  year3: SeasonsCardView[];
  done: boolean;
  active: boolean;
  onConfirm: (years: [number, number, number][]) => void;
  onReset: () => void;
  onInspect?: (card: SeasonsCardView, x: number, y: number) => void;
}) {
  // 反馈 #155：三年同时分派、确认前可任意调整。槽位固定 3×3，空格可放入，
  // 点已有的牌则与之交换——满三年之间也能互换，不必先撤回。
  const [slots, setSlots] = useState(() =>
    initialOrganizeSlots(year1, year2, year3.map((card) => card.u), done));
  const [selected, setSelected] = useState<number | null>(null);
  const locked = done || !active;
  const byUid = new Map(drafted.map((card) => [card.u, card]));
  const pool = organizePool(drafted.map((card) => card.u), slots);
  const years = organizeYears(slots);
  const assigned = new Set(slots.flat().filter((uid): uid is number => uid !== null));

  const tapSlot = (year: number, index: number) => {
    if (locked) return;
    const target = slots[year]?.[index] ?? null;
    if (selected === null) {
      if (target !== null) setSelected(target);
      return;
    }
    if (target === selected) {
      setSelected(null);
      return;
    }
    setSlots(placeOrganizeCard(slots, selected, year, index));
    setSelected(null);
  };

  const returnToPool = () => {
    if (selected === null || locked) return;
    setSlots(removeOrganizeCard(slots, selected));
    setSelected(null);
  };

  const reset = () => {
    if (locked) return;
    setSlots(initialOrganizeSlots([], [], [], false));
    setSelected(null);
  };

  const confirm = () => {
    if (locked || !years) return;
    onConfirm(years);
  };

  const headings = ['第 1 年', '第 2 年', '第 3 年'];
  const subheadings = ['起始手牌', '牌库', '牌库'];
  return (
    <div className={`ss-organize-board${locked ? ' ss-organize-locked' : ''}`}>
      <p className="ss-organize-hint" role="status">
        {done
          ? '三年已锁定，等待其他玩家完成组牌；其他玩家尚未全部锁定前可点「修改组牌」撤回重选。'
          : !active
            ? '组牌暂不可操作。'
            : selected !== null
              ? '已选一张牌：点年份里的空位放入，点已有牌则与该位置的牌交换，或点「放回待分派」。'
              : '点一张牌，再点年份里的牌位分派；确认前可任意调整，最后按确认键锁定。'}
      </p>
      <div className="ss-organize-lanes">
        {headings.map((heading, year) => {
          const filled = (slots[year] ?? []).filter((uid) => uid !== null).length;
          return (
            <section className="ss-organize-lane" key={heading} aria-label={heading}>
              <header>
                <b>{heading}</b>
                <small>{subheadings[year]} · {filled}/3</small>
              </header>
              <div className="ss-organize-slots">
                {[0, 1, 2].map((index) => {
                  const uid = slots[year]?.[index] ?? null;
                  const card = uid === null ? null : byUid.get(uid) ?? null;
                  if (card) {
                    return (
                      <CardFace
                        key={`${year}-${index}-${card.u}`}
                        card={card}
                        selected={selected === card.u}
                        disabled={locked}
                        onClick={() => tapSlot(year, index)}
                        onInspect={onInspect}
                      />
                    );
                  }
                  return (
                    <button
                      type="button"
                      key={`${year}-${index}-empty`}
                      className="ss-org-empty"
                      disabled={locked}
                      onClick={() => tapSlot(year, index)}
                      aria-label={`把选中的牌放入${heading}第 ${index + 1} 个牌位`}
                      title={selected === null ? '先选一张待分派的牌' : `放入${heading}`}
                    >
                      ＋
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <div className="ss-organize-pool">
        <div className="ss-organize-pool-head">
          <b>待分派</b>
          <small>{pool.length ? `${pool.length} 张` : '全部已分派'}</small>
          {selected !== null && slots.some((row) => row.includes(selected)) && (
            <button type="button" className="ss-button ss-button-ghost" disabled={locked}
              onClick={returnToPool}>放回待分派</button>
          )}
        </div>
        <div className="ss-organize-pool-cards">
          {pool.map((uid) => {
            const card = byUid.get(uid);
            if (!card) return null;
            return (
              <CardFace
                key={card.u}
                card={card}
                selected={selected === card.u}
                disabled={locked}
                onClick={() => setSelected((prev) => (prev === card.u ? null : card.u))}
                onInspect={onInspect}
              />
            );
          })}
          {!pool.length && <span className="ss-empty-copy">9 张都已分到年份</span>}
        </div>
      </div>
      <div className="ss-organize-actions">
        <span>已分派 {assigned.size}/9</span>
        {done ? (
          <button type="button" className="ss-button ss-organize-reset" disabled={!active} onClick={onReset}>
            修改组牌
          </button>
        ) : (
          <>
            <button type="button" className="ss-button" disabled={locked} onClick={reset}>全部重分</button>
            <button type="button" className="ss-button ss-button-primary ss-organize-confirm" disabled={locked || !years}
              onClick={confirm}>确认锁定三年</button>
          </>
        )}
      </div>
    </div>
  );
}

export function SeasonsPanel(props: GamePanelProps<SeasonsGameView>) {
  const replay = useSeasonsReplay(props.view, props.mySeat);
  return <SeasonsTable {...props} view={replay.view} mySeat={replay.mySeat}
    disabled={props.disabled || replay.active} replaying={replay.active} replayControls={replay.controls} />;
}

function SeasonsTable({ view, mySeat, disabled, onAction, replaying, replayControls }:
  GamePanelProps<SeasonsGameView> & { replaying: boolean; replayControls: ReactNode }) {
  const game = view.game;
  const me = mySeat === null ? null : game.players.find((player) => player.seat === mySeat) ?? null;
  // 场上的魔藤/乌鸦按来源牌编号，标记上显示来源牌主人的座位号（反馈 #138）。
  const markerSources = (() => {
    const sources = new Map<number, MarkerSource>();
    const counters = new Map<number, number>();
    for (const player of game.players) {
      for (const card of player.played) {
        const printed = card.printedId ?? card.i;
        if (printed !== 68 && printed !== 87) continue;
        const badge = (counters.get(printed) ?? 0) + 1;
        counters.set(printed, badge);
        sources.set(card.u, {
          badge: player.seat + 1,
          title: `座位${player.seat + 1}·${playerName(view, player.seat)}「${cardName(printed)}」${badge > 1 ? ` #${badge}` : ''}`,
          sealed: Boolean(card.lockedBy),
        });
      }
    }
    return sources;
  })();
  const [hovered, setHovered] = useState<SeasonsCardView | null>(null);
  const [hoverPos, setHoverPos] = useState({ x: 0, y: 0 });
  const [detailOpen, setDetailOpen] = useState(false);
  const [abilityCard, setAbilityCard] = useState<SeasonsCardView | null>(null);
  const [actionStage, setActionStage] = useState<
    | { kind: 'summon'; card: SeasonsCardView; otus?: boolean }
    | { kind: 'activate'; card: SeasonsCardView }
    | { kind: 'transmute' }
    | { kind: 'badge'; type: BadgeType }
    | null
  >(null);
  const [actionPayment, setActionPayment] = useState<SeasonsElementSource[]>([]);
  const [discountedElements, setDiscountedElements] = useState<Element[]>([]);
  const [declaredElements, setDeclaredElements] = useState<Element[]>([]);
  const [summonStep, setSummonStep] = useState<'declare' | 'discount' | 'pay'>('pay');
  const [batchPick, setBatchPick] = useState<SeasonsElementSource[] | null>(null);
  const [batchAsEarth, setBatchAsEarth] = useState(false);
  const waitingSeat = (() => {
    if (mySeat === null) return null;
    if (game.pendingChoice) return game.pendingChoice.choosingSeat === mySeat ? null : game.pendingChoice.choosingSeat;
    // 轮抽是同时选牌，currentPicker 只用于选骰；按座位放「等待 X 行动」会指错人（反馈 #146）。
    if (game.phase === 'draft') return null;
    if (game.phase === 'play') return game.turnOwner === null || game.turnOwner === mySeat ? null : game.turnOwner;
    return null;
  })();
  // 当前该行动的座位（含待选）；旁观/非本人时也用它高亮整块面板。
  const activeSeat = game.pendingChoice?.choosingSeat ?? game.turnOwner ?? (game.phase === 'draft' ? game.currentPicker : null);
  const [actionReceived, setActionReceived] = useState<Element[]>([]);
  const [draftKeep, setDraftKeep] = useState<SeasonsCardView | null>(null);
  const [drawDecision, setDrawDecision] = useState<DrawDecision | null>(null);
  const [glossary, setGlossary] = useState(false);
  const [scores, setScores] = useState(false);
  const [draftIntelOpen, setDraftIntelOpen] = useState(false);
  const [finalScores, setFinalScores] = useState(game.phase === 'ended');
  const closeFinalScores = useCallback(() => setFinalScores(false), []);
  useEffect(() => { setFinalScores(game.phase === 'ended'); }, [game.phase, view.matchId]);
  const [referenceDie, setReferenceDie] = useState<SeasonsDieView | null>(null);
  const [cardSize, setCardSize] = useState<'small' | 'medium' | 'large'>(() => {
    const saved = typeof localStorage === 'undefined' ? null : localStorage.getItem('seasons-card-size');
    return saved === 'small' || saved === 'large' ? saved : 'medium';
  });
  const changeCardSize = (size: 'small' | 'medium' | 'large') => {
    setCardSize(size);
    try { localStorage.setItem('seasons-card-size', size); } catch { /* 隐私模式忽略 */ }
  };
  const [feedback, setFeedback] = useState(false);
  const [consoleOpen, setConsoleOpen] = useState(false);
  const closeConsole = useCallback(() => setConsoleOpen(false), []);
  const closeDetail = useCallback(() => setDetailOpen(false), []);
  const logText = (text: string) =>
    text
      .replace(/(?:座位|玩家) (\d+)/g, (_match, seat: string) => playerName(view, Number(seat) - 1))
      .replace(/（点数 \d+）/g, '')
      .replace(/季季/g, '季');

  const send = (action: SeasonsAction) => {
    if (disabled || view.status !== 'active') return;
    onAction(action);
  };

  const boardArt = tableArt(game.phase === 'ended'
    ? 'year-4-bg'
    : (['year-1-bg', 'year-2-bg', 'year-3-bg'] as const)[Math.min(2, Math.max(0, game.year - 1))]);
  const yearIcons = tableArt('icons2022');
  const wheelIndex = ((game.month % 12) + 12) % 12;
  const [monthX, monthY] = MONTH_PLACEMENT[wheelIndex] ?? MONTH_PLACEMENT[0];
  const monthRingStyle = {
    left: `${(monthX / WHEEL_BASIS) * 100}%`,
    top: `${(monthY / WHEEL_BASIS) * 100}%`,
  } as CSSProperties;
  const yearNumeral = YEAR_NUMERALS[Math.min(3, Math.max(0, game.year - 1))] ?? 'I';
  const isMyPendingChoice = game.pendingChoice?.choosingSeat === mySeat;
  const winterStaff = Math.floor(game.month / 3) % 4 === 0 &&
    !!me?.played.some((card) => card.i === 78 && !card.lockedBy);
  // 晶化 #99：一次提交所选（或全部可支付）元素源。
  const submitBatch = (sources: SeasonsElementSource[]) => {
    const elements = ELEMENTS.map((element) => ({ element,
      count: sources.filter((source) => (winterStaff && batchAsEarth ? 'earth' : source.element) === element).length,
    })).filter((entry) => entry.count > 0);
    if (!elements.length) return;
    send({ type: 'transmute-batch', elements, paidSources: sources });
    setBatchPick(null);
  };
  const batchSources = me ? payableSources(me) : [];
  const canOrganize =
    !disabled &&
    view.status === 'active' &&
    game.phase === 'organize' &&
    !me?.resigned &&
    !isMyPendingChoice;
  const canPickDie =
    !disabled &&
    view.status === 'active' &&
    game.phase === 'play' &&
    game.turnOwner === null &&
    game.currentPicker === mySeat &&
    !isMyPendingChoice;
  const canPlay =
    !disabled &&
    view.status === 'active' &&
    game.phase === 'play' &&
    game.turnOwner === mySeat &&
    !game.pendingChoice;
  const otusPools = game.otusPools ?? ((game.otusPool?.length ?? 0) > 0
    ? [{
        sourceUid: 0,
        cards: game.otusPool!,
        usedBy: (game.otusUsedThisRound ?? []).flatMap((count, seat) => (count > 0 ? [seat] : [])),
      }]
    : []);
  const canPickDraft =
    !disabled &&
    view.status === 'active' &&
    game.phase === 'draft' &&
    game.myTurn &&
    !isMyPendingChoice;
  const consoleReady = canPlay && game.canUseConsole === true &&
    !actionStage && !abilityCard && batchPick === null && !replaying;
  useEffect(() => {
    if (!consoleReady) setConsoleOpen(false);
  }, [consoleReady]);

  const inspect = (card: SeasonsCardView, x: number, y: number) => {
    setHovered(card);
    setHoverPos({
      x: Math.min(Math.max(12, x), Math.max(12, window.innerWidth - 430)),
      y: Math.min(Math.max(12, y - 80), Math.max(12, window.innerHeight - 580)),
    });
    setDetailOpen(true);
  };
  const activate = (card: SeasonsCardView) => {
    if (!canPlay || card.lockedBy) return;
    if (card.activationErrors?.default) {
      send({ type: 'activate', cardUid: card.u });
      return;
    }
    if ([50, 80, 88].includes(card.i)) {
      setActionPayment([]);
      setActionStage({ kind: 'activate', card });
      return;
    }
    const options = abilityOptions(card.i);
    if (options.length > 1) setAbilityCard(card);
    else send({
      type: 'activate',
      cardUid: card.u,
      ...(options[0] ? { abilityKey: options[0].key } : {}),
    });
  };
  const summon = (card: SeasonsCardView, otus = false) => {
    if (!canPlay || !me) return;
    if (card.summonError) {
      send({ type: otus ? 'summon-otus' : 'summon', cardUid: card.u });
      return;
    }
    const def = CARD_BY_ID.get(card.i);
    if (!def || !summonHasChoice(def, me, game.playerCount, winterStaff)) {
      send({ type: otus ? 'summon-otus' : 'summon', cardUid: card.u });
      return;
    }
    setActionPayment([]);
    setDiscountedElements([]);
    setDeclaredElements([]);
    setSummonStep(initialSummonStep(def, me, game.playerCount));
    setActionStage({ kind: 'summon', card, otus });
  };
  const finishSummonChoices = (discounts: Element[], declared = declaredElements) => {
    if (actionStage?.kind !== 'summon' || !me) return;
    const def = CARD_BY_ID.get(actionStage.card.i);
    if (!def) return;
    const remaining = remainingSummonCost(def, game.playerCount, discounts, declared);
    if (summonNeedsPaymentChoice(me, winterStaff, remaining)) { setSummonStep('pay'); return; }
    send({ type: actionStage.otus ? 'summon-otus' : 'summon', cardUid: actionStage.card.u,
      discountedElements: discounts, ...(def.costFlexible ? { paidElements: declared } : {}) });
    cancelAction();
  };
  const badgeAction = (type: BadgeType) => {
    if (type === 4 ? !(game.pendingChoice?.key === 'die_draw_bonus' && isMyPendingChoice) : !canPlay) return;
    if (type === 2 && game.noCrystalBadgeStack && (me?.transmuteBonus ?? 0) > 0) return;
    if (type === 3) {
      send({ type: 'use-badge', badgeType: type });
      return;
    }
    if (type === 2) {
      send({ type: 'use-badge', badgeType: 2 });
      return;
    }
    if (type === 4) {
      const drawDie = game.dice.find(
        (die) => die.pickedBy === me?.seat && die.rewards.card,
      );
      if (!drawDie) return;
      send({ type: 'use-badge', badgeType: 4, dieId: drawDie.id });
      return;
    }
    setActionPayment([]);
    setActionReceived([]);
    setActionStage({ kind: 'badge', type });
  };
  const paymentRequirement = (() => {
    if (!me) return null;
    if (!actionStage && isMyPendingChoice && game.pendingChoice) {
      const pending = game.pendingChoice;
      if (pending.kind === 'energy_swap' || pending.kind === 'energy_discard') {
        const amount = pending.kind === 'energy_swap'
          ? Number(pending.options.discardAmount ?? Number(pending.options.pool) - Number(pending.options.total))
          : Number(pending.options.amount);
        return { amount, maxAmount: amount, maxPerType: amount, reserveOnly: true,
          kind: 'any', title: '', hint: '' };
      }
      if (pending.kind === 'element_multi') {
        const amount = Number(pending.options.amount ?? 0);
        return { amount, maxAmount: amount, maxPerType: amount, reserveOnly: true, kind: 'any', title: '', hint: '' };
      }
      if (pending.key === 'mirror_of_seasons' && pending.options.step !== 'target') {
        return { amount: 1, maxAmount: me.crystals, maxPerType: me.crystals,
          perType: pending.options.step === 'amount' ? { [String(pending.options.source)]: me.crystals } : undefined,
          kind: 'same', title: '', hint: '' };
      }
    }
    if (!actionStage && isMyPendingChoice && (game.pendingChoice?.kind === 'element_pick' ||
      game.pendingChoice?.options.mode === 'pay')) {
      const amount = Number(game.pendingChoice.options.amount ?? 1);
      const flex = game.pendingChoice.options.flexible as { maxPerType: number } | undefined;
      return { amount, maxAmount: Number(game.pendingChoice.options.maxAmount ?? amount),
        maxPerType: flex?.maxPerType ?? amount,
        reserveOnly: game.pendingChoice.options.reserveOnly === true,
        perType: game.pendingChoice.options.maxPerElement as Partial<Record<Element, number>> | undefined,
        earthWild: winterStaff && game.pendingChoice.key === 'raven_payment',
        kind: game.pendingChoice.kind === 'element_pick' && !(winterStaff &&
          ['balance_of_ishtar', 'estorian_harp', 'jewel_of_the_ancients'].includes(game.pendingChoice.key)) ? 'same' : 'any',
        title: '', hint: '' };
    }
    if (!actionStage) return null;
    if (actionStage.kind === 'activate' || actionStage.kind === 'transmute') {
      const element = actionStage.kind === 'activate' ? actionStage.card.i === 88 ? 'air' : 'water' : undefined;
      return { amount: 1, maxAmount: 1, maxPerType: 1, perType: element ? { [element]: 1 } : undefined,
        earthWild: false,
        kind: 'fixed', title: actionStage.kind === 'transmute' ? '元素晶化'
          : `激活「${cardName(actionStage.card.i)}」`, hint: '' };
    }
    if (actionStage.kind === 'summon') {
      const def = CARD_BY_ID.get(actionStage.card.i);
      if (def?.costFlexible) {
        return {
          amount: Math.max(0, declaredElements.length - discountedElements.length),
          maxAmount: Math.max(0, declaredElements.length - discountedElements.length),
          maxPerType: def.costFlexible.maxPerType || 1,
          perType: Object.fromEntries(ELEMENTS.map((element) => [element,
            declaredElements.filter((item) => item === element).length - discountedElements.filter((item) => item === element).length])),
          kind: 'flex',
          title: `召唤「${cardName(actionStage.card.i)}」`,
          hint: `从储备中选择 ${def.costFlexible.min}~${Math.min(def.costFlexible.max || 4, ELEMENTS.length)} 种元素`,
        };
      }
      const cost = def ? remainingSummonCost(def, game.playerCount, discountedElements, declaredElements) : undefined;
      const elements = ELEMENTS.flatMap((element) =>
        Array.from({ length: cost?.[element] ?? 0 }, () => element),
      );
      const crystal = cost?.crystal ?? 0;
      const amount = elements.length;
      return elements.length > 0 || crystal > 0
        ? {
            amount,
            maxAmount: amount,
            maxPerType: Math.max(1, ...ELEMENTS.map((element) => cost?.[element] ?? 0)),
            perType: cost,
            earthWild: winterStaff,
            kind: 'fixed',
            title: `召唤「${cardName(actionStage.card.i)}」`,
            hint: [
              elements.length > 0 ? `元素 ${amount} 个${amount < elements.length ? '（已减费）' : ''}` : '',
              crystal > 0 ? `水晶 ${crystal}` : '',
            ].filter(Boolean).join('，'),
          }
        : {
            amount: 0,
            maxAmount: 0,
            maxPerType: 0,
            kind: 'fixed',
            title: `召唤「${cardName(actionStage.card.i)}」`,
            hint: crystal > 0 ? `水晶 ${crystal}` : '无需支付',
          };
    }
    if (actionStage.kind === 'badge' && actionStage.type === 1) {
      return {
        amount: 2,
        maxAmount: 2,
        maxPerType: 2,
        kind: 'exchange',
        title: '徽章①：元素互换',
        hint: '选择要支付的 2 个元素（储备或卡上元素，如「水之护符」）',
      };
    }
    return null;
  })();
  const toggleActionPayment = (source: SeasonsElementSource) => {
    if (!paymentRequirement || !me) return;
    if (paymentRequirement.reserveOnly && source.source !== 'reserve') return;
    const index = actionPayment.findIndex(
      (item) => sourceKey(item) === sourceKey(source),
    );
    if (index >= 0) {
      setActionPayment((current) => current.filter((_, item) => item !== index));
      return;
    }
    if (
      actionPayment.length < paymentRequirement.maxAmount &&
      (paymentRequirement.kind !== 'same' || !actionPayment.length || source.element === actionPayment[0]!.element) &&
      (game.pendingChoice?.kind === 'energy_swap' ||
        sourceCount(me, source.element, actionPayment, source.cardUid ?? 0) > 0) &&
      (paymentRequirement.earthWild && paymentRequirement.perType
        ? ELEMENTS.reduce((sum, element) => sum + (element === 'earth'
          ? [...actionPayment, source].filter((item) => item.element === element).length
          : Math.max(0, [...actionPayment, source].filter((item) => item.element === element).length -
            (paymentRequirement.perType?.[element] ?? 0))), 0) <= (paymentRequirement.perType.earth ?? 0)
        : actionPayment.filter((item) => item.element === source.element).length <
          (paymentRequirement.perType ? paymentRequirement.perType[source.element] ?? 0 : paymentRequirement.maxPerType))
    ) {
      setActionPayment((current) => [...current, source]);
    }
  };
  const cancelAction = () => {
    setBatchPick(null);
    setActionStage(null);
    setAbilityCard(null);
    setActionPayment([]);
    setActionReceived([]);
    setDiscountedElements([]);
    setDeclaredElements([]);
    setSummonStep('pay');
  };
  const confirmAction = () => {
    if (!actionStage) return;
    if (actionPayment.length < (paymentRequirement?.amount ?? 0)) return;
    if (actionStage.kind === 'activate') {
      send({ type: 'activate', cardUid: actionStage.card.u, paidSources: actionPayment });
      cancelAction();
      return;
    }
    if (actionStage.kind === 'transmute') {
      send({ type: 'transmute', element: winterStaff ? 'earth' : actionPayment[0]!.element, paidSources: actionPayment });
      cancelAction();
      return;
    }
    if (actionStage.kind === 'summon') {
      const def = CARD_BY_ID.get(actionStage.card.i);
      send({
        type: actionStage.otus ? 'summon-otus' : 'summon',
        cardUid: actionStage.card.u,
        discountedElements,
        ...(def?.costFlexible
          ? { paidSources: actionPayment, paidElements: declaredElements }
          : actionPayment.length > 0
            ? { paidSources: actionPayment }
            : {}),
      });
      cancelAction();
      return;
    }
    if (actionStage.kind === 'badge') {
      if (actionStage.type === 1) {
        if (actionReceived.length !== 2) return;
        send({
          type: 'use-badge',
          badgeType: 1,
           paidSources: actionPayment,
          fromElements: [actionPayment[0]!.element, actionPayment[1]!.element],
          toElements: [actionReceived[0]!, actionReceived[1]!],
        });
      } else if (actionStage.type === 3) {
        send({ type: 'use-badge', badgeType: 3 });
      }
    }
    cancelAction();
  };

  useEffect(() => {
    setActionPayment([]);
    setActionReceived([]);
    setActionStage(null);
    setAbilityCard(null);
  }, [game.month, game.turnOwner, game.pendingChoice?.kind, game.pendingChoice?.key,
    JSON.stringify(game.pendingChoice?.options)]);
  useEffect(() => {
    setDraftKeep(null);
    if (game.pendingChoice?.key !== 'die_draw' || game.pendingChoice.choosingSeat !== mySeat) {
      setDrawDecision(null);
      return;
    }
    const cards = Array.isArray(game.pendingChoice.options.cards)
      ? (game.pendingChoice.options.cards as SeasonsCardView[])
      : [];
    if (cards.length === 1) setDraftKeep(cards[0]);
    setDrawDecision({
      cards,
      keep: typeof game.pendingChoice.options.keep === 'number'
        ? game.pendingChoice.options.keep
        : 1,
      titled: game.pendingChoice.options.title as string,
    });
  }, [game.pendingChoice, mySeat]);
  useEffect(() => {
    if (!detailOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDetailOpen(false);
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [detailOpen]);

  const visibleDrafted =
    game.phase === 'organize' ? me?.organizeRemaining ?? [] : me?.drafted ?? [];
  /** 本轮还没选牌的玩家数，也就是「还有几张牌正在被挑选」；不泄露牌面（反馈 #146）。 */
  const draftPending = game.phase === 'draft'
    ? game.players.filter((player) => !player.draftPicked).length
    : 0;
  const handCards =
    (game.phase === 'draft'
      ? me?.draftHand
      : game.phase === 'organize'
        ? visibleDrafted
         : me?.hand) ?? [];
  const myTurnLabel = game.pendingChoice
    ? '你的回合 · 请完成选择'
    : game.phase === 'draft'
      ? '你的回合 · 请选牌'
      : game.phase === 'organize'
        ? '你的回合 · 请组牌'
        : '你的回合行动';
  const handStyle = {
    '--ss-hand-count': String(Math.max(1, Math.min(10, handCards.length))),
  } as CSSProperties;
  const transmuteValue = (element: Element) => game.transmuteValues.find((item) => item.element === element)?.value ?? 0;
  // 反馈 #130：他人摸牌骰时，抽牌候选条只属于正在选择的人。此前按公开
  // pendingChoice 渲染，会在自己手牌区插入一个空的 .ss-draw-candidates
  // （grid-column: span 2），把手牌整体挤偏，看起来像自己也在摸牌。
  const myDrawChoice = isMyPendingChoice && game.pendingChoice?.key === 'die_draw';
  const handDiscount = actionStage?.kind === 'summon' && me
    ? me.played.reduce((sum, card) => sum + (card.lockedBy ? 0 : CARD_BY_ID.get(card.i)?.effect?.abilities
      ?.filter((ability) => ability.kind === 'cost_reduction').reduce((n, ability) => n + (ability.amount ?? 0), 0) ?? 0), 0) : 0;
  const summonDef = actionStage?.kind === 'summon' ? CARD_BY_ID.get(actionStage.card.i) : undefined;
  const summonCost = summonDef ? { ...summonDef.cost, ...summonDef.costByPlayers?.[String(game.playerCount) as '2'] } : undefined;
  const declaredCost = summonDef?.costFlexible ? declaredElements : ELEMENTS.flatMap((element) =>
    Array.from({ length: summonCost?.[element] ?? 0 }, () => element));
  const discountCount = Math.min(handDiscount, Math.max(0, declaredCost.length - 1));
  const discountOptions = declaredCost.filter((element, index) =>
    declaredCost.slice(0, index + 1).filter((item) => item === element).length >
    discountedElements.filter((item) => item === element).length);
  // 反馈 #107：第二次减费时不要再列「已减免」，直接显示减免后仍需支付的元素。
  const remainingDiscountCost = remainingCost(declaredCost, discountedElements);
  const choosingSummon = actionStage?.kind === 'summon' && summonStep !== 'pay';
  const actionReady =
    !!actionStage &&
    !!paymentRequirement &&
    actionPayment.length >= paymentRequirement.amount &&
    !choosingSummon &&
    (actionStage.kind !== 'badge' || actionStage.type !== 1 || actionReceived.length === 2);
  const paymentPlayer = me && game.pendingChoice?.kind === 'energy_swap' && isMyPendingChoice
    ? { ...me, energies: Object.fromEntries(ELEMENTS.map((element) =>
      [element, Number((game.pendingChoice!.options.current as Partial<Record<Element, number>>)?.[element] ?? me.energies[element]) +
        Number((game.pendingChoice!.options.incoming as Partial<Record<Element, number>>)?.[element] ?? 0)])) as Record<Element, number> }
    : me;
  const batchBonus = me ? me.transmuteBonus + me.played.reduce((sum, card) => sum +
    (card.lockedBy ? 0 : CARD_BY_ID.get(card.i)?.effect?.abilities?.filter((ability) =>
      ability.kind === 'transmute_bonus').reduce((n, ability) => n + (ability.amount ?? 0), 0) ?? 0), 0) : 0;
  const batchValue = (element: Element) => (game.transmuteValues.find((item) =>
    item.element === (winterStaff && batchAsEarth ? 'earth' : element))?.value ?? 0) + batchBonus;

  const actionBar = (<fieldset className="ss-opbar" disabled={replaying}>
            {choosingSummon && actionStage?.kind === 'summon' ? (
              <div className="ss-summon-choice">
                <img className="ss-summon-reference" src={cardArt(actionStage.card.i)} alt={cardName(actionStage.card.i)} />
                <div className="ss-summon-options">
                  <b>{summonStep === 'declare' ? `声明「${cardName(actionStage.card.i)}」的元素费用`
                    : `财富之手 ${discountedElements.length + 1}：选择减免一个元素`}</b>
                  {summonStep === 'discount' && <span className="ss-choice-row">当前仍需支付：
                    <ElementCost counts={remainingDiscountCost} /></span>}
                  <div className="ss-choice-row">
                    {(summonStep === 'declare' ? ELEMENTS : [...new Set(discountOptions)]).map((element) =>
                      <button type="button" className="ss-slot" key={element}
                        aria-label={summonStep === 'declare' ? `声明${ELEMENT_NAME[element]}` : `减免${ELEMENT_NAME[element]}`}
                        aria-pressed={summonStep === 'declare' && declaredElements.includes(element)}
                        onClick={() => {
                          if (summonStep === 'declare') setDeclaredElements((current) => current.includes(element)
                            ? current.filter((item) => item !== element) : [...current, element]);
                          else {
                            const next = [...discountedElements, element];
                            setDiscountedElements(next);
                            if (next.length === discountCount) finishSummonChoices(next);
                          }
                        }}><img src={elementArt(element)} alt={ELEMENT_NAME[element]} /></button>)}
                  </div>
                  {summonStep === 'declare' && <button type="button" className="ss-op-action ss-op-primary"
                    disabled={declaredElements.length < (summonDef?.costFlexible?.min ?? 1) ||
                      declaredElements.length > (summonDef?.costFlexible?.max || 4)}
                    onClick={() => discountCount > 0 ? setSummonStep('discount') : finishSummonChoices([])}>确认声明</button>}
                  <button type="button" className="ss-op-action" onClick={cancelAction}>取消</button>
                </div>
              </div>
            ) : actionStage && paymentRequirement ? (
              <>
                <b className="ss-op-prompt">{paymentRequirement.title}</b>
                {actionStage.kind === 'badge' && actionStage.type === 1 && (
                  <span className="ss-op-split-title">支付</span>
                )}
                {me && <ReserveBank player={me} selected={actionPayment} paying compact
                  onSelect={toggleActionPayment} reserveOnly={!!paymentRequirement.reserveOnly} />}
                <span className="ss-op-label">
                  已选 {actionPayment.length} / {paymentRequirement.amount}
                </span>
                {actionPayment.map((source, index) => (
                  <img
                    className="ss-op-element"
                    key={`paid-${index}`}
                    src={elementArt(source.element)}
                    alt={ELEMENT_NAME[source.element]}
                  />
                ))}
                {paymentRequirement.earthWild && <small className="ss-op-label">可将所选任意元素视为土支付</small>}
                {actionStage.kind === 'badge' && actionStage.type === 1 && (
                  <div className="ss-op-split">
                    <span className="ss-op-split-title">获得</span>
                    <ElementAllocation amount={2} value={Object.fromEntries(ELEMENTS.map((element) =>
                      [element, actionReceived.filter((item) => item === element).length]))}
                      onChange={(alloc) => setActionReceived(ELEMENTS.flatMap((element) =>
                        Array.from({ length: alloc[element] }, () => element)))} />
                    <div className="ss-op-split-tokens">
                      {actionReceived.map((element, index) => (
                        <img key={`got-${index}`} className="ss-op-element" src={elementArt(element)}
                          alt={ELEMENT_NAME[element]} />
                      ))}
                    </div>
                  </div>
                )}
                <button
                  type="button"
                  className="ss-op-action ss-op-primary"
                  disabled={!actionReady}
                  onClick={confirmAction}
                >
                  确认
                </button>
                <button type="button" className="ss-op-action" onClick={cancelAction}>
                  取消
                </button>
                <small className="ss-op-label">{paymentRequirement.hint}</small>
              </>
             ) : abilityCard ? (
               <AbilityPicker card={abilityCard} onCancel={() => setAbilityCard(null)}
                 onPick={(abilityKey) => { send({ type: 'activate', cardUid: abilityCard.u, abilityKey }); setAbilityCard(null); }} />
             ) : game.pendingChoice?.choosingSeat === mySeat ? (
              game.pendingChoice.key === 'die_draw'
                ? <b className="ss-op-prompt">骰面抽牌</b>
                  : <ChoiceModal key={`${game.pendingChoice.kind}:${game.pendingChoice.key}:${JSON.stringify(game.pendingChoice.options)}`}
                      game={game} mySeat={mySeat!} onSend={send}
                     paidSources={actionPayment} payTokens={!!paymentRequirement}
                     onSource={toggleActionPayment} paymentPlayer={paymentPlayer ?? undefined}
                     reserveOnly={!!paymentRequirement?.reserveOnly} />
            ) : game.phase === 'play' ? (
              <>
                {batchPick && me && (
                  <div className="ss-batch-mask">
                  <div className="ss-batch-panel" role="dialog" aria-label="晶化能量">
                    <h4>晶化能量</h4>
                    <ReserveBank player={me} selected={batchPick} paying compact onSelect={(source) =>
                      setBatchPick(batchPick.some((item) => sourceKey(item) === sourceKey(source))
                        ? batchPick.filter((item) => sourceKey(item) !== sourceKey(source)) : [...batchPick, source])} />
                    {winterStaff && <label><input type="checkbox" checked={batchAsEarth}
                      onChange={(event) => setBatchAsEarth(event.target.checked)} />视为土元素</label>}
                    <b className="ss-batch-total">
                      共 {me.played.some((card) => card.i === 88 && !card.lockedBy) ? 0 :
                        batchPick.reduce((sum, source) => sum + batchValue(source.element), 0)} 水晶
                    </b>
                    <div className="ss-batch-quick">
                      <button type="button" className="ss-op-action" disabled={!batchSources.length}
                        onClick={() => setBatchPick(batchSources)}>全选</button>
                      <button type="button" className="ss-op-action" disabled={!batchSources.length}
                        onClick={() => submitBatch(batchSources)}>全部晶化</button>
                    </div>
                    <div className="ss-batch-actions">
                      <button type="button" className="ss-op-action ss-op-primary"
                        disabled={!batchPick.length}
                        onClick={() => submitBatch(batchPick)}>确认晶化</button>
                      <button type="button" className="ss-op-action" onClick={() => setBatchPick(null)}>取消</button>
                    </div>
                  </div>
                  </div>
                )}
                {me?.canTransmute && (
                  <span className="ss-op-label">
                    元素晶化{me.transmuteBonus ? `（徽章每枚 +${me.transmuteBonus}）` : ''}
                  </span>
                )}
                {me?.canTransmute && <button type="button" className="ss-op-action" disabled={!canPlay}
                  onClick={() => { setBatchPick([]); setBatchAsEarth(false); }}>晶化</button>}
                {me?.canTransmute && <span className="ss-transmute-rates">{game.transmuteValues.map(({ element, value }) =>
                  <span key={element}><img src={elementArt(element)} alt={ELEMENT_NAME[element]} />{value}</span>)}</span>}
                {me?.canTransmute && <span className="ss-op-divider" />}
              </>
            ) : (
              <b>
                {game.phase === 'draft'
                  ? `轮抽 · 第 ${game.draftRound + 1} / 9 轮 · 还有 ${draftPending} 张正在被挑选`
                  : game.phase === 'organize'
                    ? '组牌 · 9 张分入三年'
                    : game.phase === 'ended'
                      ? '对局结束'
                      : ''}
              </b>
            )}
            {game.phase === 'play' && <span className="ss-op-end">
              <button type="button" className="ss-op-action ss-op-primary ss-end-turn" disabled={!canPlay}
                onClick={() => send({ type: 'end-turn' })}>结束回合</button>
              <button type="button" className="ss-op-action ss-undo" disabled={!game.canUndo || disabled}
                title="撤回上一步主动操作" onClick={() => {
                  setActionStage(null); setActionPayment([]); setActionReceived([]);
                  setAbilityCard(null); setBatchPick(null); setDraftKeep(null);
                  send({ type: 'undo' });
                }}><Undo2 size={16} />撤回</button>
            </span>}
          </fieldset>);
  return (
    <CardInspection inspect={(id, anchor) => inspect({ i: id, u: -id }, anchor.x, anchor.y)}>
    <CardMarkerSources sources={markerSources}>
    <div
      className="ss-shell"
      style={{
        ...(boardArt ? { '--ss-board': `url("${boardArt}")` } : {}),
        ...(yearIcons ? { '--ss-year-image': `url("${yearIcons}")` } : {}),
      } as CSSProperties}
    >
      <div className={`ss-stage ss-size-${cardSize}`}>
        <main
          className="ss-table"
          style={{
            ...(boardArt ? { '--ss-board': `url("${boardArt}")` } : {}),
            ...(yearIcons ? { '--ss-year-image': `url("${yearIcons}")` } : {}),
          } as CSSProperties}
        >
          {game.consoleEnabled && mySeat !== null && !replaying && (
            <div className="ss-console-toolbar">
              <button type="button" className="ss-console-button" disabled={!consoleReady}
                title="控制台" aria-label="控制台" onClick={() => setConsoleOpen(true)}>
                <Terminal size={16} />控制台
              </button>
            </div>
          )}
          <div className="ss-table-top">
            <div className="ss-wheel-col">
              <SeasonCapsule
                seasonIndex={game.season?.index ?? Math.floor(game.month / 3)}
                month={game.month}
                year={game.year}
              />
              <div className="ss-wheel" role="img"
                aria-label={`第 ${game.year} 年季节盘，当前第 ${(game.month % 3) + 1} 月`}>
                <img src={tableArt('season-wheel')} alt="" draggable={false} />
                <span className="ss-month-ring" style={monthRingStyle} aria-hidden />
                <svg className="ss-year-face" viewBox="0 0 400 400" aria-hidden>
                  <defs>
                    <radialGradient id="ss-year-face-fill" cx="50%" cy="34%" r="68%">
                      <stop offset="0%" stopColor="#fdf6e5" />
                      <stop offset="55%" stopColor="#f3e3c2" />
                      <stop offset="100%" stopColor="#dcc394" />
                    </radialGradient>
                  </defs>
                  <circle cx="200" cy="200" r="53" fill="url(#ss-year-face-fill)" stroke="#c8a35c" strokeWidth="3" />
                  <circle cx="200" cy="200" r="47" fill="none" stroke="#b8934a" strokeOpacity=".42" strokeWidth="1" />
                  <text x="200" y="200" textAnchor="middle" dominantBaseline="central"
                    fontFamily="Georgia, 'Times New Roman', serif" fontWeight="700" fontSize="62" fill="#5d3f14">
                    {yearNumeral}
                  </text>
                </svg>
              </div>
            </div>
            <section className="ss-center">
              {replayControls}
              <div className="ss-table-status"><strong>四季物语</strong>
                <span>{game.phase === 'ended' ? '对局结束' : game.phase === 'play'
                  ? `第 ${game.year} 年 · ${game.season?.name ?? ''}` : game.phase === 'draft' ? '轮抽' : '组牌'}</span>
                {game.phase === 'ended' && game.result && <button type="button"
                  className="ss-op-action" onClick={() => setFinalScores(true)}>终局结算</button>}
                <span>牌堆 {game.deckCount}</span>
                <span>弃牌 {game.discardCount}</span>
                {game.phase === 'play' && game.turnOwner === null && game.currentPicker !== null ? (
                  <strong className={`ss-wait-banner${canPickDie ? ' ss-my-turn-banner' : ''}`}>
                    {canPickDie
                      ? '到你选择季节骰子'
                      : `等待 ${playerName(view, game.currentPicker)} 选择季节骰子`}
                  </strong>
                ) : game.myTurn ? (
                  <strong className="ss-wait-banner ss-my-turn-banner">{myTurnLabel}</strong>
                ) : game.phase === 'draft' ? (
                  <strong className="ss-wait-banner">
                    {mySeat === null ? '' : '等待其他玩家 · '}还有 {draftPending} 张牌正在被挑选
                  </strong>
                ) : waitingSeat !== null ? (
                  <strong className="ss-wait-banner">等待 {playerName(view, waitingSeat)}{game.pendingChoice ? ' 完成选择' : ' 行动'}</strong>
                ) : game.phase !== 'ended' ? (
                  <strong className="ss-wait-banner">等待其他玩家行动</strong>
                ) : null}

                <button
                  type="button"
                  className="ss-feedback-button"
                  aria-label="Bug/建议反馈入口"
                  title="Bug/建议反馈入口"
                  onClick={() => setFeedback(true)}
                >
                  ✉ Bug/建议
                </button>
                <button type="button" className="ss-icon-button" aria-label="术语与骰面图例" title="术语与骰面图例" onClick={() => setGlossary(true)}>?</button>
                <button type="button" className="ss-icon-button" aria-label="战况对比" title="战况对比" onClick={() => setScores((value) => !value)}>战况</button>
                {mySeat !== null && game.draftInfo && (
                  <button type="button" className="ss-icon-button ss-draft-intel-button"
                    aria-label="轮抽情报" title="查看根据你的手牌推断出的其他玩家抓牌"
                    onClick={() => setDraftIntelOpen(true)}>轮抽情报</button>
                )}
                <span className="ss-size-switch" role="group" aria-label="卡图大小">
                  {(['small', 'medium', 'large'] as const).map((size) => (
                    <button
                      key={size}
                      type="button"
                      className={`ss-size-button${cardSize === size ? ' ss-size-active' : ''}`}
                      aria-pressed={cardSize === size}
                      onClick={() => changeCardSize(size)}
                    >
                      {size === 'small' ? '小' : size === 'medium' ? '中' : '大'}
                    </button>
                  ))}
                </span>
              </div>
              <section className="ss-dice-panel" aria-label={game.phase === 'play' || game.phase === 'ended' ? '季节骰' : '轮抽候选'}>
                {game.phase === 'play' || game.phase === 'ended' ? (
                  game.dice.map((die, index) => {
                    const art = dieArt(die.letter, die.id, die.face);
                    const pickable = canPickDie && die.pickedBy === null;
                    return (
                      <div className="ss-die-slot" key={die.id}>
                        <button
                          type="button"
                          className={`ss-die ss-die-${die.letter}${die.pickedBy !== null ? ' ss-die-picked' : ''}`}
                          aria-disabled={!pickable}
                          onClick={() => pickable && send({ type: 'draft-dice', dieIndex: index })}
                          onContextMenu={(event) => { event.preventDefault(); setReferenceDie(die); }}
                          aria-label={
                            die.rewards.summon
                              ? '召唤等级 +1 骰子'
                              : die.rewards.card
                                ? '抽牌骰子'
                                : `骰子 ${die.letter.toUpperCase()}`
                          }
                        >
                          {art ? (
                            <img src={art} alt="" draggable={false} />
                          ) : (
                            <span className="ss-die-fallback">
                              {die.rewards.summon ? (
                                <b aria-label="召唤等级 +1">✦+1</b>
                              ) : die.rewards.card ? (
                                <b aria-label="抽牌">▣</b>
                              ) : (
                                ELEMENTS.filter((element) => (die.rewards[element] ?? 0) > 0).map(
                                  (element) => (
                                    <img
                                      key={element}
                                      src={elementArt(element)}
                                      alt={ELEMENT_NAME[element]}
                                      draggable={false}
                                    />
                                  ),
                                )
                              )}
                            </span>
                          )}
                          {die.pickedBy !== null && (
                            <span className="ss-die-picked-mark" aria-hidden>
                              已选
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          className="ss-die-faces"
                          title="查看这颗骰子的六面（右键同样可用）"
                          aria-label={`查看骰子 ${die.letter.toUpperCase()} 第 ${index + 1} 颗的六面`}
                          onClick={(event) => { event.stopPropagation(); setReferenceDie(die); }}
                        >
                          六
                        </button>
                      </div>
                    );
                  })
                ) : game.phase === 'draft' ? (
                  <>
                    {visibleDrafted.map((card) => (
                      <div className="ss-picked-card" key={card.u}>
                        <CardFace card={card} disabled onInspect={inspect} />
                      </div>
                    ))}
                    <span className="ss-draft-note" role="status">
                      {game.myTurn ? '轮到你选牌' : '等待其他玩家'} · 还有 <b>{draftPending}</b> 张牌正在被挑选
                    </span>
                  </>
                ) : (
                  <span className="ss-draft-note" role="status">
                    组牌：在下方把 9 张牌同时分到三年
                  </span>
                )}
              </section>

            </section>

          </div>
          <section className="ss-hand" aria-label="手牌">
                <header>
                  <b>{game.phase === 'draft' ? '轮抽手牌' : game.phase === 'organize' ? '组牌' : '你的手牌'}</b>
                  <small>
                    {myDrawChoice
                      ? `抽牌候选 ${drawDecision?.cards.length ?? 0} 张`
                      : game.phase === 'organize'
                        ? '9 张 · 同时分入三年'
                        : `手牌 ${handCards.length}`}
                  </small>
                </header>
                {game.phase === 'organize' && me ? (
                  <OrganizeBoard
                    key={`org-${me.organizeDone}-${(me.organizeYear1 ?? []).join(',')}-${(me.organizeYear2 ?? []).join(',')}-${(me.organizeRemaining ?? []).map((card) => card.u).join(',')}`}
                    drafted={me.drafted ?? []}
                    year1={me.organizeYear1 ?? []}
                    year2={me.organizeYear2 ?? []}
                    year3={me.organizeRemaining ?? []}
                    done={me.organizeDone}
                    active={canOrganize}
                    onConfirm={(years) => send({
                      type: 'organize-all',
                      years: years as [
                        [number, number, number],
                        [number, number, number],
                        [number, number, number],
                      ],
                    })}
                    onReset={() => send({ type: 'organize-reset' })}
                    onInspect={inspect}
                  />
                ) : (
                <div className="ss-hand-track" style={handStyle}>
                   {myDrawChoice && <div className="ss-draw-candidates">
                     {(drawDecision?.cards ?? []).map((card) => (
                      <CardFace
                        key={`draw-${card.u}`}
                        card={card}
                        selected={draftKeep?.u === card.u}
                        disabled={!isMyPendingChoice}
                        onClick={() => isMyPendingChoice && setDraftKeep(card)}
                        onInspect={inspect}
                      />
                     ))}</div>}
                  {handCards.map((card) => {
                    const canChooseHand =
                      game.pendingChoice?.key === 'die_draw'
                        ? false
                        : game.phase === 'draft'
                          ? canPickDraft
                          : canPlay;
                    return (
                      <CardFace
                        key={card.u}
                        card={card}
                        disabled={!canChooseHand}
                        onClick={canChooseHand
                          ? () => {
                              if (game.phase === 'draft') send({ type: 'draft-pick', cardUid: card.u });
                              else summon(card);
                            }
                          : undefined}
                        onInspect={inspect}
                      />
                    );
                  })}
                </div>
                )}
                 {drawDecision && (
                  <div className="ss-keep-actions" role="group" aria-label="选择保留的抽牌">
                    <button
                      type="button"
                      className="ss-op-action ss-op-primary"
                      disabled={!draftKeep || !(drawDecision?.cards ?? []).some((card) => card.u === draftKeep.u)}
                      onClick={() => {
                        if (!draftKeep) return;
                        if (game.pendingChoice?.key === 'die_draw') {
                          send({
                            type: 'resolve-choice',
                            choice: [draftKeep.u],
                          });
                        }
                        setDrawDecision(null);
                        setDraftKeep(null);
                      }}
                    >
                      保留
                    </button>
                    {game.pendingChoice?.key === 'die_draw' && !game.pendingChoice.options.mandatoryKeep && (
                      <button
                        type="button"
                        className="ss-op-action"
                        onClick={() => {
                          cancelAction();
                          setDrawDecision(null);
                          setDraftKeep(null);
                          send({ type: 'resolve-choice', choice: [] });
                        }}
                      >
                        弃置
                      </button>
                    )}
                  </div>
                )}
              </section>
<div className="ss-player-board">
            {otusPools
              .filter((pool) => !game.players.some((player) =>
                player.played.some((card) => card.u === pool.sourceUid)))
              .map((pool) => {
                const used = mySeat !== null && pool.usedBy.includes(mySeat);
                return (
                  <div className="ss-otus-orphan" key={pool.sourceUid}
                    aria-label="猫头鹰的神谕中央候选牌（原卡已离场）">
                    <span className="ss-otus-pool-title">猫头鹰的神谕中央区{used ? ' · 你已召唤' : ''}</span>
                    <div className="ss-otus-pool-cards">
                      {pool.cards.map((card) => <TableCard key={card.u} card={card}
                        disabled={!canPlay || used}
                        onClick={() => summon(card, true)} />)}
                    </div>
                  </div>
                );
              })}
            {[...game.players]
              .sort((left, right) => Number(right.seat === mySeat) - Number(left.seat === mySeat))
              .map((player) => (
              <section
                className={`ss-player-row${player.seat === mySeat ? ' ss-player-row-me' : ''}${
                  player.seat === activeSeat ? ' ss-player-row-active' : ''}`}
                data-player-seat={player.seat}
                key={player.seat}
              >
                <PlayerIdentity
                  player={player}
                  finalScore={game.result?.players.find((score) => score.seat === player.seat)}
                  teamLabel={game.teams?.find((team) => team.seats.includes(player.seat))?.name ?? null}
                  name={playerName(view, player.seat)}
                  isMe={player.seat === mySeat}
                  isFirst={game.startPlayer === player.seat}
                  seat={player.seat}
                   canAct={player.seat === mySeat && canPlay}
                    drawUpgrade={player.seat === mySeat && game.pendingChoice?.key === 'die_draw_bonus' && isMyPendingChoice &&
                      game.dice.some((die) => die.pickedBy === mySeat && die.rewards.card)}
                  selectedDice={game.phase === 'play'
                    ? game.dice.filter((die) => die.pickedBy === player.seat)
                    : []}
                  onBadge={badgeAction}
                  crystalBadgeLocked={player.seat === mySeat && game.noCrystalBadgeStack === true &&
                    player.transmuteBonus > 0}
                />
                <div className="ss-player-field">
                   {player.seat === mySeat ? actionBar : null}
                   {otusPools
                     .filter((pool) => player.played.some((card) => card.u === pool.sourceUid))
                     .map((pool) => {
                       const source = player.played.find((card) => card.u === pool.sourceUid)!;
                       const used = mySeat !== null && pool.usedBy.includes(mySeat);
                       return (
                         <div className="ss-otus-pool" key={pool.sourceUid}
                           aria-label={`「${cardName(source.i)}」的中央候选牌`}>
                           <span className="ss-otus-pool-title">
                             「{cardName(source.i)}」中央候选{used ? ' · 你已召唤' : ''}
                           </span>
                           <div className="ss-otus-pool-cards">
                             {pool.cards.map((card) => <TableCard key={card.u} card={card}
                               disabled={!canPlay || used}
                               onClick={() => summon(card, true)} />)}
                           </div>
                         </div>
                       );
                     })}
                 <div className="ss-summon-slots" aria-label={`${playerName(view, player.seat)} 的场牌，每行最多 10 张`}>
                  {player.played.length === 0 && player.gauge === 0 && (
                    <span className="ss-field-empty">尚未召唤</span>
                  )}
                  {player.played.map((card) => (
                    <div className="ss-summon-slot ss-summon-filled" key={card.u}>
                      <CardFace
                        card={card}
                        reserve={card.stored}
                        disabled={player.seat !== mySeat || !canPlay || !isActivatable(card.i) || card.used || !!card.lockedBy}
                        onClick={player.seat === mySeat && canPlay && isActivatable(card.i) && !card.used && !card.lockedBy
                          ? () => activate(card)
                          : undefined}
                        onInspect={inspect}
                      />
                    </div>
                  ))}
                  {Array.from(
                    { length: Math.max(0, player.gauge - player.played.length) },
                    (_, index) => (
                      <span className="ss-summon-slot" key={`empty-${index}`} aria-label="空召唤位" />
                    ),
                  )}
                </div>
                </div>
              </section>
              ))}
          </div>
        </main>
        <LogPanel game={game} formatMessage={logText} />
      </div>
      {detailOpen && hovered && (
        <InspectionDetail cardId={hovered.i} anchor={hoverPos} onClose={closeDetail} />
      )}
      {game.phase === 'ended' && game.result && finalScores && (
        <FinalScoreDialog game={game} mySeat={mySeat} nameOf={(seat) => playerName(view, seat)} onClose={closeFinalScores} />
      )}
      {scores && <ScoreBoard game={game} mySeat={mySeat} nameOf={(seat) => playerName(view, seat)} onClose={() => setScores(false)} />}
      {draftIntelOpen && game.draftInfo && (
        <DraftIntelDialog info={game.draftInfo} nameOf={(seat) => playerName(view, seat)}
          onClose={() => setDraftIntelOpen(false)} />
      )}
      {glossary && <Glossary onClose={() => setGlossary(false)} />}
      {referenceDie && <DiceReference die={referenceDie} onClose={() => setReferenceDie(null)} />}
      {feedback && (
        <FeedbackDialog gameId="seasons" gameName="四季物语" onClose={() => setFeedback(false)} />
      )}
      {consoleOpen && consoleReady && me && (
        <ConsoleDialog player={me} onAction={send} onClose={closeConsole} />
      )}
    </div>
    </CardMarkerSources>
    </CardInspection>
  );
}

/** 战况对比浮窗（反馈 #8）：双方水晶/等级/手牌/徽章/卡分/估算总分。 */
function ScoreBoard({ game, mySeat, nameOf, onClose }: {
  game: SeasonsGameView;
  mySeat: number | null;
  nameOf: (seat: number) => string;
  onClose: () => void;
}) {
  const rows = [...game.players]
    .map((player) => {
      const cardPoints = player.played.reduce(
        (sum, card) => sum + (CARD_BY_ID.get(card.printedId ?? card.i)?.points ?? 0), 0);
      const penalty = BADGE_PENALTY[Math.min(3, player.badgesUsed)] ?? 0;
      const finalScore = game.result?.players.find((score) => score.seat === player.seat);
      const crystals = player.crystals + (finalScore?.effectPoints ?? 0);
      const estimate = finalScore?.score ?? (crystals + cardPoints - player.handCount * 5 - penalty);
      return { player, cardPoints, penalty, crystals, estimate };
    })
    .sort((left, right) => right.estimate - left.estimate);
  const teamRows = game.teams?.map((team) => ({
    team,
    // 三英战吕布（反馈 #168/#170）：单人队（吕布）估算分 ×3。
    estimate: rows
      .filter(({ player }) => team.seats.includes(player.seat))
      .reduce((sum, { estimate }) => sum + estimate, 0) * (team.seats.length === 1 ? 3 : 1),
  })) ?? [];
  return (
    <div className="ss-modal-backdrop" role="presentation" onClick={onClose}>
      <div className="ss-modal ss-score-board" role="dialog" aria-modal="true" aria-label="战况对比"
        onClick={(event) => event.stopPropagation()}>
        <h3>战况对比 <small>{game.result?.players.length ? '已计入终局卡牌效果' : '估算分不含卡牌特殊计分'}</small></h3>
        <table>
          <thead>
            <tr><th>玩家</th><th>水晶</th><th>等级</th><th>手牌</th><th>徽章</th><th>卡分</th><th>{game.result?.players.length ? '总分' : '估算'}</th></tr>
          </thead>
          <tbody>
            {rows.map(({ player, cardPoints, penalty, crystals, estimate }) => (
              <tr key={player.seat} className={player.seat === mySeat ? 'ss-score-me' : undefined}>
                <th scope="row">{nameOf(player.seat)}{player.seat === mySeat ? '（你）' : ''}</th>
                <td>{crystals}</td>
                <td>{player.gauge}</td>
                <td>{player.handCount}<small> -{player.handCount * 5}</small></td>
                <td>{player.badgesUsed}<small> -{penalty}</small></td>
                <td>{cardPoints}</td>
                <td className="ss-score-total">{estimate}</td>
              </tr>
            ))}
          </tbody>
          {teamRows.length > 0 && (
            <tfoot>
              {teamRows.map(({ team, estimate }) => (
                <tr key={team.id} className="ss-score-team">
                  <th scope="row" colSpan={6}>{team.name} 队伍总分</th>
                  <td className="ss-score-total">{estimate}</td>
                </tr>
              ))}
            </tfoot>
          )}
        </table>
        <button type="button" className="ss-op-action" onClick={onClose}>关闭</button>
      </div>
    </div>
  );
}
