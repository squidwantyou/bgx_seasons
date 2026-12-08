import { useEffect, useState, type CSSProperties } from 'react';
import { CARD_BY_ID } from '@bgx/seasons/protocol/seasons-cards-all';
import type { SeasonsDieView, SeasonsPlayerScore, SeasonsPlayerView } from '@bgx/seasons/protocol/seasons';
import { dieArt, markerArt, tableArt } from './art';
import { ReserveBank } from './ReserveBank';
import { TableCard } from './cards/TableCard';
import { BADGE_LABEL, BADGE_PENALTY, MAX_BADGES, type BadgeType } from './badges';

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
  useEffect(() => {
    if (library !== null && count === 0) setLibrary(null);
  }, [library, count]);

  return (
    <section className={`ss-identity${isMe ? ' ss-identity-me' : ''}`}>
      <span className="ss-identity-crystal" title={`水晶分 ${crystalPoints}`}>
        <img src={markerArt('score-crystal')} alt="" /><b>{crystalPoints}</b></span>
      <span className="ss-identity-total" title={`总分 ${estimate} = 水晶 ${crystalPoints} + 牌面分 ${cardPoints} - 手牌 ${player.handCount}×5 - 徽章 ${BADGE_PENALTY[Math.min(3, player.badgesUsed)] ?? 0}`}>（{estimate}）</span>
      <span
        className="ss-identity-points"
        title={`牌面分 ${cardPoints}`}
      >
        <img src={markerArt('score-card')} alt="" /><b>{cardPoints}</b>
      </span>
      <span className="ss-avatar" aria-hidden>{name.slice(0, 1)}</span>
      <span className="ss-seat-no" title={`座位 ${seat + 1}`} aria-label={`座位 ${seat + 1}`}>{seat + 1}</span>
      <b className="ss-identity-name" title={`座位 ${seat + 1} · ${name}`}>
          {name}{teamLabel && <span className="ss-team-label">{teamLabel}</span>}
      </b>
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
      <ReserveBank player={player} selected={[]} paying={false} onSelect={() => {}} />
      {isFirst && <img className="ss-first-player" src={markerArt('first-player')} alt="本轮一号位玩家" title="本轮一号位玩家" />}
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
