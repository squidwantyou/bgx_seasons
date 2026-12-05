/**
 * 日志文本切分：把元素切成单独 token，供 LogPanel 渲染成图标。
 *
 * 不能使用正则 lookbehind：Safari 16.4 之前会在解析阶段抛 SyntaxError，
 * 整个入口模块不执行（iOS 14.5 白屏，见四季台账 A4）。
 * 这里改为从左侧消费数字/分隔符前缀，再按 token 起始位置切分；
 * 前缀仍作为普通文本返回，视觉效果与原 split 一致。
 */
const LOG_TOKEN = /「[^」]*」|\{\{(?:water|air|fire|earth)\}\}|[水风火土](?:元素|能量)|[水风火土](?=[×+、→]|$)|(?:\d(?: 个)?)[水风火土](?!晶|元素|能量)|(?:[、+→]\s*)[水风火土](?!晶|元素|能量)/gu;

const PREFIXED_TOKEN = /^[\d、+→]/;

export function splitLogMessage(message: string): string[] {
  const parts: string[] = [];
  let cursor = 0;
  LOG_TOKEN.lastIndex = 0;
  for (let match = LOG_TOKEN.exec(message); match; match = LOG_TOKEN.exec(message)) {
    const raw = match[0];
    // 数字/分隔符前缀只用于满足「元素前面有数字或分隔符」的条件，本身不是图标。
    const tokenStart = PREFIXED_TOKEN.test(raw) ? match.index + raw.length - 1 : match.index;
    if (tokenStart > cursor) parts.push(message.slice(cursor, tokenStart));
    parts.push(message.slice(tokenStart, match.index + raw.length));
    cursor = match.index + raw.length;
  }
  if (cursor < message.length) parts.push(message.slice(cursor));
  return parts;
}
