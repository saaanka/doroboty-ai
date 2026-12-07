# Release, check, roll back, recover

Runbook for publishing this prototype as a static site on Netlify (Free plan). Assumptions confirmed by the project owner on 2026-12-07: a few dozen course participants and testers, synthetic data only, low outage impact, and the project owner responds to failures.

Netlify steps follow its documentation as read on 2026-12-07: [deploys and rollback](https://docs.netlify.com/deploy/manage-deploys/manage-deploys-overview/), [build settings](https://docs.netlify.com/build/configure-builds/overview/), [production branch](https://docs.netlify.com/deploy/deploy-overview/), [credits](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/how-credits-work/). Nothing has been deployed with this runbook yet.

## Publish

1. Choose one commit on the production branch and write down its SHA. The working tree must be clean.
2. With Node 24, run `npm ci` and `./scripts/verify`. Stop if a check fails, unless the failure is explained in writing.
3. First release only: in Netlify, import the GitHub repository. `netlify.toml` sets the build command (`npm run build`) and the output (`dist`); `.nvmrc` sets Node. Add no environment variables in Netlify; the public PostHog key is in `netlify.toml` for the production context only. Choose the production branch under Project configuration > Developer settings > Continuous deployment > Branches and deploy contexts.
4. Push the chosen commit to the production branch. Netlify builds and publishes it.
5. Write down the SHA, the deploy address and the time, then run the check below before sharing the link.

Building the same commit from a clean clone gives the same files, so a release can be reproduced from its SHA.

## Check right after publishing (about 5 minutes)

Use a private window and the prepared people only.

1. The address opens over HTTPS, and the home page shows its illustration.
2. As Anna, open "AI Operations Specialist", apply, complete the conversation and approve "Mój zakres".
3. Reload. The application and the summary are still there.
4. Switch to Karolina, open Kandydaci > Grupy AI and find Anna. Change her stage and reload; the stage stays.
5. Open Anna's CV (PDF).
6. Open the browser console. There are no errors, and the only requests to another domain go to `eu.i.posthog.com`.
7. Open the home page, click "Zobacz oferty" and find a Pageview and an Autocapture event in PostHog under Activity.

**Roll back** if the page does not open, if step 2, 3 or 4 fails, or if a screen shows "Coś poszło nie tak" twice in a row. Other defects can wait for the next release.

## Roll back

1. If testers have summaries worth keeping, first ask them to use Ustawienia > Eksportuj dane.
2. In Netlify, open Deploys and the last working deploy, then select **Publish Deploy**. No new build is needed.
3. Select **Lock to stop auto publishing**, so that the next push does not replace the restored version.
4. Repeat the check above. Skip the conversation and Grupy AI when the restored version predates them.
5. After publishing a fix, select **Unlock to start auto publishing**.

### Effect on saved data

Data stays in each tester's browser, so a rollback does not delete applications. Versions before `8da706e` do not know the "Mój zakres" field: they open the save, but remove the summaries on the first change. Returning to the newer version does not bring them back. Importing the file exported in step 1 does.

For any future change to the saved data: keep new fields optional, open a save from the previous version, then repeat the new > old > new trial and update this section.

## When something fails

1. **See what is wrong.** Open the address in a private window.
   - It works there: the problem is in one browser's saved data. Ask the person to export their data, then reset the scenario in Ustawienia.
   - "Site not available": check the credit balance in Netlify billing. The Free plan pauses all sites when the credits run out.
   - A blank page or "Coś poszło nie tak": ask for the code shown on the screen, the address and the steps. The browser console lists the failing component. Neither contains text entered by the user.
   - A failed build: read the deploy log. The previous version stays published.
2. **Restore.** If the last release caused it, roll back.
3. **Tell people** where the link was shared: what does not work, whether to export data and when to try again. Never ask for real personal data.
4. **Fix and record** the cause in docs/tasks/, then publish again.

**Responder:** the project owner, who has access to the GitHub fork and the Netlify account. **Contact channel:** the owner's e-mail. Give the address in the message that shares the link; do not commit it, because the fork is public. Ask reporters for the screen code, the address and the steps, without personal data.

## Capacity and cost

The Free plan includes 300 credits a month with a hard limit. A production deploy costs 15 credits, 1 GB of transfer costs 20, and 10,000 requests cost 2. A first visit downloads about 0.5 MB, so 50 people opening the site 10 times without a cache use about 0.3 GB, or 6 credits. Deploys are the main cost: 20 in a month would use everything. Check on a deploy preview and group changes. Review the balance after each release.
