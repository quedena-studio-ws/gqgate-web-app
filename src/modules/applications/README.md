# Applications

MVVM module for application registration and connection management, including the approved H01–H09 token flow.

## Routes and actions

- `applications` — `/applications`: application door cards and registration entry point.
- `application-new` — `/applications/new`: register code, name, administrative base URL and STANDARD connector. New applications have a pending token; registration never sends a credential.
- `application-connection` — `/applications/:applicationId`: connection details, generate/regenerate integration token, check, disable and check-and-enable.
- `application-edit` — `/applications/:applicationId/edit`: edit mutable configuration only. Code and ID are immutable.
- Context tabs target the assignments-owned `application-users` and `application-roles` names. Their implementations are intentionally not duplicated here. Disabled applications do not navigate to those tabs.

Timeout inputs are positive integer milliseconds; payloads use ISO-8601 durations. Blank values omit the override and use backend defaults. HTTP and HTTPS URLs are syntactically accepted, matching the backend value object; the backend destination policy decides which destinations are permitted. No client-side destination allowlist is invented.

All calls reuse the shared cookie/CSRF-aware HTTP client. Application resources carry only `tokenConfigured` and nullable `tokenGeneratedAt`, never the token or hash. Pending tokens disable connection checks and enabling administration. Their header shows Token pendiente followed by Sin comprobar; configured tokens with no check show Token generado (info) followed by Sin comprobar. Check timestamps and summary metadata use commas, never middle-dot separators.

`POST /applications/{id}/token` returns the one-time `GeneratedToken` response (hash, environment variable name, timestamp and updated application). Generation has no pre-check and concurrent clicks send one request. The token is never received by the browser; its field is a fixed 32-bullet mask. Only a successful generation opens the hash panel. Later visits cannot recover the hash: regenerate if it is lost.

Regeneration requires a modal warning. A verified, successful last check additionally requires the exact application code and uses a danger action. Regeneration immediately invalidates the previous token and disables administration of an enabled application. The view uses the returned application status while keeping the newly generated hash panel open. Update the returned environment variable in the integrated application, restart it and use Comprobar y habilitar to resume administration.

The hash remains only in this screen's composable state and selectable read-only input. Route leave, route identity changes and unmount clear it; late requests cannot restore it. Copy calls only `navigator.clipboard.writeText(hash)`, on explicit user action. If unavailable or rejected, the UI says “Copia el hash manualmente”; no legacy clipboard fallback, persistence, URL or logging is used. Clipboard contents are accessible to the operating system and other permitted applications, so copy only when needed and avoid clipboard-history tools on shared devices. We do not overwrite the user's clipboard automatically.

The administration endpoint performs the check-and-enable atomically. The frontend does not send a redundant connection-check request before it. Connection checks can return HTTP 200 with a FAILED/UNVERIFIABLE resource; these are failures, not success. A 422 check/enable rejection refreshes the resource when possible. A rejected token generation preserves the application resource and allows retry; it never offers an old hash as the replacement hash.

400 `fieldErrors` are rendered when supplied; detail-only ProblemDetail remains a form-level error. Registration 409 maps to the duplicate-code field. The current backend advice does not supply fieldErrors; the fidelity fixtures exercise the optional richer contract without pretending it exists in current backend responses.

## Verification

```sh
npm run test -- src/modules/applications
npm run lint
npm run type-check
npm run test
npm run build
```

The legacy fidelity script predates H01–H09 and still uses the removed credential workflow; it is not token-flow verification. The Vitest service/composable/view tests mock the binding API contract and cover the token states, copy fallback, confirmation gating and cleanup.

The fidelity script starts and closes its own Vite server on `127.0.0.1:5193`, uses mocked `/api/v1/**` fixtures (including Elena Morales), verifies unsafe requests include CSRF, and captures all 16 B/C screens plus the four success/info toast flows. It uses `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` when supplied, otherwise the delegated local Chromium installation. No live API or credentials are required. References resolve from the checkout `.figma-ref/screens/`, falling back to the main checkout when run in this worktree.

Outputs: `.figma-ref/actual-applications/<code>.png`, `comparisons/<code>.png` (reference left, actual right), and `report.json`. Pixel deltas are raw thresholded evidence, not an approval threshold. Fixtures do not establish live backend integration.

See `.figma-ref/actual-applications/DEVIATIONS.md` for backend omissions and remaining fidelity differences.
