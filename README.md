# THE SPACE

Your space for engineering resources, with ORBIT, the engineering guide.

## Files (all in the repository root)
`index.html`, `ORBIT.html`, `orbit-core.js`, `orbit-voice.js`, `orbit-neural.js`, `orbit-vision.js`, `orbit-brain.js`, `orbit-chat.js`, `orbit-home.js`, `orbit-space.js`, `orbit-intro.js`, `README.md`
Optional: `orbit-worker.js` (live AI). If a `.js` file is missing, ORBIT.html shows a red banner naming it.
Delete the old `README-ORBIT-SETUP.txt` and `README-ORBIT.md` (their content is merged here).

## How it connects (OrbitCore event bus)
"Ask ORBIT" / the core / the orb / saying "ORBIT" / holding an open palm emit `orbit:wake` -> deep voice greets with word-by-word text -> the core pulses on every word -> the ORBIT page opens. Voice commands and ORBIT answers emit `orbit:navigate`.

## Controls
- **Neural Voice (home):** say "ORBIT" to wake. Say "open projects", "open academics", "show beginner projects", "open NVIDIA" (opens that resource), "open CSE", "search java", "scroll down/up", "go home", "clear search", "stop". Anything else is searched across all resources on the site.
- **Neural Vision:** open palm 0.4 s = wake, fist = stop speaking, index finger = cursor, two-finger swipe = scroll/sections, pinch = send (ORBIT page).
- **Talk mode (ORBIT page):** hands-free conversation; say "stop" to end.
- **Quiet microphone:** Neural Voice keeps one listening session open and pauses itself after a few silent sessions. The start tone comes from the phone's speech recogniser and cannot be switched off by a web page, so the fewer restarts, the fewer tones.

## Opening intro (orbit-intro.js)
About 8.5 s of canvas animation (luminous arc and astronaut, ringed gas giant, black-hole vortex), then "THE SPACE / Resources from the galaxy". The soundtrack (jet-style swell, eerie voices, arrival boom) is synthesised in the browser, with no audio files. Phones only allow sound after a tap, so "Tap for sound" shows until the first touch. A small Skip button is included; the intro does not replay when you come back with the Back button, and reduced-motion settings get a short title only.

## Palette
Black, white, grey and beige/champagne only; no red anywhere.

## Spatial animation
`orbit-space.js` draws a geodesic wireframe sphere with a star-dot globe (from the sphere reference) inside tilted HUD rings (from the ring reference). Scrolling rotates it, moves it across the screen and scatters it into particles and back, as in the reference video. Cards rise into place as you scroll. Reduced-motion settings get a still version.

## Privacy and security
Nothing is stored (no localStorage, sessionStorage or cookies); camera frames and audio are not saved or sent by this code. Answers are rendered with safe DOM methods (no raw HTML). A Content-Security-Policy limits scripts and connections. Gesture mode loads MediaPipe from cdn.jsdelivr.net and its hand model from storage.googleapis.com. Never put an API key in any file.

## Optional
- Recorded greeting: upload `greeting.mp3` and set `var GREETING_FILE = "greeting.mp3";` in `orbit-voice.js`.
- Live AI: deploy `orbit-worker.js` as a Cloudflare Worker and paste its https URL into `var ORBIT_API = "";` in `orbit-chat.js`.
