import type { SeasonsCardView, SeasonsDraftInfoView } from '@bgx/seasons/protocol/seasons';
import { TableCard } from './cards/TableCard';

function roundLabel(rounds: number[]): string {
  const sorted = [...rounds].sort((a, b) => a - b);
  if (sorted.length === 0) return '';
  if (sorted.length === 1) return `第 ${sorted[0]} 抓`;
  const contiguous = sorted.every((round, index) => index === 0 || round === sorted[index - 1]! + 1);
  return contiguous
    ? `第 ${sorted[0]}–${sorted[sorted.length - 1]} 抓`
    : `第 ${sorted.join('、')} 抓`;
}

function CardSet({ cards }: { cards: SeasonsCardView[] }) {
  return (
    <div className="ss-draft-intel-cards">
      {cards.map((card) => <TableCard key={card.u} card={card} disabled />)}
    </div>
  );
}

/** 轮抽情报：只展示当前查看者从自己手牌传递中能推断出的其他玩家拿牌。 */
export function DraftIntelDialog({ info, nameOf, onClose }: {
  info: SeasonsDraftInfoView;
  nameOf: (seat: number) => string;
  onClose: () => void;
}) {
  const pair = info.playerCount === 2;
  const knownCount = info.groups.reduce((sum, group) => sum + group.cards.length, 0);
  const totalOtherPicks = (info.playerCount - 1) * 9;
  const pairKnown = new Map<number, SeasonsCardView>();
  if (pair) {
    for (const group of info.groups) {
      if (group.cards.length === 1 && group.rounds.length === 1) {
        pairKnown.set(group.rounds[0]!, group.cards[0]!);
      }
    }
  }
  const groups = [...info.groups].sort((left, right) => {
    const leftRound = Math.min(...left.rounds);
    const rightRound = Math.min(...right.rounds);
    return leftRound - rightRound || left.cards.length - right.cards.length;
  });
  return (
    <div className="ss-modal-backdrop" role="presentation" onClick={onClose}>
      <div className="ss-modal ss-draft-intel" role="dialog" aria-modal="true" aria-label="轮抽情报"
        onClick={(event) => event.stopPropagation()}>
        <h3>轮抽情报 <small>只显示从你的手牌能推断出的其他玩家抓牌</small></h3>
        <p className="ss-draft-intel-summary">
          已推断 {knownCount} 张 / 其他玩家共 {totalOtherPicks} 张抓牌
          {info.unknownCount > 0 ? `（${info.unknownCount} 张无法推断）` : ''}
        </p>
        {pair ? (
          <>
            <p className="ss-draft-intel-note">
              二人局：对方第 2–9 抓都能由手牌传递推出；第 1 抓在你看到牌之前已被拿走，无法推断。
            </p>
            <div className="ss-draft-intel-list ss-draft-intel-pair-grid">
              {Array.from({ length: 9 }, (_, index) => index + 1).map((round) => {
                const card = pairKnown.get(round);
                return (
                  <div className="ss-draft-intel-row ss-draft-intel-cell" key={round}>
                    <span className="ss-draft-intel-round">第 {round} 抓</span>
                    {card ? (
                      <CardSet cards={[card]} />
                    ) : (
                      <span className="ss-draft-intel-missing">
                        {round === 1 ? '无法推断' : '尚未推断'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <>
            <p className="ss-draft-intel-note">
              多人局：同一手牌回到你手里时，就能推断出期间被其他玩家拿走的 {info.playerCount - 1} 张牌；
              组内每名玩家各拿一张，但无法确定谁拿哪张。在你第一次看到手牌之前已被拿走的牌无法推断。
            </p>
            {groups.length === 0 ? (
              <p className="ss-draft-intel-empty">
                还没有可推断的抓牌组。继续轮抽，同一手牌回到你手里时会在这里出现。
              </p>
            ) : (
              <div className="ss-draft-intel-list">
                {groups.map((group, index) => (
                  <div className="ss-draft-intel-row ss-draft-intel-group" key={index}>
                    <div className="ss-draft-intel-group-head">
                      <span className="ss-draft-intel-round">{roundLabel(group.rounds)}</span>
                      {group.final && <span className="ss-draft-intel-final">末尾</span>}
                    </div>
                    <CardSet cards={group.cards} />
                    <span className="ss-draft-intel-missing">
                      {group.cards.length === 1 && group.seats.length === 1
                        ? `${nameOf(group.seats[0]!)} 拿走（可确定）`
                        : `${group.seats.map((seat) => nameOf(seat)).join('、')} 各拿一张（无法对应到人）`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
        <button type="button" className="ss-op-action" onClick={onClose}>关闭</button>
      </div>
    </div>
  );
}
