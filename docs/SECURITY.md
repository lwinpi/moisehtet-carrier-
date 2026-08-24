# OrbitLine security controls

OrbitLine is currently a client-only communications prototype. It has no user
login, application database, record API, file-upload route, or application
session cookie. Controls for those systems are marked **required before use**
instead of pretending that a client-only implementation can enforce them.

| # | Control | Current status |
|---:|---|---|
| 1 | Hide API keys | Implemented. The browser accepts only a short-lived Telnyx WebRTC login token. Long-lived API keys belong only in a trusted server or secret store. `.env*` and PEM files are ignored. |
| 2 | Purge Git secrets | Verified by scanning the reachable Git history and working tree for common high-confidence credential patterns. If a real credential is ever found, rotate it first, then rewrite history and invalidate old clones. |
| 3 | Use public DB key | Not applicable: no database is configured. A future browser client may receive only a deliberately public/anonymous key; service-role credentials must remain server-side. |
| 4 | Enable row-level security | Required before adding a database. Enable RLS on every browser-accessible table and test cross-user denial cases. |
| 5 | Encrypt sensitive data | No communication data or credentials are persisted by this app. A future backend must use provider encryption at rest, TLS in transit, and field-level encryption for especially sensitive values. |
| 6 | Enforce server-side auth | Required before adding accounts or private APIs. Client state must never be treated as authorization. |
| 7 | Lock record access | Required before adding records. Scope every read and write to the authenticated owner or an explicit role. |
| 8 | Block field tampering | Required before adding mutation APIs. Use allow-listed server DTOs and ignore or reject owner, role, billing, and status fields supplied by clients. |
| 9 | Secure session cookies | Not applicable: the app sets no session cookies. Future session cookies must be `Secure`, `HttpOnly`, and `SameSite=Lax` or stricter, with rotation and short expiry. |
| 10 | Hash passwords | Not applicable: OrbitLine accepts and stores no account passwords. Future passwords must be handled by a mature identity provider or a memory-hard password hash such as Argon2id. |
| 11 | Rate-limit login | There is no login endpoint. The Worker currently limits dynamic requests to 60 requests per minute per Cloudflare client IP; future auth routes need stricter per-account and per-IP limits. |
| 12 | Add bot protection | The current app has no public mutation endpoint. Keep the global request limit, enable Cloudflare bot/WAF controls at deployment, and add Turnstile only with mandatory server-side token validation when public forms or login are introduced. |
| 13 | Parameterize queries | Not applicable: there is no SQL or database query code. All future queries must use bound parameters or a safe query builder. |
| 14 | Validate all input | Implemented for phone numbers, login-token shape/length, search text, recipients, and message text. Server-side validation is still mandatory for any future API. |
| 15 | Escape user content | Implemented through React text rendering; the app does not use raw HTML injection. CSP also blocks object embedding and inline script attributes. |
| 16 | Restrict file uploads | No upload feature exists, and the Worker rejects non-GET/HEAD methods. Any future upload must enforce authentication, type sniffing, size limits, random storage names, and malware scanning. |
| 17 | Trim API responses | Not applicable: there is no application data API. Future responses must return allow-listed public fields rather than database rows. |
| 18 | Add security headers | Implemented in the Worker and static asset rules: CSP, frame denial, MIME sniffing protection, referrer policy, permissions policy, opener isolation, and related headers. |
| 19 | Force HTTPS | Implemented for non-local Worker requests with a permanent HTTPS redirect and one-year HSTS on secure responses. |
| 20 | Scan dependencies | `npm run security:audit` fails on high/critical production advisories, and Dependabot checks npm dependencies weekly. Run the full lint, test, build, and audit suite before release. |

## Release checks

```bash
npm run lint
npm test
npm run security:audit
```

Dependency advisories must be assessed against the production dependency tree,
not hidden by changing the audit threshold. Any accepted advisory needs a
written scope decision and a follow-up issue.

## Known upstream advisories (2026-08-23)

- The production tree reports three moderate findings from `uuid` versions
  bundled by `@telnyx/webrtc`. OrbitLine does not call the affected UUID buffer
  APIs or accept caller-controlled buffers. npm's proposed fix is a breaking
  downgrade from Telnyx WebRTC 2.x to 1.0.9, so the project remains on the
  current 2.27.10 release pending an upstream dependency update.
- The complete development tree reports two high findings because vinext 0.0.50
  pins `image-size` 2.0.2. The vulnerable image parsers are exposed only to the
  trusted repository assets during this project's build; OrbitLine has no file
  upload or untrusted image-processing route. npm's proposed fix is the breaking
  vinext 1.0 beta migration. Track that migration separately and do not process
  untrusted build assets in the meantime.
