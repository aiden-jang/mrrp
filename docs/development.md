# Development and deployment

Use a disposable local room when checking states that take time to reach. The normal setup is
in [README](../README.md).

## Older room states

Copy `packages/worker/.dev.vars.example` to `.dev.vars` in the same directory and restart the
local Worker. `DEV_TOOLS=on` enables the age route; it is absent in production configuration.
Wrangler does not upload `.dev.vars` during deployment. Keep that file ignored.

The route still requires a seat in the room. In your local browser's developer tools, obtain
your own `mrrp:me` credential from local storage. Never use a production token or publish it.
Then request a local change, replacing the placeholders:

```sh
curl -X POST 'http://localhost:8787/api/room/<id>/age' \
  -H 'content-type: application/json' \
  -d '{"me":"<local-seat-token>","days":400,"tally":{"pet":120,"sit":22},"noteIdx":29}'
```

`days` moves the room's age, `tally` changes its accumulated interactions, and `noteIdx` moves
through the notes. `awayHours` changes your own last visit. The next room read consumes that
arrival interval, so inspect that first read when checking a return message.

## Optional services

The example local bindings also describe `AUTH_URL` for a locally running accounts app and
`WEATHER_URL` for the weather endpoint. A refused weather endpoint exercises the room's ordinary
weather-unavailable behavior. Local sign-in requires the shared accounts service; anonymous
room use does not.

## Isolated browser ports

Browser journeys refuse an existing server. If a manual room is already open, set
`MRRP_E2E_WEB_PORT` and `MRRP_E2E_INSPECTOR_PORT` to unused ports before running
`pnpm run verify`. Defaults are 34601 and 34602. One Worker serves the already-built app,
API, and sockets. Journeys retain their own storage and never reuse the manual room.
They disable external auth/weather calls and do not need local `.dev.vars` settings.

## Room access and sharing

Save a recovery code or link an account to return from another browser. If someone else
received a room export, use **Room & account → refresh room access** to rotate your browser
key. Your recovery code, other rooms and the other seat keep their access. Blocked storage
prevents claiming a seat that would be lost on reload.

**Make a postcard** downloads a room image. Where supported, **Share postcard** opens
the native share sheet separately. Cancelling it should leave downloads alone. Check that
a failed invitation copy leaves a selectable link and a retry.

## Account sessions

The mrrp maintainer owns the cutover. Deploy SDK 0.3.0 and the `ACCOUNTS` service binding
to the `MrrpSessions` entrypoint on `aidenjang-auth` with `APP_SESSIONS = "legacy"` first.
The baseline before this migration is `bb3579ed`. Record the verified dual-mode revision,
flag and smoke result in the release log before changing the flag to `"isolated"`.
In isolated mode the Worker uses only `__Host-mrrp-session`. Invalid configuration
or an unavailable binding blocks account actions. Ordinary room visits, recovery codes
and socket reconnects continue with the local browser key.

Use two disposable accounts and separate browsers. Confirm an anonymous invitation can
still be accepted, then link one seat through **Room & account**. Open the invitation on
another browser and use **Return to a linked seat** before joining. Check that changing
accounts before confirmation cannot link, remove or restore another person’s seat.
Confirm local logout leaves the room key working. Confirm global logout from Accounts
invalidates the app session. Neither flow should send a room link to Accounts.

If a check fails, pause rollout and deploy the last verified dual-mode revision.
Keep isolated mode during outages. A deliberate switch back to legacy mode can reveal
a different signed-in account or restore a prior login. Recheck identity and confirm
the intended ownership before linking again. Never retry a refused app session using
the shared cookie.

## Deployment

One Cloudflare Worker serves the app and API. CI deploys the verified web artifact on
`main` using a Workers-scoped `CLOUDFLARE_API_TOKEN` repository secret. An authenticated
operator can run `pnpm run deploy` from the root to build the web app and deploy locally
built assets to production. Durable Object migrations live in `packages/worker/wrangler.toml`.

The web manifest references the install previews under `packages/web/public/screenshots/`.
Use only disposable room data when refreshing them. The current previews predate the copy refresh.
