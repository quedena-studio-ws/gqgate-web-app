# Authentication and own profile

- Public route: `login` (`/login`). Successful sign-in invalidates the in-memory CSRF token, loads the existing session store, and follows an internal `redirect` query or `applications`.
- A 401 always shows the same Spanish credential error and marks both inputs invalid without field hints. Other failures use a generic retry message.
- Sign-out remains owned by `App.vue` → `useAppSession` → session store. No duplicate menu or logout implementation is registered here.
- Profile routes: `profile` (`/profile`) and `profile-edit` (`/profile/edit`). The editor sends separate `firstName`, `lastName`, and mandatory ISO `countryCode` fields; empty names become null. The session is refreshed through its existing `load(true)` action after saving.
- The profile module provides a searchable, Spanish-language, 249-country ISO selector. There is no country-clear action. Unknown/missing country data is displayed as “Sin indicar” without claiming the backend supports clearing it.
- ProblemDetail `fieldErrors` are rendered next to their matching inputs when supplied; detail-only errors are rendered as a form-level alert.

## Verification

Run `npm run lint`, `npm run type-check`, `npm run test`, `npm run build`, and `node scripts/fidelity-iam.mjs` from the worktree root. No additional dependencies are required.

The fidelity script starts/stops its own Vite process on port 5182, intercepts `/api/v1/**`, verifies the CSRF/session lifecycle, and writes 1280×900 captures plus side-by-side comparisons (reference left, actual right) into `.figma-ref/actual-iam/`. It uses `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` when provided, otherwise the bundled Chromium or the locally supplied headless-shell fallback. Reference PNGs are read from the main checkout's `.figma-ref/screens/`. These are mocked-browser checks, not live-backend E2E.

## Accepted fidelity/backend gaps

- A06 cannot be reproduced: `CountryCode` rejects null. No removed-country screenshot is fabricated.
- The API/session store exposes no profile email; email is omitted rather than invented. The sign-in email is not persisted or used as a profile identity source.
- A05/A07 use separate Nombres/Apellidos fields, not a combined or heuristically split name. Validation uses the normal single-line inputs, not the Figma multiline demonstration.
- A07's fieldErrors fixture verifies supported structured errors, but the current profile advice returns only ProblemDetail detail.
- A03/A08 references show isolated components; actual captures retain the page/shell and the shared modal scrim. A08 adds search and all ISO countries instead of the abbreviated Perú/Chile/clear demonstration; its shared modal is taller and includes a title and close control.
- The unchanged shared sign-out toast has no description and uses success rather than the reference info tone. Parent-owned shared code must address this.
- Minor typography/spacing differences remain in shared components; the module does not override global tokens or shared component internals.
