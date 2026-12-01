# Conformance Record

## In-browser tests

The test runner is `tests/run-tests.html`. It covers strokes, history, crypto, storage, and schema validation. A real PASS count was not produced by the available smoke run because Edge headless dump-dom did not emit DOM output in this environment.

## Headless smoke

`scripts/smoke.ps1` uses installed Edge with `--dump-dom`. The attempted run exited without DOM output, so it is not recorded as a pass.

## End-to-end

Playwright was installed, but `tests/e2e_pwa.py` with the installed Edge executable could not complete startup within the run window. This is documented as manual fallback, not an automated pass.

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

## Real screenshot

`docs/screenshots/whiteboard.png` was captured from the application in installed Edge at `http://127.0.0.1:8090/?test=1`.
