/**
 * Signature image: a halftone upper dental arch (14 teeth) drawn as SVG dots.
 * Pure geometry, no raster. The tooth-by-tooth fill-in uses opacity and
 * transform only and is skipped under prefers-reduced-motion.
 */

const W = 440;
const H = 330;
const CX = 220;
const BASE = 288;
const RX = 163;
const RY = 212;
const STEP = 6.4;
const N = 2.8; // superellipse exponent: rounded crown, not an oval
// Tooth width (along the arch) and depth (across it), midline outward:
// central incisor, lateral incisor, canine, 2 premolars, 2 molars.
const WIDTHS = [44, 34, 39, 36, 34, 52, 47];
const DEPTHS = [28, 24, 34, 37, 37, 49, 46];
const GAP = 4;

type Dot = { x: number; y: number; r: number };
type Tooth = { x: number; y: number; ix: number; iy: number; dots: Dot[]; side: -1 | 1; ordinal: number };

const point = (phi: number) => ({ x: CX + RX * Math.sin(phi), y: BASE - RY * Math.cos(phi) });

// Arc-length table along the quarter-ellipse so teeth are spaced by real width.
const table: { phi: number; s: number }[] = [{ phi: 0, s: 0 }];
for (let i = 1; i <= 2000; i++) {
  const phi = (i / 2000) * (Math.PI / 2);
  const a = point(table[i - 1].phi);
  const b = point(phi);
  table.push({ phi, s: table[i - 1].s + Math.hypot(b.x - a.x, b.y - a.y) });
}
const phiAt = (s: number) => (table.find((e) => e.s >= s) ?? table[table.length - 1]).phi;

const r1 = (n: number) => Math.round(n * 10) / 10;

function buildTeeth(): Tooth[] {
  const teeth: Tooth[] = [];
  let s = GAP / 2;
  WIDTHS.forEach((w, ordinal) => {
    const phi = phiAt(s + w / 2);
    const c = point(phi);
    // Tangent angle of the ellipse at phi; the tooth is rotated to follow the curve.
    const angle = Math.atan2(RY * Math.sin(phi), RX * Math.cos(phi));
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const a = w / 2;
    const b = DEPTHS[ordinal] / 2;
    const place = (u: number, v: number) => ({ x: c.x + u * cos - v * sin, y: c.y + u * sin + v * cos });
    const dots: Dot[] = [];
    // Crown outline: dots along a superellipse, evenly spaced by angle.
    const ring = Math.max(14, Math.round((2 * Math.PI * Math.sqrt((a * a + b * b) / 2)) / 5.2));
    for (let k = 0; k < ring; k++) {
      const th = (k / ring) * 2 * Math.PI;
      const ct = Math.cos(th);
      const st = Math.sin(th);
      const p = place(a * Math.sign(ct) * Math.abs(ct) ** (2 / N), b * Math.sign(st) * Math.abs(st) ** (2 / N));
      dots.push({ x: r1(p.x), y: r1(p.y), r: 1.15 });
    }
    // Halftone fill: dots grow toward the centre of the crown.
    for (let u = -a; u <= a; u += STEP) {
      for (let v = -b; v <= b; v += STEP) {
        const m = (Math.abs(u / a) ** N + Math.abs(v / b) ** N) ** (1 / N);
        if (m > 0.78) continue;
        const p = place(u, v);
        dots.push({ x: r1(p.x), y: r1(p.y), r: r1(0.7 + 1.7 * (1 - m)) });
      }
    }
    const inner = place(0, b); // inner (palate-side) edge of the crown
    for (const side of [-1, 1] as const) {
      teeth.push({
        side,
        ordinal,
        x: r1(CX + side * (c.x - CX)),
        y: r1(c.y),
        ix: r1(CX + side * (inner.x - CX)),
        iy: r1(inner.y),
        dots: dots.map((d) => ({ ...d, x: r1(CX + side * (d.x - CX)) })),
      });
    }
    s += w + GAP;
  });
  return teeth.sort((p, q) => p.x - q.x);
}

const TEETH = buildTeeth();

// Synthetic next-visit labels sit in the open palate, each joined to its tooth
// by a leader line. y is the pill centre in viewBox units; the pills never cover teeth.
const PILL_W = 140;
const LABELS = [
  { side: -1, ordinal: 2, key: "l1", overdue: false, y: 150 },
  { side: 1, ordinal: 3, key: "l2", overdue: false, y: 190 },
  { side: -1, ordinal: 5, key: "overdue", overdue: true, y: 230 },
  { side: 1, ordinal: 5, key: "l3", overdue: false, y: 270 },
] as const;
const labelTooth = (l: (typeof LABELS)[number]) => TEETH.find((t) => t.side === l.side && t.ordinal === l.ordinal)!;

const css = `
@media (prefers-reduced-motion: no-preference) {
  .dot-arch-animate .dot-arch-tooth {
    animation: dot-arch-in 320ms var(--ease-out) both;
    animation-delay: calc(var(--i) * 40ms);
  }
}
@keyframes dot-arch-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}`;

export function DotArch({
  animate = false,
  labels,
  alt,
  className = "",
}: {
  animate?: boolean;
  /** Translated label text by key (l1, l2, l3, overdue). Omit for the small static variant. */
  labels?: Record<string, string>;
  alt?: string;
  className?: string;
}) {
  return (
    <div
      className={`relative ${animate ? "dot-arch-animate" : ""} ${className}`}
      style={{ aspectRatio: `${W} / ${H}`, containerType: "inline-size" }}
      role={alt ? "img" : undefined}
      aria-label={alt}
      aria-hidden={alt ? undefined : true}
    >
      {animate && <style>{css}</style>}
      <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" fill="var(--color-ds-cyan)" aria-hidden>
        {TEETH.map((t, i) => (
          <g key={`${t.side}-${t.ordinal}`} className="dot-arch-tooth" style={{ ["--i" as string]: i }}>
            {t.dots.map((d, j) => (
              <circle key={j} cx={d.x} cy={d.y} r={d.r} />
            ))}
          </g>
        ))}
        {labels &&
          LABELS.map((l) => {
            const t = labelTooth(l);
            const ex = CX + l.side * (PILL_W / 2);
            return (
              <g key={l.key} stroke="white" strokeOpacity={0.7} strokeWidth={1} className={l.key === "l1" || l.key === "l3" ? "max-sm:hidden" : undefined}>
                <line x1={ex} y1={l.y} x2={t.ix} y2={t.iy} />
                <circle cx={t.ix} cy={t.iy} r={3} fill="white" stroke="none" />
              </g>
            );
          })}
      </svg>
      {labels &&
        LABELS.map((l) => (
          <span
            key={l.key}
            aria-hidden
            className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-2 py-1 text-center font-semibold leading-none ${
              l.key === "l1" || l.key === "l3" ? "max-sm:hidden " : ""
            }${
              l.overdue
                ? "bg-[var(--color-overdue-surface)] text-[var(--color-overdue)]"
                : "bg-ds-mist text-[var(--color-pc-ink)]"
            }`}
            style={{
              left: `${(CX / W) * 100}%`,
              top: `${(l.y / H) * 100}%`,
              minWidth: `${(PILL_W / W) * 100}%`,
              fontSize: "max(12px, min(13px, 3cqw))", // never below 12px on phones
            }}
          >
            {labels[l.key]}
          </span>
        ))}
    </div>
  );
}
