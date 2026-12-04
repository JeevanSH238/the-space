# THE SPACE — security review (2026-12-04)

## Findings in the supplied archive

- `index.html` and `ORBIT.html` used meta CSP declarations that allowed `unsafe-inline`; these are not a substitute for response headers.
- `index.html` used `innerHTML = ''` for clearing search results. Although the assigned value was constant and not an injection payload, it was removed in favour of `replaceChildren()` to eliminate the sink.
- Several inline JavaScript blocks prevented a restrictive `script-src 'self'` policy. They were moved into `site.js`, `site-effects.js`, `site-check.js`, and `orbit-check.js`.
- `orbit-chat.js` contained a frontend API endpoint configuration placeholder. It now calls only same-origin `/api/orbit`; provider credentials belong in the hosting secret store.
- The supplied project had no backend/API proxy, enforceable CORS policy, backend rate limiter, deployment header configuration, login/session system, or automated security tests.
- No obvious provider API key pattern was found in the inspected frontend files. This is not proof that the complete Git history is secret-free; enable GitHub secret scanning and rotate any previously exposed keys.

## Changes made

- Added a Cloudflare Pages Function at `functions/api/orbit.js` with exact-origin validation, JSON/message validation, request-size/message-count limits, no-store responses, provider key read only from server environment, and an optional Cloudflare rate-limit binding.
- Added `_headers` for Cloudflare Pages/Netlify-compatible static header configuration and `vercel.json` for Vercel response headers.
- Added `.gitignore`, `.env.example`, Dependabot configuration, GitHub Actions security workflow, and Node security tests.
- Added CSP with inline JavaScript disallowed. Inline CSS remains allowed for compatibility with the existing UI's inline style attributes; a stricter style policy requires a separate CSS refactor.
- Added the two user-supplied images and replaced the generated cartoon-like procedural intro with a slow photographic cross-dissolve and synthesized breeze ambience. Existing THE SPACE title and homepage tagline are preserved.

## Remaining deployment gates

- GitHub Pages is static-only: it cannot run the included API function, enforce custom response headers, or provide server-side rate limiting. Use Cloudflare Pages or another backend-capable host for the full configuration.
- Set `ALLOWED_ORIGIN` to the exact production origin and add `OPENAI_API_KEY` as an encrypted hosting secret. Provision the `RATE_LIMITER` binding in Cloudflare before launch.
- The current project contains no login or persistent account-data features. Password hashing, secure login cookies, RBAC/IDOR, database injection controls and CSRF tokens are therefore not applicable yet. Add them server-side if authentication or state-changing account features are introduced.
- Audio autoplay is controlled by the browser/OS. The intro attempts automatic playback without showing a prompt, but some browsers will suppress sound until a user gesture; no site can reliably override that restriction.
- Review the third-party CDN/model allowlist in CSP whenever external dependencies change.
