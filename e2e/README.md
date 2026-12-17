# End-to-end tests

Run these scenarios with synthetic data in a throwaway worktree or deployment. Use a separate local Supabase instance for the database-backed golden path.

## Production build in demo mode

1. Run `npm ci`, `npm run ocr:assets` and `npm run build` with isolated configuration. Set DEMO_MODE=1 and set the Supabase URL to a loopback-only address. Point LOCAL_LLM_URL at a local Ollama service or leave local inference unavailable when exercising the browser Tesseract fallback.
2. Run `npm run start -- --hostname 127.0.0.1 --port 3117` with the same demo environment.
3. From another terminal, set DEMO_MODE=1 and PLAYWRIGHT_BASE_URL=http://127.0.0.1:3117, then run `npm run test:e2e`. Install the Playwright Chromium browser with `npx playwright install chromium`. An installed Chrome can be selected with PLAYWRIGHT_CHROMIUM_CHANNEL=chrome if the browser download is unavailable.

The demo UI tests write only to the local gitignored `.dantseva-demo-store.json (or the path in DANTSEVA_DEMO_STORE_PATH)`. Use a fresh worktree or explicitly reset the disposable demo dataset before repeating assertions against the initial fixtures. The A4 summary spec attaches a synthetic PDF under the Playwright test output.

## Orthodontic golden path

`golden-path.spec.ts` runs in demo mode with the other specs: Today shows the five sections, a minor is registered with a guardian, an adjustment visit is logged with its next visit, and the case page shows the result. `PATIENT` in `helpers/demo.ts` is a demo-seed id (`demo-p11`). Set `DANTSEVA_DEMO_STORE_PATH` to a throwaway file to start from the seed.

## Live-database smoke

`live-smoke.spec.ts` is the one spec that talks to a real Supabase project. It is skipped unless `LIVE_E2E_EMAIL` and `LIVE_E2E_PASSWORD` are set. Start `npm run dev` without DEMO_MODE, then run `npx playwright test e2e/live-smoke.spec.ts` with those two variables set. It signs in, registers one synthetic patient named `E2E Live <timestamp>` with an endodontic and a prosthodontic case, logs a visit on each and opens the report. Delete that patient afterwards (its cases, visits and care events cascade): `delete from public.patients where name like 'E2E Live %';`

## Fixture evidence

- `fixtures/lab-report.png` is a typed synthetic lab slip with Hb 10.5 g/dL and BP 120/80 mmHg. Document OCR uses local Tesseract or the configured local OCR service. Check every reported page outcome before accepting extraction.
- Browser traces, PDFs, and demo store files remain outside commits.
