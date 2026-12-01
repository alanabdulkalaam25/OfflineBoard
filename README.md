# OfflineBoard

An offline-first whiteboard that stores vector strokes locally and exports password-encrypted board files.

![OfflineBoard](docs/screenshots/whiteboard.png)

## Run

From Windows PowerShell:

```powershell
python server/serve.py --port 8090 --root app --host 127.0.0.1
```

Open `http://127.0.0.1:8090`. Do not open `index.html` with `file://`: Service Workers and `crypto.subtle` require a secure context and do not work from a file URL.

## Browser APIs

- **Canvas:** high-DPI rendering uses a DPR-scaled backing store and CSS-pixel drawing. Pointer input supports mouse, touch, and pen; strokes are smoothed with quadratic curves.
- **IndexedDB:** board documents persist in an `offlineboard` database. Autosave is debounced to 600 ms, then flushes on hidden/pagehide.
- **Service Worker:** the app shell uses cache-first navigation with a manual update prompt. The cache name is manually bumped because this project has no build step.
- **WebCrypto:** exports use PBKDF2-HMAC-SHA256 at 600,000 iterations plus AES-256-GCM. The 38-byte header is authenticated additional data.

## Export format

`OBRD` files contain a 38-byte header: `OBRD`, version 1, KDF 1, 600,000 iterations by default, 16-byte salt, and 12-byte IV. The remaining bytes are the AES-GCM ciphertext and 16-byte tag. The header is additional authenticated data. Imports reject PBKDF2 counts outside 600,000–1,000,000 before deriving a key. Plain JSON is available only behind an explicit "unencrypted" action and contains all board content in clear text.

## Evidence

- Unit tests: `tests/run-tests.html`
- Headless script: `scripts/smoke.ps1`
- Optional e2e: `tests/e2e_pwa.py`
- Server-stopped offline run and screenshot: [docs/OFFLINE_PROOF.md](docs/OFFLINE_PROOF.md), [offline screenshot](docs/screenshots/offline.png)
- In-browser test and conformance results: [docs/CONFORMANCE.md](docs/CONFORMANCE.md)

## Design decisions

Boards store vector strokes rather than canvas bitmaps, preserving resolution independence and undo/edit behavior. Plain JavaScript ES modules avoid a build step and can run from a subpath. Because assets are not hashed, the server and SW use `no-cache`; hashed filenames would permit immutable caching. The `http.server` stdlib server is appropriate for a PWA development server, while protocol implementation remains the separate httpd-from-scratch project.

## Limits

Single-user, no sync or collaboration. PBKDF2 is used instead of Argon2id because Argon2 is not in WebCrypto and would require WASM. JavaScript cannot reliably zero memory. Developed on Windows; the original UI screenshot was captured in Edge, while the 24-test browser run and server-stopped offline check used OpenCode's in-app Chromium. Safari was not tested.
