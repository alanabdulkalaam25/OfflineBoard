# Offline Proof

**Status: manual fallback**

Automation could not start an Edge Playwright session reliably in the verified environment. These instructions provide the real server-stopped browser proof and must be observed rather than inferred.

1. Start `python server/serve.py --port 8090 --root app --host 127.0.0.1`.
2. Open `http://127.0.0.1:8090/?test=1` in Edge.
3. Wait for the first load, draw three strokes, and reload to verify IndexedDB persistence.
4. Stop the server with Ctrl+C.
5. Reload the page. Confirm the app shell and existing board render while the server is stopped.
6. Add one new stroke.
7. Reload again while the server remains stopped. Confirm the new stroke persists.
8. Record the timestamp, browser, and screenshots.

The real board screenshot is in `docs/screenshots/whiteboard.png`. Offline reload and server-stopped timestamps have not been claimed as observed until the numbered manual steps are completed.
