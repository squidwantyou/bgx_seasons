import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { SeasonsCardView } from '@bgx/seasons/protocol/seasons';
import { TableCard } from './TableCard';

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
