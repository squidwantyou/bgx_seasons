import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import type { SeasonsCardView } from '@bgx/seasons/protocol/seasons';
import { cardArt, elementArt, markerArt } from '../art';
import { CARD_COPY } from '../card-copy';

type Inspect = (id: number, anchor: { x: number; y: number }) => void;
const Inspection = createContext<Inspect>(() => {});
export function CardInspection({ inspect, children }: { inspect: Inspect; children: ReactNode }) {
  return <Inspection.Provider value={inspect}>{children}</Inspection.Provider>;
}

/** 标记来源：badge 显示来源牌主人的座位号，title 供悬停/读屏区分同名来源（反馈 #138）。 */
export interface MarkerSource {
  badge: number;
  title: string;
  /** 来源牌本身被封印时，标记还在但效果暂不生效。 */
  sealed?: boolean;
}
const MarkerSources = createContext<ReadonlyMap<number, MarkerSource>>(new Map());
export function CardMarkerSources({ sources, children }: {
  sources: ReadonlyMap<number, MarkerSource>; children: ReactNode;
}) {
  return <MarkerSources.Provider value={sources}>{children}</MarkerSources.Provider>;
}
export function TableCard({ card, onClick, selected = false, disabled = false, label }: {
  card: SeasonsCardView; onClick?: () => void; selected?: boolean; disabled?: boolean; label?: string;
}) {
  const inspect = useContext(Inspection);
  const markerSources = useContext(MarkerSources);
  const ref = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppress = useRef(false);
  const origin = useRef({ x: 0, y: 0 });
  const clear = () => { if (timer.current) clearTimeout(timer.current); timer.current = null; };
  const cancel = () => { if (timer.current) suppress.current = true; clear(); };
  useEffect(() => {
    window.addEventListener('scroll', cancel, true);
    window.addEventListener('pointerdown', cancel, true);
    return () => { clear(); window.removeEventListener('scroll', cancel, true); window.removeEventListener('pointerdown', cancel, true); };
  }, []);
  const printedId = card.printedId ?? card.i;
  const open = (x: number, y: number) => { ref.current?.focus(); inspect(printedId, { x, y }); };
  const name = CARD_COPY[printedId]?.nameZh ?? `卡牌 ${printedId}`;
  const unavailable = card.activationErrors?.default;
  // 卡上储元素用尽后 card.stored 仍是全 0 的对象；空对象会留下 .ss-card-reserve
  // 的深色底板（反馈 #106），所以按实际数量判断，而不是按对象是否存在。
  const storedEntries = Object.entries(card.stored ?? {}).filter(([, count]) => (count ?? 0) > 0);
  // 新视图逐枚下发来源 uid；老存档只有数量/生效来源，回退到同款无来源图标。
  const lockSources = card.lockSources ?? (card.lockedBy ? [card.lockedBy] : []);
  const ravenSources = card.ravenSources ?? Array.from({ length: card.ravenTokens ?? 0 }, () => 0);
  const markerLabel = (kind: 'lock' | 'raven', uid: number) => {
    const what = kind === 'lock' ? '钢锁' : '乌鸦复制';
    const source = uid ? markerSources.get(uid) : undefined;
    if (!source) return `${what}标记`;
    return `${what}：${source.title}${source.sealed ? '（来源已封印，暂不生效）' : ''}`;
  };
  const markerText = [
    ...lockSources.map((uid) => markerLabel('lock', uid)),
    ...ravenSources.map((uid) => markerLabel('raven', uid)),
  ].join('；');
  return <span className={`ss-card-wrap${selected ? ' ss-card-selected' : ''}${card.used ? ' ss-card-is-used' : ''}`}>
    <button ref={ref} type="button" className="ss-card" aria-disabled={disabled || !onClick || !!unavailable}
      title={[markerText, unavailable].filter(Boolean).join('；') || undefined}
      aria-label={`${name}${card.used ? '，本回合已激活' : ''}${markerText ? `，${markerText}` : ''}`} aria-pressed={selected}
      onContextMenu={(event) => { event.preventDefault(); clear(); open(event.clientX, event.clientY); }}
      onKeyDown={(event) => {
        if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
          event.preventDefault(); const box = ref.current!.getBoundingClientRect(); open(box.right, box.top);
        }
      }}
      onPointerDown={(event) => {
        if (event.pointerType === 'mouse') { suppress.current = false; clear(); return; }
        if (!event.isPrimary) { cancel(); return; }
        suppress.current = false; origin.current = { x: event.clientX, y: event.clientY };
        timer.current = setTimeout(() => {
          suppress.current = true; timer.current = null; open(origin.current.x, origin.current.y);
        }, 480);
      }}
      onPointerMove={(event) => { if (Math.hypot(event.clientX - origin.current.x, event.clientY - origin.current.y) > 9) cancel(); }}
      onPointerUp={clear} onPointerCancel={cancel}
      onClick={(event) => {
        if (suppress.current) { suppress.current = false; event.preventDefault(); return; }
        if (!disabled) onClick?.();
      }}>
      <img src={cardArt(printedId)} alt="" draggable={false} />
      {card.copyOf && <span className="ss-card-hint">复制：{CARD_COPY[card.i]?.nameZh}</span>}
      {label && <span className="ss-card-hint">{label}</span>}
      {card.used && <span className="ss-card-used">已激活</span>}
      {card.trapArmed && <img className="ss-card-trap" src={markerArt('user-trap')}
        alt="陷阱标记" title="陷阱标记" draggable={false} />}
      {(lockSources.length > 0 || ravenSources.length > 0) && <span className="ss-card-tokens">
        {lockSources.map((uid, index) => {
          const source = markerSources.get(uid);
          return <span className={`ss-card-marker${source?.sealed ? ' ss-card-marker-sealed' : ''}`} key={`lock-${uid}-${index}`}>
            <img src={markerArt('user-deadbolt')} alt="钢锁标记" title={markerLabel('lock', uid)} />
            {source && <b className="ss-card-marker-seat" aria-hidden>{source.badge}</b>}
          </span>;
        })}
        {ravenSources.map((uid, index) => {
          const source = markerSources.get(uid);
          return <span className={`ss-card-marker${source?.sealed ? ' ss-card-marker-sealed' : ''}`} key={`raven-${uid}-${index}`}>
            <img src={markerArt('user-raven-copy')} alt="乌鸦复制标记" title={markerLabel('raven', uid)} />
            {source && <b className="ss-card-marker-seat" aria-hidden>{source.badge}</b>}
          </span>;
        })}
      </span>}
      {!!card.jewelElements?.length && <span className="ss-card-jewels" aria-label="珠宝已封存元素">
        {card.jewelElements.map((element, index) => <img key={index} src={elementArt(element)}
          alt={{ water: '水', earth: '土', fire: '火', air: '风' }[element]} />)}
      </span>}
      {storedEntries.length > 0 && <span className="ss-card-reserve">{storedEntries.flatMap(([element, count]) =>
        Array.from({ length: count ?? 0 }, (_, index) =>
          <img key={`${element}-${index}`} src={elementArt(element as 'water')} alt={element} />))}</span>}
    </button>
  </span>;
}
