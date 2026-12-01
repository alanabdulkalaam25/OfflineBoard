# Conformance Record

## In-browser tests

`tests/run-tests.html` covers strokes, history, crypto, storage, schema validation, and committed-canvas redraw behavior. In the 2026-12-01 verification run, the OpenCode in-app Chromium browser reported **24/24 PASS**. This is a real browser run, not a Playwright or Edge run.

The regression coverage includes: missing IndexedDB keys resolve to `undefined`; unsupported PBKDF2 counts are rejected before key derivation; a supported-range header change fails AES-GCM authentication; and committed strokes remain visible during an active redraw.

## Headless smoke

`scripts/smoke.ps1` uses installed Edge with `--dump-dom`. The attempted run exited without DOM output, so it is not recorded as a pass.

## End-to-end and offline

Playwright with the installed Edge executable could not complete startup within the original run window; a full Playwright E2E run remains unverified. A separate isolated browser run verified a fresh board, IndexedDB restore, Service Worker control, server-stopped reload, a second saved stroke while the server remained stopped, and a second offline reload. Details and limits are in [`OFFLINE_PROOF.md`](OFFLINE_PROOF.md); the screenshot is [`screenshots/offline.png`](screenshots/offline.png).

The offline run used synthetic `PointerEvent`s from browser evaluation, not physical mouse/touch input. It used the OpenCode in-app Chromium browser, not Edge/Playwright.

## Server headers

Observed with `curl.exe -I`:

- `Server: offlineboard-dev/1.0`
- `Cache-Control: no-cache`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: no-referrer`
- `Permissions-Policy: geolocation=(), camera=(), microphone=(), usb=()`
- `Cross-Origin-Opener-Policy: same-origin`
- `Cross-Origin-Resource-Policy: same-origin`
- CSP: `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`

## Screenshots

- `docs/screenshots/whiteboard.png` is the original Edge capture at `http://127.0.0.1:8090/?test=1`.
- `docs/screenshots/offline.png` is the isolated server-stopped browser capture described above.
