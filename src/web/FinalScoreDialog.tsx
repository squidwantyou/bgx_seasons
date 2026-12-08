import { X } from 'lucide-react';
import type { SeasonsGameView, SeasonsPlayerScore } from '@bgx/seasons/protocol/seasons';
import { useDialog } from '@bgx/game-kit/use-dialog';

const SEAT_COLORS = ['#72520c', '#155d87', '#26652d', '#963620'];

function rankOf(all: SeasonsPlayerScore[], score: SeasonsPlayerScore) {
  return 1 + all.filter((other) => other.score > score.score ||
    (other.score === score.score && other.cardsInPlay > score.cardsInPlay)).length;
}

export function FinalScoreDialog({ game, mySeat, nameOf, onClose }: {
  game: SeasonsGameView;
  mySeat: number | null;
  nameOf: (seat: number) => string;
  onClose: () => void;
}) {
  const ref = useDialog(onClose);
  const result = game.result;
  if (!result) return null;
  const sorted = [...result.players].sort((a, b) =>
    b.score - a.score || b.cardsInPlay - a.cardsInPlay || a.seat - b.seat);
  const teams = result.teams ?? [];
  const teamOf = (seat: number) => teams.find((team) => team.seats.includes(seat));
  const winningTeam = result.winnerTeam != null
    ? teams.find((team) => team.id === result.winnerTeam)
    : undefined;
  const headline = teams.length > 0
    ? result.draw
      ? `平局（${teams.map((team) => `${team.name} ${team.score}`).join('，')}）`
      : winningTeam
        ? `${winningTeam.name} 获胜（${winningTeam.score} 分）`
        : '对局结束'
    : result.draw
      ? '平局'
      : result.winner === null
        ? '对局结束'
        : `${nameOf(result.winner)} 获胜`;

  return <div className="ss-modal-backdrop" onClick={onClose}>
    <div ref={ref} className="ss-final-dialog" role="dialog" aria-modal="true"
      aria-labelledby="ss-final-title" onClick={(event) => event.stopPropagation()}>
      <header>
        <div>
          <h2 id="ss-final-title">终局结算</h2>
          <p>{headline}</p>
        </div>
        <button type="button" title="关闭终局结算" aria-label="关闭终局结算" onClick={onClose}><X size={20} /></button>
      </header>
      {teams.length > 0 && (
        <div className="ss-final-teams" aria-label="队伍总分">
          {teams.map((team) => (
            <div key={team.id} className={`ss-final-team${team.rank === 1 ? ' ss-final-team-first' : ''}`}>
              <span className="ss-result-rank" aria-label={`第 ${team.rank} 名`}>{team.rank}</span>
              <b>{team.name}</b>
              <span>{team.seats.map(nameOf).join(' + ')}</span>
              <strong className="ss-final-team-score">{team.score}</strong>
            </div>
          ))}
        </div>
      )}
      <div className="ss-final-scroll" tabIndex={0}>
        <table className="ss-final-table">
          <thead><tr>
            <th scope="col">玩家</th>
            <th scope="col">第3年结束<br />时的分数</th>
            <th scope="col">卡牌：<br />原始得分</th>
            <th scope="col">卡牌：<br />终局效果</th>
            <th scope="col">特权行动</th>
            <th scope="col">手牌</th>
            <th scope="col" title="本局未启用能力片">能力片</th>
            <th scope="col">最终分数</th>
          </tr></thead>
          <tbody>{sorted.map((score) => {
            const team = teamOf(score.seat);
            const winningRow = teams.length > 0
              ? result.winnerTeam != null && team?.id === result.winnerTeam
              : score.seat === result.winner && !result.draw;
            return <tr key={score.seat}
              className={`ss-result-row${winningRow ? ' ss-result-first' : ''}${score.seat === mySeat ? ' ss-result-me' : ''}`}>
              <th scope="row">
                <span className="ss-result-rank" aria-label={`第 ${team?.rank ?? rankOf(result.players, score)} 名`}>
                  {team?.rank ?? rankOf(result.players, score)}
                </span>
                <span className="ss-result-seat" style={{ color: SEAT_COLORS[score.seat % SEAT_COLORS.length] }}>
                  {nameOf(score.seat)}
                </span>
                {team && <span className="ss-team-label">{team.name}</span>}
              </th>
              <td data-score="crystals">{score.crystals}</td>
              <td data-score="cards">{score.cardPoints}</td>
              <td data-score="effects">{score.effectPoints}</td>
              <td data-score="badges">{-score.badgePenalty || 0}</td>
              <td data-score="hand">{-score.handPenalty || 0}</td>
              <td data-score="ability">0</td>
              <td data-score="total"><strong>{score.score}</strong></td>
            </tr>;
          })}</tbody>
        </table>
      </div>
    </div>
  </div>;
}
