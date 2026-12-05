# THE SPACE

Your space for engineering resources, with ORBIT, the engineering guide.

## Files (repository root)
`index.html`, `ORBIT.html`, `orbit-*.js`, `manifest.webmanifest`, `robots.txt`, `_headers`, `vercel.json`, `assets/` (css, js, images), `tests/`, `worker/`, `.github/`, `.gitignore`, `.env.example`, `.nojekyll`, `.well-known/security.txt`, `SECURITY.md`.
If an `orbit-*.js` file is missing, ORBIT.html shows a banner naming it.

## How it connects (OrbitCore event bus)
"Ask ORBIT" / the core / the orb / saying "ORBIT" / holding an open palm emit `orbit:wake` -> deep voice greets with word-by-word text -> the core pulses on every word -> the ORBIT page opens. Voice commands and ORBIT answers emit `orbit:navigate`.

## Controls
- **Neural Voice (home):** say "ORBIT" to wake. Say "open projects", "open academics", "show beginner projects", "open NVIDIA" (opens that resource), "open CSE", "search java", "scroll down/up", "go home", "clear search", "stop". Anything else is searched across all resources on the site.
- **Neural Vision:** open palm 0.4 s = wake, fist = stop speaking, index finger = cursor, two-finger swipe = scroll/sections, pinch = send (ORBIT page).
- **Talk mode (ORBIT page):** hands-free conversation; say "stop" to end.
- **Quiet microphone:** Neural Voice keeps one listening session open and pauses itself after a few silent sessions. The start tone comes from the phone's speech recogniser and cannot be switched off by a web page, so the fewer restarts, the fewer tones.

## Opening intro (orbit-intro.js, assets/intro-earth.webp, assets/intro-clouds.webp)
About 9 s, fully automatic, no Skip button and no sound prompt. One continuous camera move: Earth at night, a push-in through the blue atmosphere, then a break through the cloud layer into sunrise, then "THE SPACE / Resources from the galaxy". Both photos are GPU layers (transform and opacity only) and are preloaded. The cool-breeze sound is synthesised in the browser (no audio file). Browsers only release sound after the visitor's first tap or key press, so the breeze joins in at that moment; an installed home-screen app (see `manifest.webmanifest`) is usually allowed to play at once. Back-button returns and reduced-motion settings skip the long version.

## Palette
Black, white, grey and beige/champagne only; no red anywhere.

## Spatial animation
`orbit-space.js` draws a geodesic wireframe sphere with a star-dot globe (from the sphere reference) inside tilted HUD rings (from the ring reference). Scrolling rotates it, moves it across the screen and scatters it into particles and back, as in the reference video. Cards rise into place as you scroll. Reduced-motion settings get a still version.

## Security (summary; see SECURITY.md)
No secrets, cookies or storage in the site. No inline scripts, styles or event handlers, so the CSP has no `unsafe-inline` or `unsafe-eval`. Answers and search results render with `textContent` only; external links are allow-listed and use `rel="noopener noreferrer"`. `_headers` (Netlify, Cloudflare Pages) and `vercel.json` add HSTS, X-Frame-Options DENY, nosniff, Referrer-Policy, Permissions-Policy and `frame-ancestors 'none'`. GitHub Pages cannot send custom headers, so it relies on the meta CSP; put Cloudflare, Netlify or Vercel in front for the full set.
Run `npm test` (Node 20+) or let GitHub Actions run `.github/workflows/security.yml` (tests, CodeQL, secret scan).

## Optional
- Recorded greeting: upload `greeting.mp3` and set `var GREETING_FILE = "greeting.mp3";` in `orbit-voice.js`.
- Live AI: deploy `worker/orbit-worker.mjs` as a Cloudflare Worker (secret `LLM_API_KEY`, variable `ALLOWED_ORIGIN` = your exact site origin), paste its https URL into `var ORBIT_API = "";` in `orbit-chat.js`, and add that exact URL to `connect-src` in both HTML files, `_headers` and `vercel.json`.
