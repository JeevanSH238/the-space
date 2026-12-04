# THE SPACE

THE SPACE is a static engineering-resource site with the ORBIT assistant. This repository preserves the existing site, resources, Orbit modules and page structure while adding a cinematic intro, safer DOM handling, deployment security headers, an optional same-origin AI proxy, and automated security checks.

## Intro experience

The opening now uses the two supplied photographs (`assets/earth-night.jpg` and `assets/cloud-horizon.jpg`) as one continuous slow camera move/cross-dissolve. The title **THE SPACE** and homepage tagline **One space. More possibilities.** remain unchanged. A soft synthesized breeze is attempted automatically. Browsers and operating systems can block audio autoplay; when blocked, the animation still runs silently and does not show a tap/skip prompt. This is a browser policy and cannot be overridden by website code. The intro respects reduced-motion preferences.

## Hosting choices

### GitHub Pages (static-only)

1. Upload the repository contents to the GitHub repository root.
2. Enable **Settings → Pages → Deploy from a branch**, select `main` and `/ (root)`.
3. The static site and built-in ORBIT knowledge work. GitHub Pages does **not** execute `functions/api/orbit.js` and does not support custom response headers from `_headers`; the AI proxy and server-enforced headers therefore require an edge host.

### Recommended: Cloudflare Pages (headers + backend)

1. Import this GitHub repository into Cloudflare Pages.
2. Set framework preset to **None**, build command empty, output directory `/` (or `.` if required by the dashboard).
3. Keep `functions/api/orbit.js` in the repository. Cloudflare Pages automatically deploys it as `/api/orbit`.
4. In Pages → Settings → Environment variables, set `ALLOWED_ORIGIN` to the exact production origin, e.g. `https://your-site.pages.dev` (no trailing slash). Add `OPENAI_API_KEY` as an encrypted **secret**, not a plain variable. Optionally set `OPENAI_MODEL`.
5. Configure the `RATE_LIMITER` binding using the rate-limit definition in `wrangler.toml` (namespace ID must be provisioned for your Cloudflare account). Confirm it is available to the Pages Function before launch.
6. `_headers` applies security response headers on Cloudflare Pages. `wrangler.toml` contains the rate-limit binding example.

### Vercel

`vercel.json` applies the response headers. The included `functions/api/orbit.js` is a Cloudflare Pages Function, not a Vercel function; adapt it to a Vercel Node/Edge function before expecting `/api/orbit` to work there. Do not deploy the Cloudflare function as-is on Vercel.

## Secrets

- Never commit `.env`, `.dev.vars`, provider keys, tokens, or credentials.
- Configure `OPENAI_API_KEY` in the hosting provider's encrypted secret store.
- `.env.example` contains placeholders only. `.gitignore` excludes real environment files.
- If a real key was ever committed, revoke/rotate it immediately; deleting the latest copy does not remove it from Git history.

## Security behavior and limitations

- Frontend API requests use only the same-origin `/api/orbit` route. No provider key is shipped to the browser.
- The API accepts only the exact `ALLOWED_ORIGIN`, validates JSON/message roles/lengths, limits the message count and request size, avoids logging user prompts, and returns no-store JSON. A Cloudflare rate-limit binding is included as a deployment requirement.
- No user login, account system, database, or persistent user-data mutation exists in this codebase. Therefore password hashing, session cookies, RBAC/IDOR controls, database query parameterization, and CSRF tokens are not implemented; they become mandatory if those features are introduced. The current AI endpoint is stateless and uses strict Origin validation.
- `script-src` disallows inline JavaScript; inline styles remain allowed because the existing UI uses extensive inline style attributes and dynamically assigned style properties. For a fully nonce/hash-based strict `style-src`, those styles must first be migrated to external CSS/classes.
- GitHub Pages cannot enforce `_headers`, server-side rate limits, CORS, or secrets. Use Cloudflare Pages or another backend-capable host for enterprise deployment.
- The CSP allows the existing MediaPipe CDN/model hosts required by ORBIT. Review and narrow third-party hosts whenever dependencies change.

## Security checks

Run with Node.js 20+:

```sh
npm run test:security
```

The tests check for committed-looking provider keys, dangerous HTML/JS sinks, required header configuration, disallowed origins, invalid message roles, unsupported methods and missing backend secrets. CI runs these tests and `npm audit` on pushes and pull requests.

## GitHub repository hardening checklist

1. Repository → **Settings → Security → Code security and analysis**: enable Dependabot alerts, Dependabot security updates, secret scanning, and push protection where available.
2. Protect `main`: require pull requests, require the Security checks workflow, dismiss stale approvals, and restrict force pushes/deletions.
3. Review secret-scanning alerts immediately; rotate exposed credentials and remove them from history where appropriate.
4. Keep dependencies and GitHub Actions updated; pin third-party actions to full commit SHAs for a stricter supply-chain policy.
5. Review CSP, CORS allowlist, external scripts and permissions before each production release.
