## WellTwin AI prototype rules

- All demo data is generated deterministically from seeded helpers in `src/lib/demo/`
  (`rng`, `wells`, `twin`, `ops`), so every screen shows identical numbers on every
  machine and reload — never fetch or hardcode ad-hoc values in components.
- The reduced-order twin lives only in `src/lib/demo/twin.ts`; screens call
  `simulate()`/`defaultInputs()`/`optimisedInputs()` rather than doing their own maths,
  so one calibration change propagates everywhere.
- Narrative text in `src/lib/demo/ops.ts` (alerts, recommendations) must match what
  `simulate()` actually outputs; re-check after any twin recalibration.
- Mock auth and operator workflow state persist in `localStorage` via
  `src/lib/demo/auth.ts` and `src/lib/demo/store.ts` — there is no backend by design.
- Authenticated screens live under `src/routes/_app.*.tsx` and render through
  `AppShell`; every `APP_NAV` entry must map to a real route file (no dead links).
- Colours come from the oklch tokens in `src/styles.css` only; never hardcode colour
  utilities in components.
