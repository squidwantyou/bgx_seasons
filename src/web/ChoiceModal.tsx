import { useEffect, useState } from 'react';
import { CARD_BY_ID } from '@bgx/seasons/protocol/seasons-cards-all';
import {
  ELEMENTS,
  type Element,
  type SeasonsAction,
  type SeasonsCardView,
  type SeasonsGameView,
  type SeasonsElementSource,
  type SeasonsPlayerView,
} from '@bgx/seasons/protocol/seasons';
import { elementArt } from './art';
import { ReserveBank } from './ReserveBank';
import { ElementAllocation } from './ElementAllocation';
import { ElementPips } from './energy/ElementStack';
import { TableCard } from './cards/TableCard';
import './styles.css';

const ELEMENT_NAME: Record<Element, string> = { water: '水', air: '风', fire: '火', earth: '土' };

/** 反馈 #162：单张卡牌选择时，再次点击已选中的牌即视为确认。 */
export function isConfirmCardClick(selected: readonly number[], uid: number, singleCardConfirm: boolean): boolean {
  return singleCardConfirm && selected.includes(uid);
}

function nameOf(card: SeasonsCardView): string {
  return CARD_BY_ID.get(card.i)?.nameZh ?? `卡牌 #${card.i}`;
}

function ChoiceCardButton({
  card,
  selected,
  onClick,
  disabled = false,
}: {
  card: SeasonsCardView;
  selected: boolean;
  onClick: () => void;
  disabled?: boolean;
}) {
  return <TableCard card={card} selected={selected} onClick={onClick} disabled={disabled} />;
}

interface ChoiceModalProps {
  game: SeasonsGameView;
  mySeat: number;
  onSend: (action: SeasonsAction) => void;
  paidSources?: SeasonsElementSource[];
  payTokens?: boolean;
  onSource?: (source: SeasonsElementSource) => void;
  paymentPlayer?: SeasonsPlayerView;
  reserveOnly?: boolean;
}

