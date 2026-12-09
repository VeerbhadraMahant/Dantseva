"use client";

import { useLayoutEffect, useRef, useState } from "react";

const MONTHS = [1, 3, 6, 12, 24];
const dot = "block rounded-full bg-[var(--color-ds-ocean)]";
const d = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

/**
 * Case timeline. When it first enters the viewport the line draws and the stops appear in order, once.
 * It only hides itself (data-run="armed") after mount and only when motion is allowed, so with
 * reduced motion or no JS it is complete and static. The whole figure is one role="img".
 */
export function CaseTimeline({ t }: { t: Record<string, string> }) {
  const ref = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState<"idle" | "armed" | "in">("idle");

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    setRun("armed");
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setRun("in");
        io.disconnect();
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const label = "text-[13px] font-medium leading-snug text-[var(--color-pc-ink)]";
  const single = (key: string, i: number) => (
    <li className="tl-stop relative flex items-center gap-3 md:block" style={d(200 + i * 110)}>
      <span className={`${dot} size-4 shrink-0 md:mb-3`} />
      <span className={label}>{t[key]}</span>
    </li>
  );

  return (
    <div
      ref={ref}
      role="img"
      aria-label={t["landing.case.label"]}
      data-run={run}
      className="tl rounded-[24px] border border-[var(--color-border)] bg-white p-5 sm:p-8"
    >
      <ol className="relative grid gap-6 md:grid-cols-[1fr_1fr_1fr_3fr_1fr_5fr] md:gap-4">
        <span aria-hidden className="absolute bottom-2 left-[7px] top-2 w-0.5 bg-[var(--color-border)] md:hidden">
          <span className="tl-fill tl-fill-y absolute inset-0 bg-[var(--color-ds-ocean)]" />
        </span>
        <span aria-hidden className="absolute left-2 right-2 top-[7px] hidden h-0.5 bg-[var(--color-border)] md:block">
          <span className="tl-fill tl-fill-x absolute inset-0 bg-[var(--color-ds-ocean)]" />
        </span>

        {single("landing.case.consultation", 0)}
        {single("landing.case.records", 1)}
        {single("landing.case.bonding", 2)}

        <li className="relative">
          <span className="mb-2 flex w-[212px] max-w-full flex-wrap content-start gap-1 md:mb-3 md:h-4 md:max-w-none md:flex-nowrap md:items-center">
            {Array.from({ length: 18 }, (_, i) => (
              <span key={i} className={`tl-stop ${dot} size-2 shrink-0`} style={d(520 + i * 40)} />
            ))}
          </span>
          <span className={`tl-stop ${label} block max-md:pl-7`} style={d(520)}>{t["landing.case.adjustments"]}</span>
        </li>

        {single("landing.case.debond", 6)}

        <li className="relative">
          <ul className="flex gap-3 md:grid md:grid-cols-5 md:gap-2">
            {MONTHS.map((m, i) => (
              <li key={m} className="tl-stop flex items-center gap-2 md:block" style={d(1300 + i * 110)}>
                <span className={`${dot} size-4 shrink-0 md:mb-3`} />
                <span className={`${label} num`}>{m}</span>
              </li>
            ))}
          </ul>
          <span className={`tl-stop ${label} mt-2 block text-[var(--color-pc-muted)] max-md:pl-7 md:mt-1`} style={d(1300)}>
            {t["landing.case.retainer"]}
          </span>
        </li>
      </ol>

      <ul className="mt-8 flex flex-wrap gap-2 border-t border-[var(--color-border)] pt-6">
        {(["s1", "s2", "s3", "s4", "s5"] as const).map((k) => (
          <li key={k} className="rounded-full bg-[var(--color-ds-mist)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--color-pc-ink)]">
            {t[`landing.case.${k}`]}
          </li>
        ))}
      </ul>
    </div>
  );
}
