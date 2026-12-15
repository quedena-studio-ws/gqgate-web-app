# Application console

Implements FR-021–FR-028 (spec v0.5.0). `routes.ts` owns `application-console` (`/applications/:applicationId/console`), reached through the **Consola** tab of `GAppContextHeader`. The view renders whatever the application declares in its catalog (STANDARD contract v2); there is no code per application.

- `consoleService` mirrors `/api/v1/applications/{id}/console/*`: `catalog`, `metrics/{metricId}` (`from`/`to` only for period metrics), `resources/{resourceId}` (`query`, `page`, `size`) and `POST resources/{resourceId}/actions/{actionId}` with `Idempotency-Key` and `{ itemId?, fields }`.
- `useConsole` loads the application, then the catalog (skipped when administration is disabled) and every metric independently: a failing metric or data for another widget only marks its own card. The default period is the last 30 days in America/Lima; inverted periods are rejected locally and never sent.
- `useResource` lists records, debounces search and opens actions. Each dialog opening has one idempotency key, so a repeated click reuses it; `CONFIRMED` closes with a toast and reloads, `REJECTED` keeps the dialog with field errors, `UNCERTAIN` asks to review the resource and offers no resend.
- Widgets: KPI, TIME_SERIES (bars), BREAKDOWN (proportional bars) and TABLE. Units: COUNT, CURRENCY (`Intl` with the declared ISO code), PERCENT (percentage points) and DECIMAL. Field inputs: text, number, `date`, `datetime-local` (sent with the Lima offset), checkbox and select; dangerous actions require a second confirmation showing the declared text.
- GQ Gate stores nothing from the console; values are shown only while the view is open.
