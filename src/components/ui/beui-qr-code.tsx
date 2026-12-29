'use client';

// QR Code — beUI (https://beui.dev) by Saurabh (starc007). MIT License.
// Streamlined to the ripple arrival effect for BIFROST FH-3.
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useReducedMotion } from 'framer-motion';
import { encode } from 'uqr';
import { cn } from '@/lib/utils';

export type Messages = Record<string, string>;
export type LocaleMessages = Record<string, Partial<Messages>>;

type LocaleContextValue = {
  locale?: string;
  messages: LocaleMessages;
};

const NO_MESSAGES: LocaleMessages = {};
const LocaleContext = createContext<LocaleContextValue>({ messages: NO_MESSAGES });

export function formatNumber(value: number, locale?: string) {
  return locale ? new Intl.NumberFormat(locale).format(value) : String(value);
}

export interface LocaleProviderProps {
  locale: string;
  messages?: LocaleMessages;
  children: ReactNode;
}

export function LocaleProvider({
  locale,
  messages = NO_MESSAGES,
  children,
}: LocaleProviderProps) {
  const value = useMemo(() => ({ locale, messages }), [locale, messages]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): { locale?: string } {
  return { locale: useContext(LocaleContext).locale };
}

export function useMessages<T extends Messages>(
  namespace: string,
  defaults: T,
  labels?: Partial<T>
) {
  const { locale, messages } = useContext(LocaleContext);
  const provided = messages[namespace];
  const labelsKey = labels ? JSON.stringify(labels) : '';
  const stableLabels = useMemo(
    () => (labelsKey ? (JSON.parse(labelsKey) as Partial<T>) : undefined),
    [labelsKey]
  );

  return useCallback(
    (key: keyof T & string, values?: Record<string, string | number>) => {
      const template = stableLabels?.[key] ?? provided?.[key] ?? defaults[key];
      if (!values) return template;
      return template.replace(/\{(\w+)\}/g, (match, name: string) => {
        const value = values[name];
        if (value === undefined) return match;
        return typeof value === 'number' ? formatNumber(value, locale) : value;
      });
    },
    [defaults, stableLabels, locale, provided]
  );
}

export type QrCodeVariant = 'ripple';

export const qrCodeMessages = {
  label: 'QR code for {value}',
};

export type QrCodeMessages = typeof qrCodeMessages;

export interface QrCodeOrigin {
  /** Horizontal position as a fraction of the canvas width, 0 is the left edge. */
  x: number;
  /** Vertical position as a fraction of the canvas height, 0 is the top edge. */
  y: number;
}

export interface AnimatedQrCodeProps {
  /** Text or URL the code encodes. */
  value: string;
  /** Whether the code is drawn. Turning it on builds the code; turning it off plays backwards. */
  shown: boolean;
  /** Ripple arrival variant. */
  variant?: QrCodeVariant;
  /** Side of the square canvas, in px, quiet zone included. Default: 296 */
  size?: number;
  /** Where the ripple ring starts. Default: centre (0.5, 0.5). */
  origin?: QrCodeOrigin;
  /** Dot colour, any CSS colour. Default: "#0F172A" */
  ink?: string;
  /** Background colour, any CSS colour. Default: "#ffffff" */
  paper?: string;
  /** Called when a build or teardown finishes, with the `shown` value it ended on. */
  onSettled?: (shown: boolean) => void;
  /** Translated strings, merged over the English defaults. */
  labels?: Partial<QrCodeMessages>;
  /** Classes merged onto the canvas. */
  className?: string;
}

const QUIET = 2;
const SPREAD = 600;
const PIECE_IN = 500;
const TOTAL = SPREAD + PIECE_IN;
const EXIT_RATE = 1.6;
const TURN_MS = 90;
const REDUCED_MS = 200;

const OMEGA = 7;
const SETTLE_END = 1 - (1 + OMEGA) * Math.exp(-OMEGA);
const settle = (t: number) => (1 - (1 + OMEGA * t) * Math.exp(-OMEGA * t)) / SETTLE_END;

const DEFAULT_ORIGIN: QrCodeOrigin = { x: 0.5, y: 0.5 };

interface Piece {
  eye: boolean;
  x: number;
  y: number;
  side: number;
  d: number;
}

interface Layout {
  cell: number;
  dot: number;
  radius: number;
  pieces: Piece[];
  reach: number;
  ox: number;
  oy: number;
  size: number;
}

function isEye(x: number, y: number, n: number) {
  return (x < 7 && y < 7) || (x >= n - 7 && y < 7) || (x < 7 && y >= n - 7);
}

function buildLayout(value: string, size: number, origin: QrCodeOrigin): Layout {
  const { data, size: n } = encode(value || ' ', { ecc: 'M', border: 0 });
  const integerCell = Math.floor(size / (n + QUIET * 2));
  const cell = integerCell >= 2 ? integerCell : Math.max(1, size / (n + QUIET * 2));
  const gap = cell >= 3 ? Math.max(1, Math.round(cell * 0.12)) : Math.max(0.2, cell * 0.12);
  const dot = cell - gap;
  const start = Math.round((size - n * cell) / 2);
  const ox = origin.x * size;
  const oy = origin.y * size;

  const pieces: Piece[] = [];
  const add = (eye: boolean, x: number, y: number, side: number) => {
    pieces.push({
      eye,
      x,
      y,
      side,
      d: Math.hypot(x + side / 2 - ox, y + side / 2 - oy),
    });
  };

  const eyeSide = cell * 7 - gap;
  const far = start + (n - 7) * cell;
  add(true, start, start, eyeSide);
  add(true, far, start, eyeSide);
  add(true, start, far, eyeSide);

  data.forEach((row, y) => {
    row.forEach((dark, x) => {
      if (dark && !isEye(x, y, n)) {
        add(false, start + x * cell, start + y * cell, dot);
      }
    });
  });

  const reach = Math.max(1, ...pieces.map((p) => p.d));
  for (const p of pieces) p.d /= reach;

  return { cell, dot, radius: dot * 0.32, pieces, reach, ox, oy, size };
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  side: number,
  cell: number,
  radius: number
) {
  const r = cell * 2;
  ctx.beginPath();
  ctx.roundRect(x, y, side, side, r);
  ctx.roundRect(x + cell, y + cell, side - cell * 2, side - cell * 2, Math.max(0, r - cell));
  ctx.fill('evenodd');
  ctx.beginPath();
  ctx.roundRect(
    x + cell * 2,
    y + cell * 2,
    side - cell * 4,
    side - cell * 4,
    Math.max(radius, r - cell * 2)
  );
  ctx.fill();
}

function pieceStart(p: Piece) {
  return p.d * SPREAD;
}

function draw(
  ctx: CanvasRenderingContext2D,
  layout: Layout,
  clock: number,
  reduce: boolean,
  ink: string,
  paper: string
) {
  const { cell, dot, radius, pieces, reach, ox, oy, size } = layout;
  ctx.globalAlpha = 1;
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = ink;

  if (reduce) {
    ctx.globalAlpha = clock / TOTAL;
    ctx.beginPath();
    for (const p of pieces) if (!p.eye) ctx.roundRect(p.x, p.y, dot, dot, radius);
    ctx.fill();
    for (const p of pieces) if (p.eye) drawEye(ctx, p.x, p.y, p.side, cell, radius);
    ctx.globalAlpha = 1;
    return;
  }

  ctx.beginPath();
  for (const p of pieces) {
    if (!p.eye && clock - pieceStart(p) >= PIECE_IN) {
      ctx.roundRect(p.x, p.y, dot, dot, radius);
    }
  }
  ctx.fill();

  for (const p of pieces) {
    if (p.eye && clock - pieceStart(p) >= PIECE_IN) {
      drawEye(ctx, p.x, p.y, p.side, cell, radius);
    }
  }

  const q = clock / SPREAD;
  if (q > 0 && q < 1) {
    ctx.save();
    const fade = Math.sin(Math.PI * q);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.22 * fade;
    ctx.beginPath();
    ctx.arc(ox, oy, q * reach, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const p of pieces) {
    const t = (clock - pieceStart(p)) / PIECE_IN;
    if (t <= 0 || t >= 1) continue;
    const k = settle(t);
    const half = p.side / 2;
    const cx = p.x + half;
    const cy = p.y + half;

    ctx.save();
    ctx.globalAlpha = Math.min(1, t * 4);
    ctx.translate(cx, cy);
    if (p.eye) {
      ctx.scale(k, k);
      drawEye(ctx, -half, -half, p.side, cell, radius);
    } else {
      const s = dot * k;
      ctx.beginPath();
      ctx.roundRect(-s / 2, -s / 2, s, s, s / 2 + (radius - s / 2) * k);
      ctx.fill();
    }
    ctx.restore();
  }

  ctx.globalAlpha = 1;
}

export function AnimatedQrCode({
  value,
  shown,
  size = 296,
  origin,
  ink = '#0F172A',
  paper = '#ffffff',
  onSettled,
  labels,
  className,
}: AnimatedQrCodeProps) {
  const t = useMessages('AnimatedQrCode', qrCodeMessages, labels);
  const reduce = useReducedMotion() ?? false;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const clockRef = useRef(shown ? TOTAL : 0);
  const rateRef = useRef(0);
  const ox = origin?.x ?? DEFAULT_ORIGIN.x;
  const oy = origin?.y ?? DEFAULT_ORIGIN.y;
  const layout = useMemo(() => buildLayout(value, size, { x: ox, y: oy }), [value, size, ox, oy]);

  const live = useRef({ layout, reduce, ink, paper, onSettled });
  useLayoutEffect(() => {
    live.current = { layout, reduce, ink, paper, onSettled };
  });

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    ctxRef.current = ctx;
  }, [size]);

  useLayoutEffect(() => {
    const ctx = ctxRef.current;
    if (ctx) draw(ctx, layout, clockRef.current, reduce, ink, paper);
  }, [layout, reduce, ink, paper]);

  useEffect(() => {
    const target = shown ? TOTAL : 0;
    if (clockRef.current === target) return;
    if (clockRef.current === 0 || clockRef.current === TOTAL) rateRef.current = shown ? 1 : -EXIT_RATE;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(250, now - last);
      last = now;
      const cur = live.current;
      const goal = shown ? 1 : -EXIT_RATE;
      rateRef.current += (goal - rateRef.current) * (1 - Math.exp(-dt / TURN_MS));
      const scale = cur.reduce ? TOTAL / REDUCED_MS : 1;
      const next = Math.min(TOTAL, Math.max(0, clockRef.current + dt * rateRef.current * scale));
      clockRef.current = next;
      const ctx = ctxRef.current;
      if (ctx) draw(ctx, cur.layout, next, cur.reduce, cur.ink, cur.paper);
      if (next === target) {
        cur.onSettled?.(shown);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [shown]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={shown ? t('label', { value }) : undefined}
      aria-hidden={shown ? undefined : true}
      width={size}
      height={size}
      className={cn('aspect-square h-auto max-w-full rounded-xl ring-1 ring-border', className)}
      style={{ width: size, backgroundColor: paper }}
    />
  );
}

export interface RippleQrCodeProps extends Omit<AnimatedQrCodeProps, 'shown' | 'variant'> {
  /** Whether to replay the ripple when `value` updates. Default: true */
  replayOnValueChange?: boolean;
}

/**
 * Production wrapper around AnimatedQrCode that triggers the ripple arrival
 * when visible on screen and smoothly replays whenever the encoded value changes.
 */
export function RippleQrCode({
  value,
  size = 140,
  replayOnValueChange = true,
  className,
  ...rest
}: RippleQrCodeProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(
    () => typeof IntersectionObserver === 'undefined'
  );
  const [displayedValue, setDisplayedValue] = useState(value);
  const [shown, setShown] = useState(false);
  const [animKey, setAnimKey] = useState(0);

  if (replayOnValueChange && value !== displayedValue) {
    setDisplayedValue(value);
    setShown(false);
    setAnimKey((k) => k + 1);
  }

  useEffect(() => {
    const el = hostRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    const raf = requestAnimationFrame(() => {
      setShown(true);
    });
    return () => cancelAnimationFrame(raf);
  }, [inView, animKey]);

  return (
    <div ref={hostRef} className="inline-flex items-center justify-center">
      <AnimatedQrCode
        key={animKey}
        value={displayedValue}
        shown={shown}
        variant="ripple"
        size={size}
        className={className}
        {...rest}
      />
    </div>
  );
}

export default AnimatedQrCode;
