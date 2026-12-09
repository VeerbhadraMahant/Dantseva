"use client";

import { useEffect, useState } from "react";

interface LocalStatus {
  online: boolean;
  llm: boolean;
  ocr: boolean;
}

async function fetchLocalStatus(): Promise<LocalStatus> {
  try {
    const response = await fetch("/api/local-health", { cache: "no-store", signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error();
    return await response.json();
  } catch {
    return { online: false, llm: false, ocr: false };
  }
}

export function LocalAiStatus() {
  const [status, setStatus] = useState<LocalStatus | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    void fetchLocalStatus().then((result) => {
      if (!cancelled) setStatus(result);
    });
    return () => { cancelled = true; };
  }, [attempt]);

  return (
    <div className="print:hidden mx-4 mt-3 flex w-fit max-w-[calc(100%-2rem)] flex-wrap items-center gap-x-2 rounded-full bg-[var(--color-ds-mist)] px-4 py-1.5 text-xs text-[var(--color-pc-ink)] md:mx-8" role="status">
      Local AI: {status === null ? "checking" : status.online
        ? ["Ollama online", status.llm ? "LLM ready" : "LLM missing", status.ocr ? "OCR ready" : "OCR missing"].join(" · ")
        : "offline — manual entry / local browser OCR"}{" "}
      <button type="button" className="-my-1.5 min-h-11 px-1 font-semibold underline underline-offset-2" onClick={() => {
        setStatus(null);
        setAttempt((previous) => previous + 1);
      }}>Retry check</button>
    </div>
  );
}
