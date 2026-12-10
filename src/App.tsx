import { useEffect } from 'react';
import type { RecordId } from './data/types';
import { topOf } from './data/stack';
import { actions } from './state/actions';
import { store, useApp } from './state/store';
import { Inspector } from './ui/Inspector';
import { Help, Intro } from './ui/Overlays';
import { Rack } from './ui/Rack';
import { TopBar } from './ui/TopBar';
import { Viewport } from './ui/Viewport';

const KEYS: RecordId[] = ['I', 'II', 'III', 'IV', 'V', 'VI'];

function useKeyboard() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) {
        if (e.key !== ' ') return;
      }
      const s = store.get();
      if (!s.started) return;
      const sel = s.selected;
      const n = parseInt(e.key, 10);
      if (n >= 1 && n <= 6) {
        const id = KEYS[n - 1];
        actions.toggleLoad(id); // on → back to its pedestal; off → onto its layer (swapping)
        return;
      }
      switch (e.key.toLowerCase()) {
        case ' ':
          e.preventDefault();
          actions.togglePlay();
          break;
        case 'l':
          if (sel) actions.toggleLoad(sel);
          break;
        case '[':
        case ']': {
          // only the top record is shifted; the bottom one is the reference
          const top = topOf(store.get().stack);
          if (top) actions.nudgeOffset(top, e.key === '[' ? -1 : 1);
          break;
        }
        case 'd':
          actions.toggleDirection();
          break;
        case 's':
          // the strobe dial: S turns it on a detent, Shift+S back
          actions.stepStrobeDial(e.shiftKey ? -1 : 1);
          break;
        case 'arrowleft':
          actions.step(-1);
          break;
        case 'arrowright':
          actions.step(1);
          break;
        case 'h':
        case '?':
          actions.toggleHelp();
          break;
        case 'escape':
          actions.toggleHelp(false);
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** side panels slide over the scene and fold away to the edges (closed by default) */
function Drawer({ side, children }: { side: 'left' | 'right'; children: React.ReactNode }) {
  const open = useApp((s) => (side === 'left' ? s.panelLeft : s.panelRight));
  return (
    <>
      <div className={`drawer ${side} ${open ? 'open' : ''}`}>{children}</div>
      <button
        className={`edge-tab ${side} ${open ? 'open' : ''}`}
        onClick={() => actions.togglePanel(side)}
        aria-label={open ? '閉じる' : '開く'}
      >
        <span />
      </button>
    </>
  );
}

export function App() {
  useKeyboard();
  return (
    <div className="app">
      <TopBar />
      <main className="stage">
        <Viewport />
        <Drawer side="left">
          <Rack />
        </Drawer>
        <Drawer side="right">
          <Inspector />
        </Drawer>
      </main>
      <Intro />
      <Help />
    </div>
  );
}
