/**
 * Signature image: a halftone upper dental arch (14 teeth) drawn as SVG dots.
 * Pure geometry, no raster. The tooth-by-tooth fill-in uses opacity and
 * transform only and is skipped under prefers-reduced-motion.
 */

const W = 400;
const H = 340;
const CX = 200;
const BASE = 372;
const RX = 150;
const RY = 300;
const STEP = 6.5;
// Tooth width and depth (viewBox units), midline outward: central, lateral, canine, 2 premolars, 2 molars.
const WIDTHS = [39, 31, 35, 36, 36, 52, 49];
const DEPTHS = [31, 26, 34, 39, 39, 49, 47];
const GAP = 4;

type Tooth = { x: number; y: number; dots: { x: number; y: number; r: number }[]; side: -1 | 1; ordinal: number };

const point = (phi: number) => ({ x: CX + RX * Math.sin(phi), y: BASE - RY * Math.cos(phi) });

// Arc-length table along the half-ellipse so teeth are spaced by real width.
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
    // Tangent angle of the ellipse at phi (derivative of the parametrisation).
    const angle = Math.atan2(RY * Math.sin(phi), RX * Math.cos(phi));
    const a = w / 2;
    const b = DEPTHS[ordinal] / 2;
    const dots: Tooth["dots"] = [];
    for (let u = -a; u <= a; u += STEP) {
      for (let v = -b; v <= b; v += STEP) {
        const rho2 = (u / a) ** 2 + (v / b) ** 2;
        if (rho2 > 1) continue;
        // Rotate local (u along the tangent, v along the normal) into screen space.
        const x = c.x + u * Math.cos(angle) - v * Math.sin(angle);
        const y = c.y + u * Math.sin(angle) + v * Math.cos(angle);
        dots.push({ x: r1(x), y: r1(y), r: r1(0.8 + 1.8 * Math.sqrt(rho2)) });
      }
    }
    for (const side of [-1, 1] as const) {
      teeth.push({
        side,
        ordinal,
        x: r1(CX + side * (c.x - CX)),
        y: r1(c.y),
        dots: dots.map((d) => ({ ...d, x: r1(CX + side * (d.x - CX)) })),
      });
    }
    s += w + GAP;
  });
  return teeth.sort((p, q) => p.x - q.x);
}

const TEETH = buildTeeth();

// Which teeth carry a synthetic next-visit label: side, ordinal, label key suffix.
const LABELS = [
  { side: -1, ordinal: 3, key: "l1", overdue: false, dy: 2 },
  { side: 1, ordinal: 1, key: "l2", overdue: false, dy: 12 },
  { side: 1, ordinal: 4, key: "l3", overdue: false, dy: 10 },
  { side: -1, ordinal: 5, key: "overdue", overdue: true, dy: -2 },
] as const;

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
      style={{ aspectRatio: `${W} / ${H}` }}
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
      </svg>
      {labels &&
        LABELS.map((l) => {
          const tooth = TEETH.find((t) => t.side === l.side && t.ordinal === l.ordinal)!;
          // Pull the pill toward the hollow of the arch so it sits beside its tooth, not on it.
          const px = tooth.x + (CX - tooth.x) * 0.5;
          const py = tooth.y + l.dy;
          return (
            <span
              key={l.key}
              aria-hidden
              className={`absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-semibold leading-none sm:text-[13px] ${
                l.overdue
                  ? "bg-[var(--color-overdue-surface)] text-[var(--color-overdue)]"
                  : "bg-ds-mist text-[var(--color-pc-ink)]"
              }`}
              style={{ left: `${(px / W) * 100}%`, top: `${(py / H) * 100}%` }}
            >
              {labels[l.key]}
            </span>
          );
        })}
    </div>
  );
}
