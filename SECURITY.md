# Security

## Threat model

The encrypted export protects a board file at rest if it is copied or emailed. It does not protect against a compromised device, malicious browser extension, or script running in the app origin.

## Primary control

CSP is the crypto defense. Script execution in the app origin would expose typed passwords and plaintext boards. The server sends `script-src 'self'` with no inline or eval allowance, and the app avoids user-controlled `innerHTML`.

## Cryptography

Each export uses a 16-byte random salt, PBKDF2-HMAC-SHA256 with 600,000 iterations, and AES-256-GCM with a fresh 12-byte IV. GCM provides confidentiality and authenticity. A 128-bit tag is included. The 38-byte header is used as additional authenticated data, binding the magic, version, KDF, iteration count, salt, and IV. Imports accept only iteration counts from 600,000 to 1,000,000 and reject values outside that range before PBKDF2 runs, bounding attacker-controlled work. A supported-range header change or ciphertext modification fails authentication.

An IV must never be reused with the same AES-GCM key. Random 12-byte IVs are generated with `crypto.getRandomValues` for every export. PBKDF2 at 600k iterations is the stdlib-only defensible choice in this WebCrypto app. Argon2id is stronger against GPU/ASIC attacks but needs WASM and additional supply-chain dependencies.

Password or key material is not persisted. JS strings and key objects cannot be reliably zeroed from JavaScript; references are kept short-lived, but garbage collection and memory wiping are not guaranteed.

## Import hardening

Imports are limited to 25 MB and must start with `OBRD` or JSON `{`. Board schemas are validated for size, stroke count, point count, finite numeric values, and bounds before a new board id is assigned. No encrypted import can overwrite an existing board.

## What is not protected

Password strength is still a critical assumption: 12 characters is a minimum, not a guarantee. File size and metadata may leak. The format has no forward secrecy or key rotation. It is not an audited secure messenger or authentication system.

## Service Worker

A Service Worker is persistent executable code in the app origin. Registration is same-origin and scoped to `./`. Updates require an explicit reload action; unconditional `skipWaiting()` is avoided because it can mix old pages with new assets.
