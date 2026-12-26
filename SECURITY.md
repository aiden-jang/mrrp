# Security

Please use [GitHub’s private reporting form](https://github.com/aiden-jang/mrrp/security/advisories/new)
or email [me@aidenjang.com](mailto:me@aidenjang.com).
Include the affected behavior, browser or API route, a minimal reproduction using a disposable
room, and the impact you observed. Do not post personal room links, seat credentials, recovery
codes or someone else's room content in a public issue.

The Worker enforces seat permissions. Account linking is optional and uses the separate shared
accounts service. Provider keys and deployment tokens must remain server-side.

Sign-out ends account access and leaves this browser’s room keys intact. Keep recovery codes
private. Never log callback queries, identity confirmations, session cookies or room URLs.
An Accounts outage blocks seat linking and account-based recovery. Anonymous access and
recovery codes remain available. See [session rollout](docs/development.md#account-sessions).

Dependency auditing includes development tooling as well as production packages. Deployment
runs only after CI passes on `main`. These checks reduce risk; they are not a security warranty.
