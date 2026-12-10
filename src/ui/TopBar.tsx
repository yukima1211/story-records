import { useEffect, useMemo, useRef, useState } from 'react';
import { balloonRing } from '../data/combinations';
import { RECORD_MAP } from '../data/records';
import { bottomOf, topOf } from '../data/stack';
import { getEngine } from '../engine/instance';
import { actions } from '../state/actions';
import { useApp } from '../state/store';
import { useFrame } from './controls';

/**
 * The balloon ring: one dot per frame of the loop.
 * Filled in the colour of whoever holds the balloon; red ring = both hold it; hollow = nowhere.
 */
function FrameDots() {
  const dots = useRef<HTMLDivElement>(null);
  const stack = useApp((s) => s.stack);
  const offsets = useApp((s) => s.offsets);
  const ring = useMemo(() => balloonRing(stack, offsets), [stack, offsets]);
  const bt = bottomOf(stack);
  const tp = topOf(stack);
  const a = bt ? RECORD_MAP[bt].accent : undefined;
  const b = tp ? RECORD_MAP[tp].accent : undefined;
  useFrame(() => {
    const e = getEngine();
    const d = dots.current;
    if (!e || !d) return;
    const k = e.getFrame();
    for (let i = 0; i < d.children.length; i++) d.children[i].classList.toggle('cur', i === k);
  });
  const closed = stack.length === 2 && ring.every((v) => v === 1 || v === 2);
  return (
    <div className={`frame-dots ${closed ? 'closed' : ''}`} ref={dots}>
      {ring.map((v, i) => (
        <span
          key={i}
          className={['', 'a', 'b', 'ab'][v]}
          style={v === 1 ? { background: a } : v === 2 ? { background: b } : undefined}
        />
      ))}
    </div>
  );
}

export function TopBar() {
  const muted = useApp((s) => s.muted);
  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark">
          <span />
        </span>
        <span className="brand-name">STORY RECORDS</span>
      </div>
      <FrameDots />
      <div className="top-right">
        <button className={`icon ${muted ? '' : 'on'}`} onClick={actions.toggleMute} aria-label="audio">
          {muted ? '♪̸' : '♪'}
        </button>
        <button className="icon" onClick={() => actions.toggleHelp()} aria-label="guide">
          ?
        </button>
      </div>
    </header>
  );
}
