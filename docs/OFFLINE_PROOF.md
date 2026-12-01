# Offline Proof

**Status: verified in an isolated browser run**

- **Run date:** 2026-12-01
- **Browser:** OpenCode in-app Chromium (not Playwright/Edge)
- **Origin:** `http://127.0.0.1:8094/?test=1`
- **Input method:** browser-evaluated synthetic `PointerEvent`s; this verifies the app's pointer-event pipeline but is not a physical mouse/touch-device test.

## Observed sequence

1. Started the local static server on port 8094 using `python server/serve.py --port 8094 --root app --host 127.0.0.1`.
2. Opened a fresh localhost origin. After the IndexedDB missing-record fix, the empty board initialized as `Untitled board`, reported `Saved locally`, and had 0 strokes.
3. Drew one stroke, waited for autosave, and reloaded while online. The board restored with 1 stroke.
4. Waited for the Service Worker to activate and control the page. Its cache was `offlineboard-v2`.
5. Stopped the server process. Reloaded the page; the app shell loaded from the Service Worker cache, and IndexedDB restored the 1-stroke board.
6. With the server still stopped, dispatched browser `PointerEvent`s to create a second stroke. After the autosave delay, the app reported `Saved locally` and showed 2 strokes.
7. Reloaded again with the server still stopped. The page loaded, the Service Worker remained in control, and both strokes were restored.
8. The recorded browser requests were all for `127.0.0.1:8094`; no third-party request appeared.

Screenshot: [`docs/screenshots/offline.png`](screenshots/offline.png). It was captured after the server was stopped, with both strokes visible.

This is an automated browser-level offline check using synthetic pointer events. A separate manual test with a physical mouse/touch device and Edge/Playwright startup still remains useful; it is not represented as completed here.
