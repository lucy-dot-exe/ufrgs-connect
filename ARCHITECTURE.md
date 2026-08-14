# Architecture

Design decisions made before writing the scraping/login logic. Keep this
file in sync with reality as the extension evolves.

## Trust boundaries

- **UFRGS pages** (`https://www1.ufrgs.br/*`): the content script
  (`src/content/ufrgs-scraper.ts`) runs here to read authenticated pages. It
  must never `fetch()`/`XHR` to any non-`ufrgs.br` origin, and must never
  expose a `window.postMessage` bridge — a compromised or malicious script
  on a UFRGS page should not be able to talk to the extension.
- **Approved external sites**: `manifest.json`'s `externally_connectable.matches`
  is `*://*/*` — Chrome has no mechanism to make that allowlist user-editable
  at runtime, so it can't itself be the trust boundary once "any site the
  user approves" is a requirement. The actual gate is in code: every
  `chrome.runtime.onMessageExternal` request is checked against a
  user-managed allowlist (`src/lib/allowedOrigins.ts`, stored in
  `chrome.storage.local`) keyed on `sender.origin` — which Chrome verifies
  itself and a page's own script cannot spoof. Sites are added/removed only
  from the extension's own popup; an external page cannot request or trigger
  approval merely by messaging the extension (avoids a consent-spam/phishing
  vector). See "Third-party application access" below for what an approved
  origin can and can't get.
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

**Current (implemented):** approved origins get read-only access to
already-scraped data, nothing else, via `chrome.runtime.onMessageExternal`:

1. The popup itself scrapes (user enters `usuario`/`senha` there, same as
   always) and caches the parsed result in `chrome.storage.local`
   (`src/lib/curriculumCache.ts`) — not a credential, so this is fine to
   persist locally.
2. A web page on an **approved** origin (see Trust boundaries above) can
   send `{ type: "GET_CURRICULUM_ANALYSIS" }` and receive the cached data
   plus a `fetchedAt` timestamp.
3. An unapproved origin can instead send `{ type: "REQUEST_ACCESS" }`
   (`src/consent/`) — site-initiated, analogous to a page requesting a
   native browser permission (geolocation, notifications). This opens a
   real native popup window naming the exact requesting origin; approval
   only happens on an explicit user click there, never automatically and
   never triggerable without that window appearing. The request that
   triggered it gets an immediate `{ ok: false, pending: true }` rather than
   hanging — the site is expected to retry `GET_CURRICULUM_ANALYSIS` after
   the user responds. `GET_CURRICULUM_ANALYSIS` itself never prompts; it
   only ever silently succeeds or fails, the same way checking
   `Notification.permission` doesn't itself trigger a prompt.
4. Credentials are **never** reachable from `onMessageExternal` — no message
   type accepts a username/password field. A page can send `{ type:
   "OPEN_LOGIN" }` to ask the extension to (re)fetch data, but that only
   opens the extension's own popup UI in a window; the user still types
   their password directly into the extension, never into the requesting
   page. If the resulting login succeeds, the requesting origin is
   auto-approved to read the refreshed data (folds the consent step into
   the same action, since the user already had to actively complete a login
   for that origin).
5. Revocation: the allowlist (`src/lib/allowedOrigins.ts`, `chrome.storage.local`)
   is still the single source of truth for who can read data, but the popup's
   "Sites conectados" management UI (view/add/remove) was removed for now to
   keep the popup focused on login. There is currently no in-UI way for a
   user to revoke a single origin; clearing the extension's storage (or
   reinstalling) is the only way. Restore that UI (or a dedicated options
   page) before shipping this more broadly.

Trade-offs versus a backend-brokered OAuth2 flow (no scopes narrower than
"all cached data", no server-side audit trail, only works while the
extension is installed, access dies with the browser profile): accepted for
now to ship without standing up a backend. If per-scope access
(`schedule:read` vs `grades:read`), access that outlives the extension
install, or a hosted "Connected Apps" management page become necessary, the
OAuth2 design below is the fallback plan — not built, kept here for
reference:

1. Third-party app registers for a `client_id` + redirect URI allowlist.
2. User is sent to a consent screen **we** host (never the requesting app),
   showing exactly which scopes are being requested.
3. On approval, backend issues a scoped, revocable access token.
4. Third-party app calls our REST API with that token; backend checks scope
   per-request; the extension syncs scraped data to that backend instead of
   (or in addition to) caching locally.
5. User can review and revoke any grant from a "Connected Apps" page.

## Open questions

- Exact UFRGS URLs/selectors for login + the pages we need to scrape.
- Where the backend lives (new service, or an addition to `ufrgs-helper`?).
- Icon set + Chrome Web Store listing copy (Unlisted, not Public, per our
  distribution plan).
