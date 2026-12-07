# PostHog analytics (Event Scout)

## Intent

Let the project owner see a page view and a click from the production address in PostHog, without sending text entered by a person.

## Acceptance criteria

1. Opening the production address sends one `$pageview`; clicking "Zobacz oferty" on the home page sends one `$autocapture` with that label.
2. Local development, tests, deploy previews and participant packages send nothing. Only the production context in `netlify.toml` sets `VITE_POSTHOG_KEY`.
3. Clicks are collected only on the home page (without its offer list), Metodologia and Prywatność. Addresses lose record IDs, offer slugs and search text.
4. No cookies or browser storage, session recording, surveys, error capture, person profiles or location lookup.
5. The privacy page says what is collected whenever analytics is on.
6. The prototype works when PostHog is blocked or unavailable.

## Design notes

- The project key is public by design: it can send events, but not read them.
- The library is bundled, so no script is loaded from another domain. It is a separate file (about 144 KB compressed), loaded next to the application.
- The library ignores automated browsers. Check production with an ordinary browser.
- Because nothing is stored in the browser, each reload counts as a new visitor.

## Results (2026-12-07)

- `npm run check`: pass, including 38 of 38 browser journeys.
- Browser check of a build with a fake key and intercepted requests: exactly one page view and one "Zobacz oferty" click, no cookies, no storage added by PostHog, no console errors. Clicks in the offer list, search and person selection sent nothing.
