import { useEffect, useRef, type ReactNode } from 'react';

/** rAF loop for direct DOM updates — keeps React out of the frame loop */
export function useFrame(cb: () => void) {
  const ref = useRef(cb);
  ref.current = cb;
  useEffect(() => {
    let id = 0;
    const tick = () => {
      ref.current();
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, []);
}

export function Led({ on, tone = 'amber' }: { on: boolean; tone?: 'amber' | 'red' | 'green' }) {
  return <span className={`led led-${tone} ${on ? 'on' : ''}`} />;
}

export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="section">
      <header className="section-head">
        <span className="section-title">{title}</span>
        <span className="section-rule" />
        {aside}
      </header>
      {children}
    </section>
  );
}

interface KnobProps {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  size?: number;
  label?: string;
  format?: (v: number) => string;
  defaultValue?: number;
  step?: number;
}

/** Machined rotary knob. Drag vertically, scroll, or double-click to reset. */
export function Knob({ value, min, max, onChange, size = 84, label, format, defaultValue, step = 0.01 }: KnobProps) {
  const drag = useRef<{ y: number; v: number } | null>(null);
  const t = (value - min) / (max - min);
  const SWEEP = 270;
  const angle = -SWEEP / 2 + t * SWEEP;
  const ticks = 27;
  const r = size / 2;

  const clampStep = (v: number) => {
    const c = Math.min(max, Math.max(min, v));
    return Math.round(c / step) * step;
  };

  return (
    <div className="knob-wrap">
      <div
        className="knob"
        style={{ width: size, height: size }}
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          drag.current = { y: e.clientY, v: value };
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const dy = drag.current.y - e.clientY;
          const fine = e.shiftKey ? 0.2 : 1;
          onChange(clampStep(drag.current.v + (dy / 180) * (max - min) * fine));
        }}
        onPointerUp={() => (drag.current = null)}
        onDoubleClick={() => defaultValue !== undefined && onChange(defaultValue)}
        onWheel={(e) => onChange(clampStep(value - Math.sign(e.deltaY) * (max - min) * 0.01))}
        role="slider"
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={label}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {Array.from({ length: ticks }).map((_, i) => {
            const a = ((-SWEEP / 2 + (i / (ticks - 1)) * SWEEP) * Math.PI) / 180;
            const lit = i / (ticks - 1) <= t + 1e-6;
            const major = i % 13 === 0 || i === ticks - 1;
            const r1 = r - 2;
            const r2 = r - (major ? 9 : 6);
            return (
              <line
                key={i}
                x1={r + Math.sin(a) * r1}
                y1={r - Math.cos(a) * r1}
                x2={r + Math.sin(a) * r2}
                y2={r - Math.cos(a) * r2}
                className={lit ? 'kt lit' : 'kt'}
              />
            );
          })}
        </svg>
        <div className="knob-body" style={{ inset: size * 0.16 }}>
          <div className="knob-cap" style={{ transform: `rotate(${angle}deg)` }}>
            <span className="knob-mark" />
          </div>
        </div>
      </div>
      {label && <div className="knob-label">{label}</div>}
      {format && <div className="knob-value">{format(value)}</div>}
    </div>
  );
}

export function Btn({
  children,
  onClick,
  active,
  wide,
  title,
  className = '',
}: {
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
  wide?: boolean;
  title?: string;
  className?: string;
}) {
  return (
    <button
      className={`btn ${active ? 'active' : ''} ${wide ? 'wide' : ''} ${className}`}
      onClick={onClick}
      title={title}
      type="button"
    >
      {children}
    </button>
  );
}

export function Param({
  label,
  value,
  min,
  max,
  step,
  unit = '',
  onChange,
  digits = 2,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  onChange: (v: number) => void;
  digits?: number;
}) {
  return (
    <label className="param">
      <span className="param-label">{label}</span>
      <input
        type="range"
        className="fader"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      <span className="param-value">
        {value.toFixed(digits)}
        <small>{unit}</small>
      </span>
    </label>
  );
}
