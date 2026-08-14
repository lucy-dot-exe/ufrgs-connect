# Architecture

Design decisions made before writing the scraping/login logic. Keep this
file in sync with reality as the extension evolves.

## Trust boundaries

- **UFRGS pages** (`https://www1.ufrgs.br/*`): the content script
  (`src/content/ufrgs-scraper.js`) runs here to read authenticated pages. It
  must never `fetch()`/`XHR` to any non-`ufrgs.br` origin, and must never
  expose a `window.postMessage` bridge — a compromised or malicious script
  on a UFRGS page should not be able to talk to the extension.
- **Our own frontend origin** (TBD): the only origin ever allowed into
  `manifest.json`'s `externally_connectable.matches`. Currently empty on
  purpose — nothing outside the extension can message it yet. Fill this in
  only when there's a real, specific origin to trust, never a wildcard.
- **Everyone else**: no access, by default-deny.

## Credential handling

- The extension automates login directly against UFRGS's real login page
  inside the user's browser. The password is never persisted to
  `chrome.storage.local`; if session persistence is needed, prefer
  `chrome.storage.session` (memory-only, cleared on browser close) holding a
  session cookie/token, not the raw password.
- MV3's default CSP (no remote code execution, no `eval`) is intentionally
  kept as-is. Do not loosen it to load remote scripts/config — that would
  undermine the "credentials never leave your browser" claim for anyone
  auditing the code.

## Third-party application access

Other apps/services are **not** granted access via extension messaging.
The extension's only job is to authenticate to UFRGS, scrape, and sync data
to the user's account on our backend (not yet built). Third-party access is
brokered entirely by that backend via a standard OAuth2 Authorization Code
flow:

1. Third-party app registers for a `client_id` + redirect URI allowlist.
2. User is sent to a consent screen **we** host (never the requesting app),
   showing exactly which scopes (`schedule:read`, `grades:read`, ...) are
   being requested.
3. On approval, backend issues a scoped, revocable access token.
4. Third-party app calls our REST API with that token; backend checks scope
   per-request.
5. User can review and revoke any grant from a "Connected Apps" page.

This keeps third-party access working even when the extension isn't
installed/running, and keeps revocation in one auditable place.

## Open questions

- Exact UFRGS URLs/selectors for login + the pages we need to scrape.
- Where the backend lives (new service, or an addition to `ufrgs-helper`?).
- Icon set + Chrome Web Store listing copy (Unlisted, not Public, per our
  distribution plan).
