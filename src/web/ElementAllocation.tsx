import { Minus, Plus } from 'lucide-react';
import { ELEMENTS, type Element } from '@bgx/seasons/protocol/seasons';
import { elementArt } from './art';

export function ElementAllocation({ value, onChange, amount, caps = {}, allowed = ELEMENTS }: {
  value: Partial<Record<Element, number>>;
  onChange: (value: Record<Element, number>) => void;
  amount: number;
  caps?: Partial<Record<Element, number>>;
  allowed?: readonly Element[];
}) {
  const names = { water: '水', air: '风', fire: '火', earth: '土' };
  const total = ELEMENTS.reduce((sum, element) => sum + (value[element] ?? 0), 0);
  const update = (element: Element, count: number) =>
    onChange({ water: 0, air: 0, fire: 0, earth: 0, ...value, [element]: count });
  // #108：+/- 中间的数字允许直接输入；上限同时受单元素 caps 与本轮总数 amount 约束。
  const maxFor = (element: Element) =>
    Math.max(0, Math.min(caps[element] ?? amount, amount - (total - (value[element] ?? 0))));
  const setTyped = (element: Element, raw: string) => {
    const parsed = raw.trim() === '' ? 0 : Number(raw);
    const count = Number.isFinite(parsed) ? Math.min(Math.floor(parsed), maxFor(element)) : 0;
    update(element, Math.max(0, count));
  };
  return <div className="ss-element-allocation">
    {allowed.filter((element) => (caps[element] ?? amount) > 0).map((element) =>
      <div className="ss-element-stepper" key={element}>
        <img src={elementArt(element)} alt={`${names[element]}元素`} />
        <button type="button" aria-label={`减少${names[element]}元素`} title={`减少${names[element]}元素`}
          disabled={!value[element]} onClick={() => update(element, (value[element] ?? 0) - 1)}><Minus size={12} /></button>
        <input className="ss-element-count" type="number" inputMode="numeric" min={0} max={maxFor(element)}
          aria-label={`${names[element]}元素数量`} title={`输入${names[element]}元素数量`}
          value={value[element] ?? 0} onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => setTyped(element, event.target.value)} />
        <button type="button" aria-label={`增加${names[element]}元素`} title={`增加${names[element]}元素`}
          disabled={total >= amount || (value[element] ?? 0) >= (caps[element] ?? amount)}
          onClick={() => update(element, (value[element] ?? 0) + 1)}><Plus size={12} /></button>
      </div>)}
  </div>;
}
