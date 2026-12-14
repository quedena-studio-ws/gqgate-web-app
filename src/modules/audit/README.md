# Audit history

Implements FR-016 / G01–G07 (S5–S8, S12). `routes.ts` owns the named `audit` route. Views use `useAudit`; outbound application reads stay in `auditService`. The applications module on this branch has no public service yet, so this outbound method uses the centralized HTTP client directly.

## Shareable filters

`/audit?from=<ISO instant>&to=<ISO instant>&actorId=<id>&applicationId=<uuid>&action=<string>&result=<string>&page=0&size=8`

- API calls use `/audit-events` and the same query names, with zero-based pages. Empty filters are omitted. Unrelated URL query keys survive changes.
- Initial navigation without dates writes an explicit inclusive last-seven-days UTC range to the URL, preserving the requested page and other filters.
- Filter/range changes reset the page. Back/forward navigation reloads from the URL. Obsolete responses cannot overwrite the latest request.
- Fecha offers Últimos 7 días and a custom inclusive range. Custom range inputs use UTC day boundaries; reversed ranges do not navigate. Limpiar filtros removes all filters and resets the page. An unfiltered URL is normalized to the default date range on a fresh mount.
- Actor options are identifiers observed in loaded pages, plus the current URL actor. Any actor identifier can also be supplied in the URL.
- Figma action options map to `ASSIGN_RESULT`, `REMOVE_RESULT`, `APPLICATION_CONNECTION_CHECKED`, `APPLICATION_TOKEN_GENERATED` (Token generado) and `APPLICATION_TOKEN_REGENERATED` (Token regenerado). Credential replacement is no longer offered as a filter; historical `APPLICATION_CREDENTIAL_REPLACED` events retain their Spanish label. Result options map to `CONFIRMED`, `REJECTED`, `UNCERTAIN`, `SATISFACTORY`. Other backend strings remain supported in the URL and receive Spanish row labels when known; unknown values display verbatim.
- Audit REST fields `action`, `result`, `sourceContext` are **strings**, not closed enums. Assignment producers emit `ASSIGN|REMOVE` with `_INTENT`, `_RESULT`, `_RECONCILIATION` phases. Only these events with source `assignments` link their correlation ID to `access-change` using `changeId`. Other correlations remain plain text.

## Verification and fidelity

Run the standard npm checks, then `node scripts/fidelity-audit.mjs`. The script previews `dist` locally, intercepts every `/api/v1/**` request, uses backend-shaped fixtures based on Figma's eight rows and Elena Morales session, checks list/empty/apply/clear/URL behavior, and captures G01–G07 at 1280px. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` overrides the configured installed Chromium shell. No live backend or credentials are needed.

Outputs: `.figma-ref/actual-audit/G0*.png`, side-by-side `G0*-comparison.png` (reference left), and `comparison.json` (channel-error and changed-pixel measurements). Reference PNGs are read from the main checkout's `.figma-ref/screens`.

## Backend and integration gaps

- `AuditEventResource` has actorId but no actor display name, avatar/initials, or actor directory. Actor selectors/list metadata therefore use actual IDs; options cannot discover actors outside already loaded pages. Figma's Elena Morales / Rubén Cáceres audit labels cannot be recovered from this endpoint.
- Events contain remote user/role identifiers but no user display names. Titles show `usr_*` rather than Lucía Fernández / Mateo Navarro / Camila Ortega / Valeria Soto. Application names come from the applications endpoint.
- Backend correlations are UUIDs, not Figma's short `op_*` codes. They are ellipsized in rows with the full value in a tooltip and link target. Application-event correlations are retained as plain text, unlike the blank reference cells.
- The assignments route registry in this base worktree is empty. Links use the canonical path fallback until T4 provides the named `access-change` route. Detail navigation cannot be completed on this isolated branch; no shared or assignments files were changed.
- Audit data uses UTC formatting because the API has instants but no user timezone preference.

## Visual deviations to review

Identifier/name gaps above are intentional rather than fabricated fixture fields. The shared pagination component adds accessible previous/next controls and places the page label on the right, whereas G01 has one left-aligned summary. A usable custom-date editor adds a second dialog beyond G07's two-choice frame. The initial all-history state after clearing shows Todas las fechas until a new range is chosen; G07's example custom range is shown when present in the URL. Identifier-derived avatar text differs from Figma's name initials. Connection-check rows retain the same fixed metadata columns as assignment rows because their plain-text correlation IDs must also be displayed; the reference leaves those correlation cells blank and right-shifts time/result instead. Small typography/rasterization differences remain dependent on the shared remotely loaded fonts; selector option/close text sits approximately 4px below the reference even though card bounds now match. Final changed-pixel percentages (RGB channel difference >24, not a visual-approval threshold): G01 4.77%, G02 2.05%, G03 0.37%, G04 0.22%, G05 0.25%, G06 0.27%, G07 0.22%. All seven side-by-side outputs were inspected; these are measurements, not a claim of pixel identity.
