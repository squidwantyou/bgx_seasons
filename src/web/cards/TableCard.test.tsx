import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { SeasonsCardView } from '@bgx/seasons/protocol/seasons';
import { CardMarkerSources, TableCard } from './TableCard';

const base = { i: 20, u: 1 } as SeasonsCardView;

describe('TableCard 卡上放置区 (#106)', () => {
  it('stored 全为 0 时不再渲染放置区底板', () => {
    const html = renderToStaticMarkup(
      <TableCard card={{ ...base, stored: { water: 0, air: 0, fire: 0, earth: 0 } }} />,
    );
    expect(html).not.toContain('ss-card-reserve');
  });

  it('仍有元素时照常渲染', () => {
    const html = renderToStaticMarkup(
      <TableCard card={{ ...base, stored: { water: 1, air: 0 } }} />,
    );
    expect(html).toContain('ss-card-reserve');
  });
});

describe('TableCard 标记来源 (#138)', () => {
  it('钢锁与乌鸦逐枚渲染，并显示来源牌主人的座位号', () => {
    const html = renderToStaticMarkup(
      <CardMarkerSources sources={new Map([
        [8001, { badge: 1, title: '座位1·甲「阿尔戈斯的魔藤」' }],
        [8002, { badge: 2, title: '座位2·乙「篡夺者乌鸦」' }],
      ])}>
        <TableCard card={{ ...base, lockSources: [8001], ravenSources: [8002] }} />
      </CardMarkerSources>,
    );
    expect(html.match(/ss-card-marker-seat/g)).toHaveLength(2);
    expect(html).toContain('钢锁：座位1·甲「阿尔戈斯的魔藤」');
    expect(html).toContain('乌鸦复制：座位2·乙「篡夺者乌鸦」');
    expect(html).toContain('>1</b>');
    expect(html).toContain('>2</b>');
  });

  it('老存档只有数量时回退到无来源图标', () => {
    const html = renderToStaticMarkup(<TableCard card={{ ...base, ravenTokens: 2 }} />);
    expect(html.match(/alt="乌鸦复制标记"/g)).toHaveLength(2);
    expect(html).not.toContain('ss-card-marker-seat');
  });
});
