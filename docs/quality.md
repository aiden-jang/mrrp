# Quality checks

Use the supported Node runtime and pinned pnpm version from [README](../README.md).
Install Chromium once, then run the complete gate:

```sh
pnpm --filter @mrrp/web exec playwright install chromium
pnpm run verify
```

## What is verified

Repository checks cover verification order, budgets, comments, CSS references, docs,
unused code, types, lint, and formatting. Canvas tests use numerical drawing assertions
with a controlled frame clock. Worker tests use real workerd storage and seat permissions.
Browser journeys test production assets through a local Worker with isolated room storage;
the configured auth and weather destinations refuse external requests.

The browser suite covers both seats, consent to join, notes/decor, replies, drawing,
recovery, offline feedback, storage refusal, postcard sharing, and the actual installed
service-worker cache. It refuses to reuse a running development server. Browser failures
retain screenshots and traces; CI also retains Worker logs in its diagnostics artifact.

For a focused pass, use `pnpm run verify:core`, `pnpm run e2e`, or a package's `test`
script. Browser tests need a current production build from `pnpm run build`.

Recovery codes are read-only, selectable fields. If both clipboard methods fail,
the code receives focus and the message explains how to copy it manually; retry
clears that error once copying succeeds.

## Local visual review

Build first and start a separate review server with disposable storage:

```sh
pnpm run build
pnpm --filter @mrrp/worker exec wrangler dev --ip 127.0.0.1 --port 34611 --inspector-port 34612 --persist-to .wrangler/review --var AUTH_URL:http://127.0.0.1:1 --var WEATHER_URL:http://127.0.0.1:1
```

In another terminal:

```sh
MRRP_UI_URL=http://127.0.0.1:34611 pnpm --filter @mrrp/web run capture:ui
```

`MRRP_UI_OUTPUT` chooses the output directory. The default capture folder is ignored;
keep only selected images with a dated record. The tool accepts only local origins,
blocks external browser requests, creates disposable rooms, and checks painted canvas
pixels, page errors, overflow, and automated WCAG A/AA findings. It reviews both roles,
editors, settings, recovery, sharing failure, app updates, reversible exits, and day/night palettes
at phone, tablet, and desktop widths. `MRRP_UI_WIDTHS=320,1440` narrows a follow-up to supported
review widths.

Captures use overlapping viewport sections because Chromium's full-page compositor can
omit a canvas even when its pixels are painted. Inspect the actual screenshots as well as
the check results. A painted canvas alone does not establish correct cat behavior.

## Limits

Chromium automation does not establish physical phone behavior on Apple or Android, Safari behavior,
native share-sheet delivery, manual screen-reader usability, or performance on a real phone.
Local auth/weather failures do not verify live services. An observed usability session is
covered separately in the [visitor walkthrough](#visitor-walkthrough).

## Visitor walkthrough

This is a guide for an observed session, not a claim that a visitor study is complete.
Use two people and disposable local rooms. Keep private links, seat tokens, recovery
codes, and personal notes out of recordings or public reports.

1. Ask one person to make a room. Observe whether they understand the companion role
   and whom the link is for, without explaining the two seats first.
2. Ask them to name her, choose a look, and leave notes. Watch focus, long text,
   save/cancel, and whether changing appearance feels distinct from writing notes.
3. Let the second person open the invitation. Check that they understand they become
   the cat and that opening a link does not join before they choose to go in.
4. Let both explore. Ask the companion to find an action, and the cat to leave a reply
   or drawing. Notice whether the scene's quiet details are discoverable through
   keyboard controls as well as touch or pointer interaction.
5. Ask them to send an invitation and make a postcard. Check whether saving and sharing
   the prepared image are clear and whether cancelling a share sheet feels safe.
6. Ask them to find their recovery options and explain how to return on another browser.
   Use disposable data for any recovery, seat-release, leave, or delete exercise.

Repeat a writing task during an intercepted failed request. The draft must stay intact
with clear feedback and a retry. Try offline use, blocked clipboard access, storage refusal,
reduced motion, keyboard navigation, enlarged text, and both room palettes.

Record the revision, date, device/browser, completed task, hesitation, unexpected outcome,
and recovery. Separate what the person discovered from explanations you gave them.
Prioritize lost work, a blocked task, or misunderstood seat/privacy rules ahead of cosmetic
preferences.

## Review artifacts

Keep generated screenshot sets, videos, traces and run reports in ignored
`test-results/` output or a temporary local directory. CI artifacts should expire.
Commit authored design references and a small curated set of README images only;
keep runtime and installation assets separate. Earlier audit records remain in Git
history. Use synthetic data and remove private information from shared evidence.
