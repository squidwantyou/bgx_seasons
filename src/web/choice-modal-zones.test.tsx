/**
 * 反馈 #110：同一效果同时影响手牌与场上时，操作界面要把两个区域分开并标注。
 *
 * 做法：`ChoiceModal` 的卡牌选择分支按 uid 落在 `chooser.hand` / `chooser.played`
 * 分区；只有两个区域同时出现候选时才分区，纯手牌/纯场上保持原来的单排。
 */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { RandomSource } from '@bgx/protocol';
import { seasons } from '@bgx/seasons/server/engine';
import type { SeasonsGameView } from '@bgx/seasons/protocol/seasons';
import { ChoiceModal } from './ChoiceModal';

function makeRng(seed: number): RandomSource {
  let state = seed >>> 0;
  const next = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int(maxExclusive) { return Math.floor(next() * maxExclusive); },
    pick(items) { return items[Math.floor(next() * items.length)]!; },
    shuffle(items) {
      const out = [...items];
      for (let i = out.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j]!, out[i]!];
      }
      return out;
    },
  };
}

/** 造一个“手牌 2 张、场上 1 张”的局面，再注入一条卡牌选择待选。 */
function makeGame(mixed: boolean): SeasonsGameView {
  const state = seasons.setup(2, {}, makeRng(11));
  state.phase = 'play';
  state.turnOwner = 0;
  const player = state.players[0]!;
  const picked = player.draftHand.slice(0, 3);
  player.draftHand = player.draftHand.slice(3);
  player.hand = picked.slice(0, 2).map((card) => ({ ...card }));
  player.played = [{ i: picked[2]!.i, u: picked[2]!.u }];

  const before = seasons.view(state, 0, true);
  const hand = before.players[0]!.hand ?? [];
  const played = before.players[0]!.played;
  const cards = mixed ? [hand[0]!, played[0]!] : [hand[0]!, hand[1]!];
  state.pendingChoice = {
    kind: 'card_pick',
    key: 'zone-test',
    choosingSeat: 0,
    options: { title: '选择一张牌', keep: 1, cards },
  };
  return seasons.view(state, 0, true);
}

function render(mixed: boolean): string {
  return renderToStaticMarkup(
    <ChoiceModal game={makeGame(mixed)} mySeat={0} onSend={() => {}} />,
  );
}

describe('卡牌选择按手牌/场上分区 (#110)', () => {
  it('手牌与场上同时出现候选时分成两区并带标题', () => {
    const html = render(true);
    expect(html).toContain('手牌 · 1');
    expect(html).toContain('场上 · 1');
    expect(html).toContain('ss-choice-card-group');
  });

  it('只有手牌候选时不分区，保持原来的单排', () => {
    const html = render(false);
    expect(html).not.toContain('ss-choice-card-group');
    expect(html).not.toContain('手牌 ·');
  });
});
