import { useState } from 'react';
import { ArrowLeft, Award, Coins, GalleryVerticalEnd, Gauge, Minus, Plus, SlidersHorizontal, X } from 'lucide-react';
import { useDialog } from '@bgx/game-kit/use-dialog';
import { SEASONS_CARDS } from '@bgx/seasons/protocol/seasons-cards-all';
import { ELEMENTS, type Element, type SeasonsAction, type SeasonsPlayerView } from '@bgx/seasons/protocol/seasons';
import { ElementAllocation } from './ElementAllocation';
import { cardArt } from './art';

const CARDS = [...SEASONS_CARDS].sort((a, b) => a.id - b.id);
const EMPTY_ENERGY: Record<Element, number> = { water: 0, air: 0, fire: 0, earth: 0 };

function validNumber(value: string, max = Number.MAX_SAFE_INTEGER): boolean {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value)) && Number(value) <= max;
}

function NumericField({ label, value, onChange, max, stepper = false }: {
  label: string; value: string; onChange: (value: string) => void; max?: number; stepper?: boolean;
}) {
  const numeric = validNumber(value, max) ? Number(value) : 0;
  return <div className="ss-console-number">
    {stepper && <button type="button" aria-label={`减少${label}`} title={`减少${label}`}
      disabled={numeric <= 0} onClick={() => onChange(String(numeric - 1))}><Minus size={14} /></button>}
    <input type="number" aria-label={label} min={0} max={max} step={1} value={value}
      onChange={(event) => onChange(event.target.value)} />
    {stepper && <button type="button" aria-label={`增加${label}`} title={`增加${label}`}
      disabled={numeric >= (max ?? Number.MAX_SAFE_INTEGER)}
      onClick={() => onChange(String(numeric + 1))}><Plus size={14} /></button>}
  </div>;
}

export function ConsoleDialog({ player, onAction, onClose }: {
  player: SeasonsPlayerView; onAction: (action: SeasonsAction) => void; onClose: () => void;
}) {
  const [mode, setMode] = useState<'panel' | 'hand' | null>(null);
  const [crystals, setCrystals] = useState(String(player.crystals));
  const [gauge, setGauge] = useState(String(player.gauge));
  const [badges, setBadges] = useState(String(player.badgesUsed));
  const [elements, setElements] = useState(EMPTY_ENERGY);
  const [selected, setSelected] = useState<number[]>([]);
  const ref = useDialog(onClose);
  const total = ELEMENTS.reduce((sum, element) => sum + elements[element], 0);
  const submit = (action: SeasonsAction) => {
    onAction(action);
    onClose();
  };
  const title = mode === 'panel' ? '修改玩家面板' : mode === 'hand' ? '修改手牌' : '控制台';

  return <div className="ss-modal-backdrop ss-console-backdrop" onClick={onClose}>
    <section ref={ref} role="dialog" aria-modal="true" aria-labelledby="ss-console-title"
      className={`ss-console-dialog${mode === 'hand' ? ' ss-console-hand' : ''}`}
      onClick={(event) => event.stopPropagation()}>
      <header className="ss-console-header">
        {mode && <button type="button" aria-label="返回控制台" title="返回控制台" onClick={() => setMode(null)}>
          <ArrowLeft size={19} />
        </button>}
        <h2 id="ss-console-title">{title}</h2>
        {mode === 'hand' && <button type="button" className="ss-console-add" disabled={!selected.length}
          onClick={() => submit({ type: 'console-hand', cardIds: selected })}>
          <Plus size={16} />加入手牌{selected.length > 0 ? `（${selected.length}）` : ''}
        </button>}
        <button type="button" aria-label="关闭控制台" title="关闭控制台" onClick={onClose}><X size={20} /></button>
      </header>
      {mode === null && <div className="ss-console-menu">
        <button type="button" onClick={() => setMode('panel')}><SlidersHorizontal size={21} />修改玩家面板</button>
        <button type="button" onClick={() => setMode('hand')}><GalleryVerticalEnd size={21} />修改手牌</button>
      </div>}
      {mode === 'panel' && <div className="ss-console-panel">
        <div className="ss-console-row">
          <label>水晶数</label>
          <NumericField label="水晶数" value={crystals} onChange={setCrystals} />
          <button type="button" disabled={!validNumber(crystals)}
            onClick={() => submit({ type: 'console-crystals', value: Number(crystals) })}>
            <Coins size={16} />修改水晶数
          </button>
        </div>
        <div className="ss-console-row ss-console-energy-row">
          <div className="ss-console-resource-label"><span>元素</span>
            <output aria-label="本次获得元素总数">{total} / {player.maxEnergy}</output></div>
          <div className="ss-console-elements"><ElementAllocation value={elements} onChange={setElements} amount={player.maxEnergy} /></div>
          <button type="button" disabled={total === 0 || total > player.maxEnergy}
            onClick={() => submit({ type: 'console-energy', elements })}><Plus size={16} />获得元素</button>
        </div>
        <div className="ss-console-row">
          <label>召唤等级</label>
          <NumericField label="召唤等级" value={gauge} onChange={setGauge} max={15} stepper />
          <button type="button" disabled={!validNumber(gauge, 15)}
            onClick={() => submit({ type: 'console-gauge', value: Number(gauge) })}><Gauge size={16} />修改召唤等级</button>
        </div>
        <div className="ss-console-row">
          <label>特权徽章</label>
          <NumericField label="特权徽章使用次数" value={badges} onChange={setBadges} max={3} stepper />
          <button type="button" disabled={!validNumber(badges, 3)}
            onClick={() => submit({ type: 'console-badges', value: Number(badges) })}><Award size={16} />修改特权徽章</button>
        </div>
      </div>}
      {mode === 'hand' && <div className="ss-console-catalog">
        <aside className="ss-console-selected" aria-label="已选择的卡牌">
          <h3>已选择 <span>{selected.length}</span></h3>
          {selected.length === 0 ? <p>未选择卡牌</p> : <ul>
            {selected.map((id) => <li key={id}>
              <span>{CARDS.find((card) => card.id === id)!.nameZh}</span>
              <button type="button" title="移除" aria-label={`移除${CARDS.find((card) => card.id === id)!.nameZh}`}
                onClick={() => setSelected((current) => current.filter((item) => item !== id))}><X size={14} /></button>
            </li>)}
          </ul>}
        </aside>
        <div className="ss-console-gallery" aria-label="全部正式卡牌">
          {CARDS.map((card) => <button type="button" key={card.id} className="ss-console-card"
            aria-label={`选择${card.nameZh}`} aria-pressed={selected.includes(card.id)}
            title={card.nameZh} onClick={() => setSelected((current) =>
              current.includes(card.id) ? current.filter((id) => id !== card.id) : [...current, card.id])}>
            <img src={cardArt(card.id)} alt={card.nameZh} loading="lazy" decoding="async" draggable={false} />
            <span>{card.id} · {card.nameZh}</span>
          </button>)}
        </div>
      </div>}
    </section>
  </div>;
}
