import { useEffect } from 'react';
import type { RecordId } from './data/types';
import { actions } from './state/actions';
import { store } from './state/store';
import { Intro } from './ui/Overlays';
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
      if (!s.ready) return;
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
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

export function App() {
  useKeyboard();
  return (
    <div className="app">
      <TopBar />
      <main className="stage">
        <Viewport />
      </main>
      <Intro />
    </div>
  );
}
