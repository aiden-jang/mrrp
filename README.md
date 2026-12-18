# mrrp

**A room for two. One of you is the cat.**

[Make a room](https://mrrp.aidenjang.com) for someone you like and send them the link.
You name the cat, choose her look and leave notes. They get to be the cat, answer back
and sit in a box. Both of you can draw for the wall.

The room follows the cat’s local time and weather. No account required, no streaks,
no consequences for having a life.

Share the invitation privately. Save your recovery code to return from another browser.
Keep room links, codes and personal notes out of public issues.

## Run locally

Use Node 22.22.2 or another supported version from `package.json`, with pnpm 9.15.0.

```sh
pnpm install --frozen-lockfile
pnpm run dev:worker
```

In another terminal, run `pnpm run dev:web` and open <http://localhost:30005>.
The Worker uses local storage on port 8787.

Install Chromium once with `pnpm --filter @mrrp/web exec playwright install chromium`.
Run `pnpm run verify` before committing. CI deploys verified pushes to `main`.

## Guides

- [Development and deployment](docs/development.md) · [Contributing](CONTRIBUTING.md) · [Testing](docs/quality.md)
- [Architecture](ARCHITECTURE.md) · [Decisions](DECISIONS.md) · [Design](DESIGN.md) · [Art](ART.md)
- [Analytics](docs/ANALYTICS.md) · [Security](SECURITY.md) · [MIT license](LICENSE)

[Privacy](https://accounts.aidenjang.com/privacy) · [Terms](https://accounts.aidenjang.com/terms) · [Help](mailto:me@aidenjang.com)
