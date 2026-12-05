import { ELEMENTS, type SeasonsElementSource, type SeasonsPlayerView } from '@bgx/seasons/protocol/seasons';
import { CARD_BY_ID } from '@bgx/seasons/protocol/seasons-cards-all';
import { elementArt, starArt, markerArt } from './art';
import { CARD_COPY } from './card-copy';

export const sourceKey = (source: SeasonsElementSource) =>
  `${source.source}:${source.cardUid ?? 0}:${source.slot ?? 0}:${source.element}`;

/** 当前可支付（可晶化）的全部元素源：储备 + 未锁定、未封存的储元素卡。 */
export function payableSources(player: SeasonsPlayerView): SeasonsElementSource[] {
  const reserve = ELEMENTS.flatMap((element) => Array.from({ length: player.energies[element] },
    (_, slot) => ({ element, slot, source: 'reserve' as const })));
  const stored = player.played.filter((card) => !card.lockedBy &&
    !CARD_BY_ID.get(card.i)?.effect?.abilities?.some((a) => a.kind === 'sealed_energy') &&
    CARD_BY_ID.get(card.i)?.effect?.abilities?.some((a) => a.kind === 'reserve_slot'))
    .flatMap((card) => ELEMENTS.flatMap((element) => Array.from({ length: card.stored?.[element] ?? 0 },
      (_, slot) => ({ element, slot, source: 'card' as const, cardUid: card.u }))));
  return [...reserve, ...stored];
}

export function ReserveBank({ player, selected, paying, onSelect, reserveOnly = false, compact = false }: {
  player: SeasonsPlayerView; selected: readonly SeasonsElementSource[]; paying: boolean;
  reserveOnly?: boolean;
  compact?: boolean;
  onSelect: (source: SeasonsElementSource) => void;
}) {
  const ids = new Set(selected.map(sourceKey));
  const sources = payableSources(player);
  const reserve = sources.filter((source) => source.source === 'reserve');
  const stored = sources.filter((source) => source.source === 'card');
  const names = { water: '水', air: '风', fire: '火', earth: '土' };
  const cardName = (source: SeasonsElementSource) => source.cardUid
    ? CARD_COPY[player.played.find((c) => c.u === source.cardUid)?.i ?? -1]?.nameZh ??
      CARD_BY_ID.get(player.played.find((c) => c.u === source.cardUid)?.i ?? -1)?.nameZh ?? '卡牌'
    : '';
  const token = (source: SeasonsElementSource) => <button type="button" key={sourceKey(source)}
    className={`ss-slot${ids.has(sourceKey(source)) ? ' ss-slot-selected' : ''}${source.cardUid ? ' ss-slot-from-card' : ''}`}
    disabled={!paying}
    title={source.cardUid ? `来自「${cardName(source)}」` : '储备区'}
    aria-pressed={ids.has(sourceKey(source))}
    aria-label={`${source.cardUid ? `${CARD_COPY[player.played.find((c) => c.u === source.cardUid)!.i]?.nameZh}上的` : '储备'}${names[source.element]}元素 ${source.slot! + 1}`}
    onClick={() => onSelect(source)}><img src={elementArt(source.element)} alt="" /></button>;
  return <>
    <div className="ss-reserve" aria-label="元素储备">{reserve.map(token)}
      {Array.from({ length: Math.max(0, player.maxEnergy - reserve.length) },
        (_, index) => <span key={`empty-${index}`} className="ss-slot" aria-label="空元素槽" />)}
    </div>
    {paying && !reserveOnly && stored.length > 0 && <div className="ss-card-sources" aria-label="卡上可支付元素">
      {player.played.filter((card) => stored.some((source) => source.cardUid === card.u)).map((card) =>
        <div className="ss-source-pool" key={card.u}><small>来自「{CARD_COPY[card.i]?.nameZh ?? CARD_BY_ID.get(card.i)?.nameZh}」</small>
          <div className="ss-choice-row">{stored.filter((source) => source.cardUid === card.u).map(token)}</div></div>)}
    </div>}
    {!compact && <div className="ss-identity-stats"><span><img src={starArt()} alt="唤能" />{player.gauge}</span><span>手牌 {player.handCount}</span>
      <img className="ss-badge-penalty" src={markerArt(`penalty-${Math.min(3, player.badgesUsed)}`)}
        alt={`徽章扣分 ${[0, 5, 12, 20][Math.min(3, player.badgesUsed)]}`} /></div>}
  </>;
}
