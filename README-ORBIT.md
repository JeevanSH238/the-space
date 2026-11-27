# THE SPACE + ORBIT (Sentinel edition)

## Files to upload to the repository root (all of them, same folder)
`index.html`, `ORBIT.html`, `orbit-core.js`, `orbit-voice.js`, `orbit-neural.js`, `orbit-vision.js`, `orbit-brain.js`, `orbit-chat.js`, `orbit-home.js`
Optional: `orbit-worker.js` (live AI), `README.md`. Delete the old `README-ORBIT-SETUP.txt`.
If a .js file is missing, the page shows a red banner naming it instead of failing silently.

## How everything connects (OrbitCore event bus)
"Ask your engineer guide" / "Ask ORBIT" / the core / the bottom-right orb / saying "ORBIT" / holding an open palm all emit `orbit:wake`
-> sound hum + deep voice greets with word-by-word text (`orbit:speak_start`, `orbit:word_boundary`, `orbit:speak_end`) -> the neural core pulses on every word -> ORBIT page opens.
Gestures emit `orbit:gesture`; voice commands and ORBIT answers emit `orbit:navigate` (open a section or filter the resource search).

## Controls
- Neural Vision (toggle): open palm held 0.4 s = wake, fist = stop speaking, index finger = crimson cursor (hold still ~1 s to click), two fingers swipe = scroll / switch sections, pinch = send (ORBIT page)
- Neural Voice (home): say "ORBIT" to wake, "open projects", "search java"
- Talk mode (ORBIT page): hands-free conversation; pauses while ORBIT speaks, resumes after. Say "stop" to end

## Privacy and security
- Camera frames and hand coordinates are processed in memory on the device and discarded each frame; audio is handled by the browser's speech service. Nothing is stored (no localStorage, sessionStorage or cookies) and the chat is not saved.
- Answers are rendered with safe DOM methods (no raw HTML). A Content-Security-Policy limits scripts and connections.
- Gesture mode loads the MediaPipe library from cdn.jsdelivr.net and its hand model from storage.googleapis.com (internet required).
- Never put an API key in any file.

## Optional recorded greeting voice
Upload `greeting.mp3`, then in `orbit-voice.js` set `var GREETING_FILE = "greeting.mp3";`. Otherwise the phone's own deepest male voice is used (pitch 0.62, rate 1.14).

## Optional live AI
Deploy `orbit-worker.js` as a Cloudflare Worker (secret `ANTHROPIC_API_KEY`, variable `ALLOWED_ORIGIN` = your site URL) and paste its https URL into `var ORBIT_API = "";` in `orbit-chat.js`.