export function ChoiceModal({ game, mySeat, onSend, paidSources = [], payTokens = false,
  onSource = () => {}, paymentPlayer, reserveOnly = false }: ChoiceModalProps) {
  const pending = game.pendingChoice;
  const [alloc, setAlloc] = useState<Record<Element, number>>({ water: 0, air: 0, fire: 0, earth: 0 });
  const [selectedCards, setSelectedCards] = useState<number[]>([]);
  const [storedPicked, setStoredPicked] = useState<string[]>([]);
  const [pickedBranches, setPickedBranches] = useState<string[]>([]);

  const choiceKey = pending ? `${pending.kind}:${pending.key}:${JSON.stringify(pending.options)}` : '';
  useEffect(() => {
    setAlloc({ water: 0, air: 0, fire: 0, earth: 0 });
    setSelectedCards([]);
    setStoredPicked([]);
    setPickedBranches([]);
  }, [choiceKey]);

  if (!pending || pending.choosingSeat !== mySeat) return null;

  const options = pending.options;
  const title = typeof options.title === 'string' ? options.title : '请选择';
  const label = typeof options.label === 'string' ? options.label : '确认';
  const kind = pending.kind;
  const cards = Array.isArray(options.cards) ? (options.cards as SeasonsCardView[]) : [];
  // H04：看牌类效果（水晶球/望远镜等）把被查看的牌以卡图形式展示给选择者。
  const peeked = options.card && typeof (options.card as { i?: unknown }).i === 'number'
    ? (options.card as unknown as SeasonsCardView) : null;
  const chooser = game.players.find((player) => player.seat === pending.choosingSeat);
  const amount = typeof options.amount === 'number' ? options.amount : kind === 'element_pick' ? 1 : 0;
  const keep = pending.key === 'dragon_skull' ? 3 : typeof options.keep === 'number' ? options.keep : 1;
  // 反馈 #162：单张卡牌选择（如放逐者伊古拉魔的提名）再点一次已选牌即可确认，
  // 不必去底部找确认按钮；底部按钮仍保留，可作为明确入口。
  const singleCardConfirm = kind === 'card_pick' && keep === 1 && options.variable !== true;
  const maxPerElement = (options.maxPerElement ?? {}) as Partial<Record<Element, number>>;
  const allowPartial = options.allowPartial === true;
  const step = typeof options.step === 'string' ? options.step : null;
  const STEP_LABEL: Record<string, string> = {
    source: '第 1/3 步 · 选择源能量',
    amount: '第 2/3 步 · 选择转换数量',
    target: '第 3/3 步 · 选择目标能量',
  };
  const allocTotal = ELEMENTS.reduce((sum, element) => sum + alloc[element], 0);
  // #108/#109：元素分配时把已选元素实时画在标题右侧，不用等点完才看总数。
  const branches = Array.isArray(options.branches)
    ? (options.branches as { id: string; label?: string; enabled?: boolean }[])
    : [];
  // 反馈 #149：远古药剂这类「先多选几个分支、再决定顺序」的选择。
  const branchPick = typeof options.pick === 'number' ? options.pick : 0;
  const elementalBranch = kind === 'branch' && branches.length > 0
    && branches.every((branch) => ELEMENTS.includes(branch.id as Element));
  const showsAllocation = kind === 'element_alloc' || elementalBranch;
  const allocValid = allowPartial
    ? allocTotal >= Number(options.minAmount ?? 0) && allocTotal <= amount : allocTotal === amount;

  const toggleCard = (uid: number) => {
    setSelectedCards((current) => {
      if (current.includes(uid)) return current.filter((item) => item !== uid);
      // #114：单选时再点另一张直接换选，不必先取消。
      if (current.length >= keep) return keep === 1 ? [uid] : current;
      return [...current, uid];
    });
  };

  const submit = (choice: unknown) => onSend({ type: 'resolve-choice', choice });

  let body: React.ReactNode = null;

  if (pending.key === 'fairy_monolith') {
    const monolith = chooser?.played.find((card) => card.u === options.cardUid);
    body = <div className="ss-choice-row ss-monolith-return">
      <div className="ss-stored-picker" aria-label="妖精石碑内的元素">
        {ELEMENTS.flatMap((element) => Array.from({ length: monolith?.stored?.[element] ?? 0 }, (_, index) => {
          const key = `${element}:${index}`;
          return <button type="button" className={`ss-slot${storedPicked.includes(key) ? ' ss-slot-selected' : ''}`}
            key={key} aria-label={`石碑内${ELEMENT_NAME[element]}元素 ${index + 1}`} aria-pressed={storedPicked.includes(key)}
            onClick={() => setStoredPicked((picked) => picked.includes(key) ? picked.filter((item) => item !== key) : [...picked, key])}>
            <img src={elementArt(element)} alt="" />
          </button>;
        }))}
      </div>
      <button type="button" className="ss-button ss-button-primary" disabled={!storedPicked.length}
        onClick={() => submit(Object.fromEntries(ELEMENTS.map((element) =>
          [element, storedPicked.filter((key) => key.startsWith(element + ':')).length])))}>确认取回</button>
    </div>;
  } else if (payTokens || ['energy_swap', 'energy_discard', 'element_pick', 'element_multi'].includes(kind) || options.mode === 'pay') {
    const discarding = kind === 'energy_swap' || kind === 'energy_discard';
    const mirror = pending.key === 'mirror_of_seasons';
    const required = kind === 'energy_swap' ? Number(options.discardAmount ?? Number(options.pool) - Number(options.total))
      : mirror ? 1 : amount;
    const maximum = mirror ? Infinity
      : typeof options.maxAmount === 'number' ? options.maxAmount : required;
    const counts = Object.fromEntries(ELEMENTS.map((element) =>
      [element, paidSources.filter((source) => source.element === element).length]));
    body = <div className="ss-choice-row">
      {(paymentPlayer ?? chooser) && <ReserveBank player={(paymentPlayer ?? chooser)!}
        selected={paidSources} paying compact onSelect={onSource} reserveOnly={reserveOnly} />}
      <span>{discarding ? '弃置' : '已选'} {paidSources.length}{Number.isFinite(maximum) ? ` / ${required}` : ''}</span>
      <button type="button" className="ss-button ss-button-primary" disabled={paidSources.length < required || paidSources.length > maximum}
        onClick={() => submit(kind === 'energy_swap' ? { discard: counts, paidSources }
          : kind === 'element_multi' ? { elements: [...new Set(paidSources.map((source) => source.element))], paidSources }
          : mirror ? { id: options.step === 'amount' ? String(paidSources.length) : paidSources[0]?.element,
            amount: paidSources.length, paidSources }
          : kind === 'element_pick'
          ? { element: paidSources[0]?.element, paidSources }
          : { ...counts, paidSources })}>{discarding ? '弃置所选' : label}</button>
    </div>;
  } else if (kind === 'element_alloc') {
    body = (
      <div className="ss-alloc">
        <ElementAllocation value={alloc} onChange={setAlloc} amount={amount} caps={maxPerElement} />
        <p className="ss-muted">
          共 {allocTotal} / {amount}
          {allowPartial ? '（可以少选）' : ''}
        </p>
        <button
          type="button"
          className="ss-button ss-button-primary"
          disabled={!allocValid}
          onClick={() => submit(alloc)}
        >
          {label}
        </button>
      </div>
    );
  } else if (kind === 'card_pick' || kind === 'card_list' || kind === 'sacrifice_cards') {
    const pool =
      kind === 'sacrifice_cards'
        ? options.source === 'hand_or_play'
          ? [...(chooser?.played ?? []), ...(chooser?.hand ?? [])].filter(
              (card) => CARD_BY_ID.get(card.printedId ?? card.i)?.type === 'familiar' ||
                (card.i === 63 && !card.lockedBy && chooser?.played.some((item) => item.u === card.u)),
            )
          : (chooser?.played ?? []).filter((card) => !options.cageResolution || card.u !== options.summonedUid)
        : kind === 'card_pick' && options.purpose === 'discard'
          ? cards.length ? cards : (chooser?.hand ?? [])
          : cards;
    const orderOnly = kind === 'card_list' && options.orderOnly === true;
    const ordered = orderOnly ? selectedCards : [];
    const moveOrdered = (index: number, delta: number) => {
      const target = index + delta;
      if (target < 0 || target >= ordered.length) return;
      const next = [...ordered];
      [next[index], next[target]] = [next[target]!, next[index]!];
      setSelectedCards(next);
    };
    // 反馈 #110：同一效果同时列出手牌与场牌时，按来源分区并标注，避免混在一排。
    // 反馈 #131：分区同时拉开卡间距，选中描边不再压到相邻卡。
    const handUids = new Set((chooser?.hand ?? []).map((card) => card.u));
    const playedUids = new Set((chooser?.played ?? []).map((card) => card.u));
    const zoneGroups = [
      { zone: 'hand', title: '手牌', cards: pool.filter((card) => handUids.has(card.u)) },
      { zone: 'played', title: '场上', cards: pool.filter((card) => playedUids.has(card.u)) },
      { zone: 'other', title: '其他', cards: pool.filter((card) => !handUids.has(card.u) && !playedUids.has(card.u)) },
    ].filter((group) => group.cards.length > 0);
    const grouped = zoneGroups.length > 1 && !orderOnly;
    const groupTitle = (zone: string, title: string) => (pending.key === 'arus_mimicry'
      ? zone === 'hand' ? '弃置手牌' : zone === 'played' ? '牺牲场牌' : title
      : title);
    const submitPicked = () => submit(kind === 'card_list' || pending.key === 'dragon_skull' ? selectedCards : { uid: selectedCards[0],
      ...((pool.find((card) => card.u === selectedCards[0]) as SeasonsCardView & { seat?: number })?.seat !== undefined
        ? { seat: (pool.find((card) => card.u === selectedCards[0]) as SeasonsCardView & { seat: number }).seat } : {}) });
    const cardButton = (card: SeasonsCardView) => (
      <ChoiceCardButton
        key={card.u}
        card={card}
        selected={selectedCards.includes(card.u)}
        onClick={() => {
          if (Array.isArray(options.legalCardUids) && !options.legalCardUids.includes(card.u)) {
            submit({ uid: card.u });
            return;
          }
          // 反馈 #162：已选中的牌再点一次 = 确认（单选且非可变数量/非排序）。
          if (isConfirmCardClick(selectedCards, card.u, singleCardConfirm)) {
            submitPicked();
            return;
          }
          toggleCard(card.u);
        }}
      />
    );
    body = (
      <div className="ss-choice-cards">
        {orderOnly && (
          <div className="ss-order-strip" aria-label="牌堆顺序：从左到右，最左在牌堆顶">
            {ordered.length === 0 && <p className="ss-order-hint">按「牌堆从上到下」的顺序点选这三张牌。</p>}
            {ordered.map((uid, index) => {
              const card = cards.find((item) => item.u === uid);
              if (!card) return null;
              return (
                <div
                  key={uid}
                  className="ss-order-slot"
                  draggable
                  onDragStart={(event) => { event.dataTransfer.setData('text/plain', String(index)); }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    const from = Number(event.dataTransfer.getData('text/plain'));
                    if (Number.isNaN(from) || from === index) return;
                    const next = [...ordered];
                    const [moved] = next.splice(from, 1);
                    next.splice(index, 0, moved!);
                    setSelectedCards(next);
                  }}
                >
                  <span className="ss-order-rank">第 {index + 1} 张{index === 0 ? '（堆顶）' : ''}</span>
                  <TableCard card={card} onClick={() => toggleCard(uid)} />
                  <div className="ss-order-moves">
                    <button type="button" aria-label="上移" disabled={index === 0} onClick={() => moveOrdered(index, -1)}>◀</button>
                    <button type="button" aria-label="下移" disabled={index === ordered.length - 1} onClick={() => moveOrdered(index, 1)}>▶</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {grouped ? zoneGroups.map((group) => (
          <section className="ss-choice-card-group" key={group.zone} aria-label={groupTitle(group.zone, group.title)}>
            <h4>{groupTitle(group.zone, group.title)} · {group.cards.length}</h4>
            <div className="ss-choice-card-group-list">
              {group.cards.map((card) => cardButton(card))}
            </div>
          </section>
        )) : pool.map((card) => cardButton(card))}
        <button
          type="button"
          className="ss-button ss-button-primary ss-choice-confirm"
          disabled={options.variable ? false : selectedCards.length !== keep}
          onClick={submitPicked}
        >
          {label}
        </button>
      </div>
    );
  } else if (kind === 'multi_player_pick') {
    // #69：收回只适用于魔法物品；此前把神仆等在场牌也列成候选，点选后被服务端拒绝。
    // 牺牲（purpose='sacrifice'）仍可选任意在场牌。
    const candidates = options.purpose === 'return'
      ? (chooser?.played ?? []).filter(
          (card) => CARD_BY_ID.get(card.printedId ?? card.i)?.type === 'magic_item',
        )
      : (chooser?.played ?? []);
    body = (
      <div className="ss-choice-cards">
        {candidates.map((card) => (
          <ChoiceCardButton
            key={card.u}
            card={card}
            selected={selectedCards.includes(card.u)}
            onClick={() => setSelectedCards([card.u])}
          />
        ))}
        {candidates.length === 0 && <p className="ss-muted">场上没有可收回的魔法物品。</p>}
        <button
          type="button"
          className="ss-button ss-button-primary"
          disabled={selectedCards.length !== 1}
          onClick={() => submit({ uid: selectedCards[0] })}
        >
          {label}
        </button>
      </div>
    );
  } else if (kind === 'branch' && branchPick > 0 && !elementalBranch) {
    const toggleBranch = (branch: { id: string; enabled?: boolean }) => {
      if (branch.enabled === false) return;
      setPickedBranches((current) => {
        if (current.includes(branch.id)) return current.filter((item) => item !== branch.id);
        if (current.length >= branchPick) return [...current.slice(1), branch.id];
        return [...current, branch.id];
      });
    };
    body = (
      <div className="ss-choice-row" role="group" aria-label={title}>
        {cards.length > 0 && <div className="ss-choice-preview">{cards.map((card) => <TableCard key={card.u} card={card} />)}</div>}
        <p className="ss-muted">选择 {branchPick} 种效果（已选 {pickedBranches.length} / {branchPick}），确认后再决定结算顺序。</p>
        {branches.map((branch) => (
          <button key={branch.id} type="button"
            className={`ss-button${pickedBranches.includes(branch.id) ? ' ss-button-primary' : ''}`}
            aria-label={branch.label ?? branch.id}
            aria-pressed={pickedBranches.includes(branch.id)}
            disabled={branch.enabled === false}
            onClick={() => toggleBranch(branch)}>
            {branch.label ?? branch.id}
          </button>
        ))}
        <button type="button" className="ss-button ss-button-primary"
          disabled={pickedBranches.length !== branchPick}
          onClick={() => submit({ ids: pickedBranches })}>{label || '确认选择'}</button>
      </div>
    );
  } else if (kind === 'branch') {
    body = elementalBranch ? <div className="ss-alloc">
      <ElementAllocation value={alloc} onChange={setAlloc} amount={1}
        allowed={branches.filter((branch) => branch.enabled !== false).map((branch) => branch.id as Element)} />
      <button type="button" className="ss-button ss-button-primary" disabled={allocTotal !== 1}
        onClick={() => submit({ id: ELEMENTS.find((element) => alloc[element] === 1) })}>{label}</button>
    </div> : (
      <div className="ss-choice-row">
        {cards.length > 0 && <div className="ss-choice-preview">{cards.map((card) => <TableCard key={card.u} card={card} />)}</div>}
        {branches.map((branch) => (
          <button
            key={branch.id}
            type="button"
            className="ss-button"
             aria-label={ELEMENTS.includes(branch.id as Element) ? ELEMENT_NAME[branch.id as Element] : branch.label ?? branch.id}
            disabled={branch.enabled === false}
            onClick={() => submit({ id: branch.id })}
          >
            {ELEMENTS.includes(branch.id as Element)
              ? <ElementPips element={branch.id as Element} count={1} size="sm" />
              : branch.label ?? branch.id}
          </button>
        ))}
      </div>
    );
  } else if (kind === 'month_advance') {
    // 反馈 #86：前进/后退都要能选 1–3 格。原先只有一组「1/2/3 格」选择再点方向，
    // 玩家看到的是「后退 1」一个按钮，以为不能后退 2/3。现在两个方向各三档，一眼可选。
    body = (
      <div className="ss-month-move">
        {([
          ['backward', '后退', '←'],
          ['forward', '前进', '→'],
        ] as const).map(([direction, label, arrow]) => (
          <div key={direction} className={`ss-month-move-row is-${direction}`}>
            <span className="ss-month-move-label">{label}</span>
            {[1, 2, 3].map((step) => (
              <button
                key={step}
                type="button"
                className={`ss-button${direction === 'forward' ? ' ss-button-primary' : ''}`}
                aria-label={`${label} ${step} 格`}
                onClick={() => submit({ direction, steps: step })}
              >
                {direction === 'backward' ? `${arrow} ${step}` : `${step} ${arrow}`}
              </button>
            ))}
          </div>
        ))}
      </div>
    );
  } else {
    body = <p className="ss-muted">暂不支持的选择类型：{kind}</p>;
  }

  return (
    <div className="ss-inline-choice" role="group" aria-label={title}>
        <div className="ss-choice-head">
          <h3>{title}</h3>
          {showsAllocation && <div className={`ss-alloc-preview${allocTotal ? '' : ' is-empty'}`}
            aria-label={`已选 ${allocTotal} 个元素`} aria-live="polite">
            {allocTotal === 0
              ? <span className="ss-alloc-preview-empty">已选元素会显示在这里</span>
              : ELEMENTS.flatMap((element) => Array.from({ length: alloc[element] }, (_, index) =>
                <img key={`${element}-${index}`} src={elementArt(element)}
                  alt={`已选${ELEMENT_NAME[element]}元素 ${index + 1}`} title={ELEMENT_NAME[element]} />))}
            {allocTotal > 0 && <span className="ss-alloc-preview-count">{allocTotal} / {amount}</span>}
          </div>}
        </div>
        {peeked && <div className="ss-choice-peek"><TableCard card={peeked} /><small>{nameOf(peeked)}</small></div>}
        {step && <p className="ss-choice-step">{STEP_LABEL[step] ?? step}</p>}
        {singleCardConfirm && <p className="ss-order-hint">再点一次已选中的牌即可{label}</p>}
        {body}
        {options.optional === true && <button type="button" className="ss-button" onClick={() => submit('skip')}>放弃</button>}
    </div>
  );
}
