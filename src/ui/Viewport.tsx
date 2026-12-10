import { useEffect, useRef } from 'react';
import { Engine } from '../engine/Engine';
import { setEngine } from '../engine/instance';

export function Viewport({ children }: { children?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let engine: Engine | null = null;
    let cancelled = false;
    // wait for webfonts so the record labels (canvas textures) use them
    const fontsReady = (document as Document & { fonts?: FontFaceSet }).fonts?.ready ?? Promise.resolve();
    void Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).then(() => {
      if (cancelled || !ref.current) return;
      engine = new Engine(ref.current);
      setEngine(engine);
      (window as unknown as { __engine: Engine }).__engine = engine;
    });
    return () => {
      cancelled = true;
      engine?.dispose();
      setEngine(null);
    };
  }, []);

  return (
    <div className="viewport" ref={ref}>
      <div className="viewport-vignette" />
      {children}
    </div>
  );
}
