import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type InputHTMLAttributes,
  type PointerEvent,
} from 'react';
import type { InkColor, InkStroke } from '../../../shared/cribbiler.ts';
export const INKS: InkColor[] = ['black', 'blue', 'green', 'red', 'purple', 'orange'];
export function Field({
  label,
  value,
  onValue,
  ...props
}: { label: string; value: string; onValue: (v: string) => void } & Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange'
>) {
  return (
    <label className="cb-field">
      <span>{label}</span>
      <input
        {...props}
        aria-label={label}
        value={value}
        inputMode={props.type === 'file' ? undefined : 'none'}
        autoComplete={props.autoComplete ?? 'off'}
        onInput={(e) => onValue(e.currentTarget.value)}
      />
    </label>
  );
}
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    return () => before?.focus();
  }, []);
  return (
    <div
      className="cb-shade"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        className="cb-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            onClose();
          }
          if (e.key === 'Tab') {
            const fields = Array.from(
              e.currentTarget.querySelectorAll<HTMLElement>(
                'button:not([disabled]), input, select, textarea, a[href]',
              ),
            );
            const first = fields[0],
              last = fields.at(-1);
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last?.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first?.focus();
            }
          }
        }}
      >
        <div className="cb-dialog-title">
          <h2>{title}</h2>
          <button aria-label="Close dialog" onClick={onClose}>
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
/** A real input remains the source of selection/value; physical keyboards keep working too. */
export function TouchKeyboard({
  target,
  onDone,
}: {
  target: HTMLInputElement | HTMLTextAreaElement | null;
  onDone: () => void;
}) {
  const [shift, setShift] = useState(false),
    [symbols, setSymbols] = useState(false),
    [revision, setRevision] = useState(0);
  useEffect(() => {
    if (!target) return;
    setSymbols(target instanceof HTMLInputElement && target.pattern.includes('[0-9]'));
    setShift(false);
    const update = () => setRevision((n) => n + 1);
    target.addEventListener('input', update);
    return () => target.removeEventListener('input', update);
  }, [target]);
  if (!target || !target.isConnected) return null;
  const insert = (key: string) => {
    const value = target.value,
      start = target.selectionStart ?? value.length,
      end = target.selectionEnd ?? start;
    const from = key === 'Backspace' && start === end ? Math.max(0, start - 1) : start;
    const text = key === 'Backspace' ? '' : key === 'Clear' ? '' : key;
    const next = key === 'Clear' ? '' : value.slice(0, from) + text + value.slice(end);
    if (target.maxLength > 0 && next.length > target.maxLength) return;
    const prototype =
      target instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(target, next);
    target.dispatchEvent(new Event('input', { bubbles: true }));
    target.focus({ preventScroll: true });
    const caret = key === 'Clear' ? 0 : from + text.length;
    target.setSelectionRange(caret, caret);
    setRevision(revision + 1);
  };
  const rows = symbols ? ['1234567890', '@#$%&*()!?', '-_/.:,+='] : ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  return (
    <div
      className="cb-keyboard"
      role="group"
      aria-label={'On-screen keyboard for ' + (target.getAttribute('aria-label') ?? 'text')}
      onPointerDown={(e) => e.preventDefault()}
    >
      <div className="cb-keyboard-title">
        <span>{target.getAttribute('aria-label') ?? 'Type here'}</span>
        <button onClick={onDone}>Done ✓</button>
      </div>
      {rows.map((row, i) => (
        <div className="cb-key-row" key={i}>
          {[...row].map((key) => (
            <button key={key} onClick={() => insert(shift ? key.toUpperCase() : key)}>
              {shift ? key.toUpperCase() : key}
            </button>
          ))}
        </div>
      ))}
      <div className="cb-key-row">
        <button aria-pressed={shift} onClick={() => setShift(!shift)}>
          Shift
        </button>
        <button onClick={() => setSymbols(!symbols)}>{symbols ? 'ABC' : '123'}</button>
        <button className="cb-space" onClick={() => insert(' ')}>
          Space
        </button>
        <button onClick={() => insert('Backspace')}>⌫</button>
        <button onClick={() => insert('Clear')}>Clear</button>
      </div>
    </div>
  );
}
export function Drawing({ strokes, onChange }: { strokes: InkStroke[]; onChange: (s: InkStroke[]) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    live = useRef<{ id: number; stroke: InkStroke } | null>(null);
  const [color, setColor] = useState<InkColor>('black');
  const paint = () => {
    const el = canvas.current,
      ctx = el?.getContext('2d');
    if (!el || !ctx) return;
    ctx.fillStyle = getComputedStyle(el).getPropertyValue('--cb-note-paper');
    ctx.fillRect(0, 0, 1000, 400);
    for (const stroke of [...strokes, ...(live.current ? [live.current.stroke] : [])]) {
      ctx.beginPath();
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = getComputedStyle(el).getPropertyValue('--cb-pen-' + stroke.color);
      stroke.points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y * 0.4) : ctx.moveTo(x, y * 0.4)));
      if (stroke.points.length === 1) {
        const [x, y] = stroke.points[0];
        ctx.lineTo(x + 0.1, y * 0.4);
      }
      ctx.stroke();
    }
  };
  useEffect(paint, [strokes]);
  const point = (e: PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1000, ((e.clientX - r.left) / r.width) * 1000)),
      Math.max(0, Math.min(1000, ((e.clientY - r.top) / r.height) * 1000)),
    ];
  };
  const finish = (e: PointerEvent<HTMLCanvasElement>) => {
    if (live.current?.id !== e.pointerId) return;
    const stroke = live.current.stroke;
    live.current = null;
    onChange([...strokes, stroke]);
  };
  return (
    <>
      <canvas
        className="cb-drawing"
        ref={canvas}
        width={1000}
        height={400}
        aria-label="Draw a message with your finger"
        onPointerDown={(e) => {
          if (live.current || strokes.length >= 200) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          live.current = { id: e.pointerId, stroke: { color, points: [point(e)] } };
          paint();
        }}
        onPointerMove={(e) => {
          if (live.current?.id !== e.pointerId || live.current.stroke.points.length >= 1500) return;
          live.current.stroke.points.push(point(e));
          paint();
        }}
        onPointerUp={finish}
        onPointerCancel={(e) => {
          if (live.current?.id === e.pointerId) {
            live.current = null;
            paint();
          }
        }}
      />
      <div className="cb-ink-toolbar" role="group" aria-label="Drawing colors">
        {INKS.map((ink) => (
          <button
            key={ink}
            aria-label={ink + ' ink'}
            aria-pressed={color === ink}
            onClick={() => setColor(ink)}
          >
            <span style={{ background: `var(--cb-pen-${ink})` }} />
            {ink}
          </button>
        ))}
        <button onClick={() => onChange(strokes.slice(0, -1))}>Undo</button>
        <button onClick={() => onChange([])}>Clear</button>
      </div>
    </>
  );
}
export function InkPicture({ strokes }: { strokes: InkStroke[] }) {
  return (
    <svg
      className="cb-ink-picture"
      viewBox="0 0 1000 400"
      role="img"
      aria-label="Handwritten household message"
    >
      <rect width="1000" height="400" fill="var(--cb-note-paper)" />
      {strokes.map((s, i) => (
        <polyline
          key={i}
          points={s.points.map(([x, y]) => `${x},${y * 0.4}`).join(' ')}
          fill="none"
          stroke={`var(--cb-pen-${s.color})`}
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
