/**
 * 反馈 #149：远古药剂先 4 选 2，再单独决定两种效果的结算顺序。
 *
 * 第一段 pending 带 `options.pick = 2`，ChoiceModal 渲染成可多选的分支按钮 +
 * 「确认选择」，点满之前不能确认；第二段换成两个「先结算/后结算」按钮，
 * 点一下即提交顺序。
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

const BRANCHES = [
  { id: 'transmute', label: '储备能量全部晶化，每个 4 水晶' },
  { id: 'draw', label: '抽 2 张，保留 1 张' },
  { id: 'gauge', label: '召唤等级 +2' },
  { id: 'energy', label: '获得 4 个任意能量' },
];

function makeGame(options: Record<string, unknown>, key = 'potion_of_the_ancients'): SeasonsGameView {
  const state = seasons.setup(2, {}, makeRng(17));
  state.phase = 'play';
  state.turnOwner = 0;
  state.pendingChoice = { kind: 'branch', key, choosingSeat: 0, options };
  return seasons.view(state, 0, true);
}

describe('远古药剂先选两种再定顺序 (#149)', () => {
  it('第一段是多选：4 个分支、已选计数与默认禁用的确认按钮', () => {
    const html = renderToStaticMarkup(
      <ChoiceModal
        game={makeGame({ title: '远古药剂：选择两种效果，再决定结算顺序', label: '确认', pick: 2, branches: BRANCHES })}
        mySeat={0}
        onSend={() => {}}
      />,
    );
    expect(html).toContain('选择两种效果');
    expect(html).toContain('已选 0 / 2');
    expect(html.match(/aria-pressed="false"/g)).toHaveLength(4);
    expect(html).toContain('确认');
    // 确认按钮在点满两个之前禁用。
    expect(html).toMatch(/<button[^>]*disabled[^>]*>确认<\/button>/);
  });

  it('第二段只给「先结算/后结算」两个按钮，不再带多选计数', () => {
    const html = renderToStaticMarkup(
      <ChoiceModal
        game={makeGame({
          title: '远古药剂：选择两种效果的结算顺序',
          label: '确认顺序',
          effects: ['energy', 'gauge'],
          branches: [
            { id: '0', label: '先结算：获得 4 个任意能量' },
            { id: '1', label: '后结算：召唤等级 +2' },
          ],
        }, 'potion_of_the_ancients_order')}
        mySeat={0}
        onSend={() => {}}
      />,
    );
    expect(html).toContain('先结算：获得 4 个任意能量');
    expect(html).toContain('后结算：召唤等级 +2');
    expect(html).not.toContain('已选 0 / 2');
  });
});
