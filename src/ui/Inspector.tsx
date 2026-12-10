import { useRef, useState } from 'react';
import { FRAMES, ringGap } from '../data/player';
import { RECORD_MAP } from '../data/records';
import { bottomOf, topOf } from '../data/stack';
import type { RecordId } from '../data/types';
import { getEngine } from '../engine/instance';
import { actions } from '../state/actions';
import { useApp } from '../state/store';
import { Knob, Led, Param, useFrame } from './controls';

function Scrubber() {
  const input = useRef<HTMLInputElement>(null);
  const dragging = useRef(false);
  useFrame(() => {
    const e = getEngine();
    if (e && !dragging.current && input.current) input.current.value = String(e.getProgress() * FRAMES);
  });
  return (
    <input
      ref={input}
      type="range"
      className="fader scrub-fader"
      min={0}
      max={FRAMES - 0.001}
      step={0.01}
      defaultValue={0}
      onPointerDown={() => (dragging.current = true)}
      onPointerUp={() => (dragging.current = false)}
      onChange={(e) => actions.scrub(Math.floor(parseFloat(e.target.value)))}
      aria-label="frame"
    />
  );
}

function Player() {
  const playing = useApp((s) => s.playing);
  const speed = useApp((s) => s.speed);
  const direction = useApp((s) => s.direction);
  const strobe = useApp((s) => s.strobe);
  return (
    <div className="block">
      <div className="player">
        <Knob value={speed} min={0} max={3} step={0.01} defaultValue={1} onChange={actions.setSpeed} size={92} format={(v) => `×${v.toFixed(2)}`} />
        <div className="player-btns">
          <button className={`round ${playing ? 'on' : ''}`} onClick={actions.togglePlay} aria-label="play">
            {playing ? '❚❚' : '▶'}
          </button>
          <button className={`round ${direction === -1 ? 'on' : ''}`} onClick={actions.toggleDirection} aria-label="direction">
            {direction === 1 ? '↻' : '↺'}
          </button>
          <button className={`round ${strobe ? 'on' : ''}`} onClick={actions.toggleStrobe} aria-label="strobe" title="STROBE">
            ✳
          </button>
        </div>
      </div>
      <Scrubber />
    </div>
  );
}

function Spindle() {
  const stack = useApp((s) => s.stack);
  const offsets = useApp((s) => s.offsets);
  return (
    <div className="block spindle">
      {[1, 0].map((L) => {
        const id = L === 0 ? bottomOf(stack) : topOf(stack);
        const cfg = id ? RECORD_MAP[id] : null;
        return (
          <div key={L} className={`slot ${cfg ? 'filled' : ''}`} style={cfg ? { ['--acc' as string]: cfg.accent } : undefined}>
            {cfg && id ? (
              <>
                <button className="slot-rec" onClick={() => actions.select(id)}>
                  <span className="slot-num">{cfg.numeral}</span>
                  <span className="slot-name">{cfg.nameJa}</span>
                </button>
                {L === 1 && (
                  <div className="offset">
                    <button onClick={() => actions.nudgeOffset(id, -1)} aria-label="−1">−</button>
                    <span className="offset-val">{offsets[id] > 0 ? '+' : ''}{offsets[id]}</span>
                    <button onClick={() => actions.nudgeOffset(id, 1)} aria-label="+1">+</button>
                  </div>
                )}
              </>
            ) : (
              <span className="slot-empty">{L === 0 ? 'BOTTOM' : 'TOP'}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

function Geometry({ id }: { id: RecordId }) {
  const g = useApp((s) => s.geometry[id]);
  const set = (p: Partial<typeof g>) => actions.setGeometry(id, p);
  const gap = ringGap(g);
  return (
    <div className="geo">
      <Param label="高さ" value={g.plateHeight} min={0.5} max={1.6} step={0.01} onChange={(v) => set({ plateHeight: v })} />
      <Param label="幅" value={g.plateWidth} min={0.15} max={0.4} step={0.005} digits={3} onChange={(v) => set({ plateWidth: v })} />
      <Param label="厚み" value={g.plateThickness} min={0.01} max={0.08} step={0.005} digits={3} onChange={(v) => set({ plateThickness: v })} />
      <Param label="半径" value={g.radius} min={2.2} max={3.1} step={0.01} onChange={(v) => set({ radius: v })} />
      <Param label="高さ位置" value={g.elevation} min={-0.2} max={0.6} step={0.01} onChange={(v) => set({ elevation: v })} />
      <div className="param">
        <span className="param-label">間隔</span>
        <span />
        <span className="param-value">
          <Led on tone={gap < 0 ? 'red' : 'green'} /> {gap.toFixed(3)}
        </span>
      </div>
    </div>
  );
}

export function Inspector() {
  const sel = useApp((s) => s.selected);
  const [geoOpen, setGeoOpen] = useState(false);
  const cfg = sel ? RECORD_MAP[sel] : null;

  return (
    <aside className="panel inspector" style={cfg ? { ['--acc' as string]: cfg.accent } : undefined}>
      <Player />
      <Spindle />
      {cfg && sel && (
        <div className="block record">
          <div className="rec-head">
            <span className="rec-num">{cfg.numeral}</span>
          </div>
          <button className="link geo-toggle" onClick={() => setGeoOpen((v) => !v)}>
            {geoOpen ? '— GEOMETRY' : '+ GEOMETRY'}
          </button>
          {geoOpen && <Geometry id={sel} />}
        </div>
      )}
    </aside>
  );
}
