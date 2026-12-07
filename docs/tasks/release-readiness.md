# Release readiness fixes

## Intent

Close the preparation blockers found by the 2026-12-07 production-readiness audit (docs/production-readiness.html). The project owner approved this package and its assumptions: Netlify Free, a few dozen course users, synthetic data, the owner as responder.

## Acceptance criteria

1. A change in one tab never removes a change saved by another tab. Each open tab keeps its own active person.
2. A save that becomes unreadable is not overwritten. Changes that failed to save stay in memory.
3. A rendering failure shows a Polish recovery screen with reload, home and data settings. Neither the screen nor the console exposes the error message.
4. The conversation and the application form warn against entering real or confidential data.
5. The illustration is visually unchanged and much smaller. The design-system kit stays byte-identical.
6. docs/RELEASE.md covers publishing, the post-release check, rollback, data effects and incidents.

## Design notes

- The recovery screen follows C17 (heading, reason, recovery action) with existing Button, `prototype-section` and `record-caption` recipes. It is outside the router and the store because either may have failed.
- `src/app/images/people.webp` is a 980 x 653 derivative of the kit's `people.png`, encoded with Chrome's canvas at quality 0.86. It covers the widest host size (490px) at 2x.
- Simultaneous edits of the same field remain last-write-wins.
- No remote error reporting was added; it would send data out of the browser.

## Results (2026-12-07)

Run on a clean clone of `8da706e` with these uncommitted changes applied.

- `format:check`, `design-system:check`, `lint`, `typecheck`, `test` (38), `verify:packet`, `build` and `package:participant`: pass, run as separate steps.
- Browser journeys on the installed Google Chrome: 36 of 38 pass, including two tabs, an unreadable save and the failed screen. The two CV/PDF journeys still fail only on "no external requests", because branded Chrome reports its built-in PDF viewer. `./scripts/verify` as one command has therefore not passed on this machine.
- First visit: 1750 KB before, 369 KB after. Home page LCP on a simulated phone (1.6 Mbps, 150 ms, 4x CPU): 9.6 s before, 2.7 s after.
- Rollback trial against `81682a8`: applications stay, summaries disappear on the first change, and importing the saved copy restores them.
- FEATURES.md updated: CAN-09, CAN-19, SYS-09, SYS-10 and new SYS-12.

The owner later confirmed Netlify access and e-mail as the contact channel.

Open: 11 findings in development-only dependencies, and a separate review pass before merging.
