import { RECORD_MAP } from '../data/records';
import type { RecordId } from '../data/types';
import { actions } from '../state/actions';
import { useApp } from '../state/store';
import { Led } from './controls';

function Item({ id }: { id: RecordId }) {
  const cfg = RECORD_MAP[id];
  const layer = useApp((s) => s.stack.indexOf(id));
  const selected = useApp((s) => s.selected === id);
  useApp((s) => s.stack);
  const blocker = layer < 0 ? actions.loadBlocker(id) : null;
  const loaded = layer >= 0;
  const fixed = loaded && cfg.tier === 'core'; // the bottom is swapped, never removed

  return (
    <div
      className={`lib-item ${selected ? 'selected' : ''} ${loaded ? 'loaded' : ''} ${blocker ? 'blocked' : ''}`}
      style={{ ['--acc' as string]: cfg.accent }}
      onClick={() => (loaded || blocker ? actions.select(id) : actions.load(id))}
      title={blocker ?? ''}
    >
      <span className="lib-num">{cfg.numeral}</span>
      <span className="lib-name">{cfg.nameJa}</span>
      <button
        className="lib-load"
        disabled={!!blocker}
        onClick={(e) => {
          e.stopPropagation();
          if (fixed) actions.select(id);
          else actions.toggleLoad(id);
        }}
        aria-label={fixed ? '載っている' : loaded ? '外す' : '載せる'}
      >
        <Led on={loaded} />
      </button>
    </div>
  );
}

export function Rack() {
  return (
    <aside className="panel rack">
      <div className="lib-group">
        <span className="mini-label">BOTTOM</span>
        <Item id="I" />
        <Item id="II" />
        <Item id="III" />
      </div>
      <div className="lib-group">
        <span className="mini-label">TOP</span>
        <Item id="IV" />
        <Item id="V" />
        <Item id="VI" />
      </div>
    </aside>
  );
}
