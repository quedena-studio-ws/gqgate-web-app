# Applications

MVVM module for B01–B05 / C01–C11 (S5–S8, S12).

## Routes and actions

- `applications` — `/applications`: application door cards and registration entry point.
- `application-new` — `/applications/new`: register code, name, administrative base URL, STANDARD connector and write-only credential.
- `application-connection` — `/applications/:applicationId`: connection details, check, replace credential, disable and check-and-enable.
- `application-edit` — `/applications/:applicationId/edit`: edit mutable configuration only. Code and ID are immutable.
- Context tabs target the assignments-owned `application-users` and `application-roles` names. Their implementations are intentionally not duplicated here. Disabled applications do not navigate to those tabs.

Timeout inputs are positive integer milliseconds; payloads use ISO-8601 durations. Blank values omit the override and use backend defaults. HTTP and HTTPS URLs are syntactically accepted, matching the backend value object; the backend destination policy decides which destinations are permitted. No client-side destination allowlist is invented.

All calls reuse the shared cookie/CSRF-aware HTTP client. Credentials are password inputs, never stored globally or read from a resource; details display only `Configurada`. A rejected replacement retains the previous resource and keeps the modal available for retry. Closing clears the pending credential.

The administration endpoint performs the check-and-enable atomically. The frontend does not send a redundant connection-check request before it. Connection checks can return HTTP 200 with a FAILED/UNVERIFIABLE resource; these are failures, not success. A 422 check/enable rejection refreshes the resource when possible. A 422 credential replacement does not overwrite the existing resource.

400 `fieldErrors` are rendered when supplied; detail-only ProblemDetail remains a form-level error. Registration 409 maps to the duplicate-code field. The current backend advice does not supply fieldErrors; the fidelity fixtures exercise the optional richer contract without pretending it exists in current backend responses.

## Verification

```sh
npm run test -- src/modules/applications
npm run lint
npm run type-check
npm run test
npm run build
node scripts/fidelity-applications.mjs
```

The fidelity script starts and closes its own Vite server on `127.0.0.1:5193`, uses mocked `/api/v1/**` fixtures (including Elena Morales), verifies unsafe requests include CSRF, and captures all 16 B/C screens plus the four success/info toast flows. It uses `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` when supplied, otherwise the delegated local Chromium installation. No live API or credentials are required. References resolve from the checkout `.figma-ref/screens/`, falling back to the main checkout when run in this worktree.

Outputs: `.figma-ref/actual-applications/<code>.png`, `comparisons/<code>.png` (reference left, actual right), and `report.json`. Pixel deltas are raw thresholded evidence, not an approval threshold. Fixtures do not establish live backend integration.

See `.figma-ref/actual-applications/DEVIATIONS.md` for backend omissions and remaining fidelity differences.
