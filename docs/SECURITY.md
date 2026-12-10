# Dantseva security notes

Verified against the code. Only behaviour visible in the code is listed.

## Authentication and fail-closed config
- `proxy.ts` uses `lib/supabase/middleware.ts` to refresh the Supabase session and redirect signed-out users to `/login`. This applies only to non-public paths. Public paths return early with no session check: `/`, `/forgot-password` and `/reset-password` match exactly; `/login`, `/signup`, `/auth`, `/offline` and `/api/whatsapp` match by prefix (so `/auth/callback` and `/auth/staff-invite` are public).
- If the Supabase URL or publishable key is not configured, every non-public path returns 503 (JSON `auth_unavailable` for `/api/*`). Public paths (listed in the previous bullet) are served without a session check.

## Demo mode
- Opt-in only through the server env `DEMO_MODE=1` (`lib/demo.ts`). Without it the `dantseva_demo` cookie is ignored.
- `DEMO_MODE=1` is ignored when `VERCEL_ENV` is `production`.

## Data access
- Every table in the baseline migration has row level security enabled and forced, with policies scoped to the caller's clinic through `private.current_clinic_id()`; doctor-only operations use `private.is_doctor()`.
- Application functions (`create_patient_with_case`, `update_patient`, `save_case`, `open_case`, `record_visit`, `assign_document_atomic`, `delete_document_queued`) and all four views (`care_event_status`, `latest_visits`, `patient_contact_summary`, `patient_followup_risk`) are `security invoker`, so the caller's RLS applies. The helper functions `private.current_clinic_id()` and `private.is_doctor()` are `security definer` with an empty `search_path`.
- The `documents` storage bucket is private, limited to PDF/JPEG/PNG, and object policies require the first path folder to equal the caller's clinic id.
- The service-role client (`lib/supabase/admin.ts`, `server-only`) bypasses RLS. It is used by the WhatsApp bot (`lib/whatsappBot.ts`) and by staff invites (`app/(app)/settings/actions.ts`, doctor role required).

## WhatsApp webhook (`/api/whatsapp/webhook`)
- Both GET and POST return 404 unless `ENABLE_WHATSAPP_WEBHOOK=1`.
- GET needs `WHATSAPP_VERIFY_TOKEN` (constant-time compare, no default); otherwise 403.
- POST returns 503 if `WHATSAPP_APP_SECRET` is unset, 413 above 256 KiB, and 401 unless `X-Hub-Signature-256` is a valid HMAC-SHA256 of the raw body.
- Replies go out through the Graph API only if `WHATSAPP_API_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` are both set. Redelivered messages are de-duplicated with a `client_request_id` derived from the Meta message id.
- Outgoing patient WhatsApp links are generated only when `NEXT_PUBLIC_ENABLE_PATIENT_SHARING=1` (`lib/whatsapp.ts`).

## OCR route (`/api/ocr`)
- Requires a signed-in user (`requireApiUser`).
- Accepts one file of at most 4,400,000 bytes (413 above), only `image/jpeg` or `image/png`, and checks the file content against the declared type (415 otherwise). Request bodies are read through a bounded reader.
- Text is read by a local service (`lib/localOcr.ts`); inference endpoints must be loopback HTTP (`lib/localAI.ts`). There is no cloud fallback in this route.

## Service worker
- `app/sw.ts` makes navigations `NetworkOnly`; the only precached page content is the `/offline` fallback. On activation it deletes the older runtime caches (pages, RSC, images, data and others) that earlier installs created.

## Offline queue
- Scope: only two writes are queued while offline or unreachable: recording a visit and logging a contact (`lib/offlineQueue.ts`, replayed by `components/OfflineSync.tsx`).
- Storage: IndexedDB database `dantseva-offline` in the browser. Entries hold id, type, patient id, attempt data and a whitelisted set of form fields. This is patient data at rest on the device, unencrypted; use clinic devices with a screen lock.
- Replay goes through the normal server actions, so authentication, validation and RLS apply as for a live request.
- Idempotency: each entry id is sent as `client_request_id`, so a replay is not duplicated.
- Sign-out: `AppNav` calls `discardQueueForLogout()`, which asks for confirmation if entries exist and then clears the queue.

## Dependencies and CI
- CI runs `npm audit --omit=dev --audit-level=high` and fails on high or critical advisories (`.github/workflows/ci.yml`).
