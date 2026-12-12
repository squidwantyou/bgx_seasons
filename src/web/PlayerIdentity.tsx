import { useEffect, useState, type CSSProperties } from 'react';
import { CARD_BY_ID } from '@bgx/seasons/protocol/seasons-cards-all';
import { ELEMENTS, type SeasonsDieView, type SeasonsPlayerScore, type SeasonsPlayerView } from '@bgx/seasons/protocol/seasons';
import { dieArt, elementArt, markerArt, starArt, tableArt } from './art';
import { TableCard } from './cards/TableCard';
import { BADGE_LABEL, BADGE_PENALTY, MAX_BADGES, type BadgeType } from './badges';

const ELEMENT_NAMES: Record<(typeof ELEMENTS)[number], string> = { water: '水', air: '风', fire: '火', earth: '土' };

export function PlayerIdentity({
  player,
  name,
  isMe,
  canAct,
  drawUpgrade,
  selectedDice,
  onBadge,
  crystalBadgeLocked = false,
  finalScore,
  teamLabel,
  isFirst,
  seat,
}: {
  player: SeasonsPlayerView;
  name: string;
  isMe: boolean;
  canAct: boolean;
  drawUpgrade: boolean;
  selectedDice: SeasonsDieView[];
  onBadge: (type: BadgeType) => void;
  /** 本局「禁用晶化特权叠加」且本人本行动轮已用过徽章 2。 */
  crystalBadgeLocked?: boolean;
  finalScore?: SeasonsPlayerScore;
  /** 组队赛的队伍名；个人赛为空。 */
  teamLabel?: string | null;
  isFirst: boolean;
  seat: number;
}) {
  const [library, setLibrary] = useState<2 | 3 | null>(null);
  const used = Math.min(MAX_BADGES, player.badgesUsed);
  const cardPoints = player.played.reduce((sum, card) => sum + (CARD_BY_ID.get(card.printedId ?? card.i)?.points ?? 0), 0);
  const crystalPoints = player.crystals + (finalScore?.effectPoints ?? 0);
  const estimate = finalScore?.score ?? (player.crystals + cardPoints - player.handCount * 5
    - (BADGE_PENALTY[Math.min(3, player.badgesUsed)] ?? 0));
  const count = library === 2 ? player.library2Count : library === 3 ? player.library3Count : 0;
  const cards = library === 2 ? player.library2 : library === 3 ? player.library3 : null;
  const badges = tableArt('bonuses');
  const energyTotal = ELEMENTS.reduce((sum, element) => sum + player.energies[element], 0);
  const emptySlots = Math.max(0, player.maxEnergy - energyTotal);
  useEffect(() => {
    if (library !== null && count === 0) setLibrary(null);
  }, [library, count]);

  return (
    <section className={`ss-identity${isMe ? ' ss-identity-me' : ''}${isFirst ? ' ss-identity-first' : ''}`}>
      <div className="ss-id-head">
        <span className="ss-avatar" aria-hidden>{name.slice(0, 1)}</span>
        <span className="ss-id-who">
          <b className="ss-identity-name" title={`座位 ${seat + 1} · ${name}`}>{name}</b>
          <span className="ss-id-meta">
            <span className="ss-seat-no" title={`座位 ${seat + 1}`} aria-label={`座位 ${seat + 1}`}>座位 {seat + 1}</span>
            {isFirst && <span className="ss-first-badge" title="本轮一号位玩家">先手</span>}
            {teamLabel && <span className="ss-team-label">{teamLabel}</span>}
          </span>
        </span>
      </div>
      <div className="ss-id-score">
        <span className="ss-score" title={`水晶分 ${crystalPoints}`}>
          <img src={markerArt('score-crystal')} alt="水晶分" /><b>{crystalPoints}</b></span>
        <span className="ss-score" title={`牌面分 ${cardPoints}`}>
          <img src={markerArt('score-card')} alt="牌面分" /><b>{cardPoints}</b></span>
        <span className="ss-score ss-score-total"
          title={`总分 ${estimate} = 水晶 ${crystalPoints} + 牌面分 ${cardPoints} - 手牌 ${player.handCount}×5 - 徽章 ${BADGE_PENALTY[Math.min(3, player.badgesUsed)] ?? 0}`}>
          ≈{estimate}</span>
      </div>
      <div className="ss-energy"
        aria-label={`元素储备 水${player.energies.water} 风${player.energies.air} 火${player.energies.fire} 土${player.energies.earth}，上限 ${player.maxEnergy}`}>
        <span className="ss-energy-pips" title={`已用 ${energyTotal} / 上限 ${player.maxEnergy}`}>
          {ELEMENTS.filter((element) => player.energies[element] > 0).map((element) => (
            <i key={element} className={`ss-energy-run ss-energy-run-${element}`}
              style={{ width: `${player.energies[element] * 14 - 3}px` }} />
          ))}
          {emptySlots > 0 && (
            <i className="ss-energy-run ss-energy-run-empty" style={{ width: `${emptySlots * 14 - 3}px` }} />
          )}
        </span>
        <span className="ss-energy-counts">
          {ELEMENTS.map((element) => (
            <span key={element}
              className={`ss-energy-count ss-energy-count-${element}${player.energies[element] > 0 ? '' : ' ss-energy-count-empty'}`}
              title={`${ELEMENT_NAMES[element]}元素 ${player.energies[element]}`}>
              <img src={elementArt(element)} alt="" /><b>{player.energies[element]}</b>
            </span>
          ))}
        </span>
      </div>
      {selectedDice.length > 0 && (
        <span className="ss-identity-dice" aria-label={`${name} 已选择的季节骰`}>
          {selectedDice.map((die) => {
            const art = dieArt(die.letter, die.id, die.face);
            return art ? (
              <img key={die.id} src={art} alt="" draggable={false} />
            ) : (
              <i key={die.id} aria-hidden />
            );
          })}
        </span>
      )}
      <div className="ss-identity-stats">
        <span className="ss-stat" title={`唤能 ${player.gauge}`}><img src={starArt()} alt="唤能" /><b>{player.gauge}</b></span>
        <span className="ss-stat" title={`手牌 ${player.handCount} 张`}>手牌 <b>{player.handCount}</b></span>
        <img className={`ss-badge-penalty${player.badgesUsed > 0 ? '' : ' ss-badge-penalty-none'}`}
          src={markerArt(`penalty-${Math.min(3, player.badgesUsed)}`)}
          alt={`徽章扣分 ${[0, 5, 12, 20][Math.min(3, player.badgesUsed)]}`} />
      </div>
      {isMe && (
      <div className="ss-badge-grid" aria-label="徽章行动">
        {[1, 2, 3, 4].map((type) => {
          const locked = used >= MAX_BADGES || (type === 2 && crystalBadgeLocked);
          return (
            <button
              key={type}
              type="button"
              className={`ss-badge${used >= MAX_BADGES ? ' ss-badge-used' : ''}${
                isMe && (type === 4 ? drawUpgrade : canAct) && !locked ? ' ss-badge-ready' : ''
              }`}
              disabled={!isMe || !(type === 4 ? drawUpgrade : canAct) || locked}
              title={`${BADGE_LABEL[type as BadgeType]}${
                type === 2 && crystalBadgeLocked
                  ? '（本局设置：每回合限一次，本回合已用）'
                  : used >= MAX_BADGES ? '（已用完）' : ''
              }`}
              aria-label={BADGE_LABEL[type as BadgeType]}
              onClick={() => onBadge(type as BadgeType)}
              data-badge={type}
              style={badges ? ({ '--ss-bonus-image': `url("${badges}")` } as CSSProperties) : undefined}
            >
              <img src={markerArt(`badge-${type}`)} alt="" />
            </button>
          );
        })}
      </div>
      )}
      <div className="ss-year-pips">
        {[2, 3].filter((year) => (year === 2 ? player.library2Count : player.library3Count) > 0).map((year) => (
          <button
            key={year}
            type="button"
            className={library === year ? 'ss-year-active' : undefined}
            onClick={() => setLibrary((current) => (current === year ? null : (year as 2 | 3)))}
            title={`查看第 ${year} 年手牌`}
            aria-label={`查看第 ${year} 年手牌`}
            aria-pressed={library === year}
          >
            <img src={markerArt(`year-${year}`)} alt="" />
          </button>
        ))}
      </div>
      {library !== null && count > 0 && (
        <div className="ss-year-overlay">
          <header>
            <b>第 {library} 年</b>
            <span>{count} 张</span>
            <button type="button" onClick={() => setLibrary(null)} aria-label="关闭年份手牌">×</button>
          </header>
          <div>
            {isMe && cards
              ? cards.map((card) => (
                  <TableCard key={card.u} card={card} />
                ))
              : Array.from({ length: Math.min(count, 9) }, (_, index) => (
                  <span className="ss-card-back" key={index} aria-label="隐藏的年份手牌" />
                ))}
          </div>
        </div>
      )}
    </section>
  );
}
