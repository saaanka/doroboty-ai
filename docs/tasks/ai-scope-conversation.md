# AI scope conversation and recruiter groups (Case Forge / E4)

## Intent

Participant prototype for AIPH3 quest "Case Forge", based on the participant's Supersprint discovery (cycle "tydzień 2 — ponowny zakup"):

- **Problem (opportunity O1):** before inviting a candidate, recruiters cannot tell what the candidate did personally and whether it worked. In June the writing assistant removed scope sentences, and Match Score ≥ 85 stopped predicting a successful first interview (58.0% → 17.3% continuation).
- **Solution (ideas P1 + P2):** after submitting an application, the candidate may optionally take a short written conversation with AI about their own work and approve a "Mój zakres" summary. Recruiters see candidates in three groups ("Zaproś na rozmowę", "Dopytaj", "Mało zbieżne z rolą") with a reason, quotes and days since submission. AI never rejects anyone.
- **Experiment E4:** candidates (adoption of the conversation) and recruiters (use of groups, invitation accuracy) on a "jak dziś" list versus a grouped list.

## Scope

- Candidate: after a successful submit, redirect to `/#/app/aplikacje/:id/rozmowa`: an offer (accept / decline), a scripted chat of 4 questions plus one conditional follow-up, the ability to ask what a question means and to correct the last answer, then an editable "Mój zakres" summary approved by the candidate. The submitted application stays immutable; the scope is stored separately on the application record.
- Candidate application detail: a "Mój zakres" tab when approved; an offer link when the conversation was not done yet (non-terminal).
- Employer candidates list (`/#/app/kandydaci`): view toggle "Lista jak dziś" / "Grupy AI" (`?widok=grupy`). The grouped view shows three sections with reason, source (conversation / form), quotes disclosure, follow-up questions for "Dopytaj", and days since submission; no Match Score.
- Employer application detail: "Mój zakres i ocena AI" tab.
- Seed: 8 synthetic candidates (hidden from the person picker) with applications to "AI Operations Specialist" (BrightLabs), mixing conversation/no conversation, groups and submission dates.

## Simulation boundaries

- No model is called. Questions, the follow-up and explanations are prepared text. The summary is assembled from the candidate's own answers (not paraphrased). Grouping uses transparent keyword rules in `scope.ts` that mirror the step-0 rubric (own work + effect → invite; work limited to demo/presentation/workshops/recommendation with explicit non-use → mismatch; otherwise ask). It is a UX demonstration, not evidence of model accuracy.
- Step 0 on historical June data: "Mało zbieżne z rolą" 1 of 20 good candidates; "Zaproś na rozmowę" ≈ 37% continuation (threshold 58% not met). The UI must not claim accuracy.

## Acceptance criteria

1. Anna (candidate) applies to "AI Operations Specialist", accepts the offer, answers, approves "Mój zakres"; reload keeps it; the application detail shows the tab.
2. Declining keeps the application without a scope; the offer is available again from the application detail until a decision is recorded.
3. Karolina (BrightLabs) sees the toggle; the grouped view shows Anna and the 8 seeded candidates in the expected groups, days since submission, reasons and quotes; keyboard-operable disclosure; the "jak dziś" view is unchanged.
4. Existing flows (submit, draft, withdraw, stage changes, import/export/reset) keep working; old saves without scopes still parse.
5. Desktop 1280 / mobile 390 / 320 without overflow; Poster People roles reused (record-sheet, prototype-panel, Button variants, BackLink, Notice).
6. `./scripts/verify` run and actual results reported; FEATURES.md updated.

## Results (2026-12-07)

The checkout was switched to LF locally (`core.autocrlf=false`); the earlier CRLF failures in untouched files are gone.

- `format:check`, `design-system:check`, `lint`, `typecheck`, `test`, `verify:packet`, `build`: pass, run as separate steps.
- Browser journeys: 33 of 35 pass on the installed Google Chrome, using a temporary config outside the repository because the Playwright browser download timed out. This includes the new conversation → grouped list journey.
- The two CV/PDF journeys fail only on their final "no external requests" assertion: branded Chrome reports its built-in PDF viewer (`chrome-extension://`, `chrome://`). All earlier assertions in them pass. The assertion was not relaxed; confirm with Playwright's own headless shell.
- `./scripts/verify` as one command has therefore not passed yet.
- The first browser run found two regressions. Seed applications had displaced the example application from the first position (fixed in `model.ts`). Six journeys expected the list right after submission (updated to decline the optional conversation).
- Manual browser checks (2026-12-01, dev server): accept, follow-up, explanation, edit, approve, reload; decline and later offer; grouped list and "Ocena AI" tab; no overflow at 1280, 390 and 320 px; no console errors.

Known limits: a conversation in progress is not saved until approval; accepting after an earlier decline overwrites the decision timestamp; the planted misplaced candidate for the E4 recruiter test must be prepared in the test script (not in the prototype).
