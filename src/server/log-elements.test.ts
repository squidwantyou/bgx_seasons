import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { splitLogMessage } from '../web/log-elements';

// 放在 server 测试目录是为了复用现有 vitest include（src/server/**/*.test.ts）；
// 被测函数是纯文本函数，不依赖 DOM。
describe('splitLogMessage', () => {
  it('keeps quoted card names intact', () => {
    expect(splitLogMessage('「水元素」')).toEqual(['「水元素」']);
    expect(splitLogMessage('「2 个水」')).toEqual(['「2 个水」']);
  });

  it('splits element tokens after counts and delimiters', () => {
    expect(splitLogMessage('获得 2 个水')).toEqual(['获得 2 个', '水']);
    expect(splitLogMessage('3火')).toEqual(['3', '火']);
    expect(splitLogMessage('12 个水')).toEqual(['12 个', '水']);
    expect(splitLogMessage('水、火')).toEqual(['水', '、', '火']);
    expect(splitLogMessage('、水元素、火')).toEqual(['、', '水元素', '、', '火']);
  });

  it('keeps full element names together', () => {
    expect(splitLogMessage('2 个水元素')).toEqual(['2 个', '水元素']);
    expect(splitLogMessage('土能量+火')).toEqual(['土能量', '+', '火']);
    expect(splitLogMessage('水元素、火元素')).toEqual(['水元素', '、', '火元素']);
  });

  it('does not split crystals', () => {
    expect(splitLogMessage('水晶')).toEqual(['水晶']);
    expect(splitLogMessage('2 个水晶')).toEqual(['2 个水晶']);
    expect(splitLogMessage('水晶、2 个水晶')).toEqual(['水晶、2 个水晶']);
  });

  it('keeps separator runs as plain text', () => {
    expect(splitLogMessage('水×2+火')).toEqual(['水', '×2+', '火']);
    expect(splitLogMessage('{{water}}元素')).toEqual(['{{water}}', '元素']);
  });

  it('source contains no regex lookbehind (Safari < 16.4)', () => {
    const source = readFileSync(new URL('../web/log-elements.ts', import.meta.url), 'utf8');
    expect(source).not.toContain('(?<=');
    expect(source).not.toContain('(?<!');
  });
});
