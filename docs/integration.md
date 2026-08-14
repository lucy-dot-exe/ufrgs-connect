# Connecting a web app to UFRGS Connect

This is the integration reference for a web app that wants to read a
student's UFRGS Análise Curricular data through the UFRGS Connect browser
extension. It assumes the reader (human or AI) has no other context on this
project.

## How it works, in short

UFRGS Connect logs into UFRGS directly inside the user's browser and caches
the parsed result locally. Your web app never sees the user's UFRGS
credentials and never talks to UFRGS itself — it only exchanges messages
with the extension, and only after the user has explicitly approved your
site's exact origin. See [`ARCHITECTURE.md`](../ARCHITECTURE.md) for the
full trust model if you need it; this document only covers what your app
needs to call.

## Prerequisites

1. **The user has UFRGS Connect installed**, and has scraped at least once
   via the extension's own popup (enters their UFRGS login there — never in
   your app). If they haven't, `GET_CURRICULUM_ANALYSIS` will fail with a
   "no data yet" error (see below) — your app should treat that as "ask the
   user to open the extension and fetch their data first," not as a bug.
   You can trigger that yourself with `OPEN_LOGIN` (see below) rather than
   just telling the user to go find the extension icon.
2. **Your origin is approved.** Your app gets approved by triggering one of
   the two site-initiated flows described below (`REQUEST_ACCESS` or
   `OPEN_LOGIN`) and having the user say yes — there's currently no
   in-popup UI for the user to add an origin manually. A site is identified
   purely by its origin (`scheme://host:port`) — `https://app.example.com`
   and `https://app.example.com:8443` are different origins as far as this
   is concerned.
3. **You have the extension ID.** This is a browser-assigned identifier for
   the extension package, not something UFRGS Connect's code controls. While
   the extension is unpacked/in development, the ID is random per install —
   get it from `chrome://extensions` (enable Developer mode) on the machine
   you're testing with. Once published to the Chrome Web Store it will have
   a permanent ID; ask the extension maintainer for it before that point, as
   it isn't in this repo.

## Talking to the extension

All communication is `chrome.runtime.sendMessage(extensionId, message, callback)`,
called from your web page's own JavaScript (no content script or special
permission needed on your side — this works from any page whose origin has
been approved, via the browser's `externally_connectable` mechanism). There
is no REST API, no server, nothing to deploy on your end for this part.

```js
function sendToExtension(extensionId, message) {
  return new Promise((resolve, reject) => {
    if (!window.chrome?.runtime?.sendMessage) {
      reject(new Error("Not running in a Chromium-based browser, or the extension isn't installed."));
      return;
    }
    chrome.runtime.sendMessage(extensionId, message, (response) => {
      if (chrome.runtime.lastError) {
        // Typically means the extension isn't installed, or this page's
        // origin isn't covered by its externally_connectable rules.
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(response);
    });
  });
}
```

### 1. Requesting access — `REQUEST_ACCESS`

Call this first if you don't already know your origin is approved. It's
site-initiated and analogous to requesting a native browser permission
(geolocation, notifications): the user always has to click "Permitir" in a
real popup window the extension opens — there is no way for your app to
get approved silently or automatically.

Request:

```json
{ "type": "REQUEST_ACCESS" }
```

Response is one of:

```jsonc
{ "ok": true }
// Already approved. You can call GET_CURRICULUM_ANALYSIS right away.

{ "ok": false, "pending": true }
// Not yet approved — a consent window naming your origin was just opened.
// There is no callback/event when the user responds; poll by retrying
// GET_CURRICULUM_ANALYSIS (or REQUEST_ACCESS again) after a delay, or wait
// for the user to tell you they clicked "Permitir".
```

The user can also click "Negar" (deny) or just close the window without
choosing — either way, your origin stays unapproved and every subsequent
`GET_CURRICULUM_ANALYSIS` call keeps failing with "Origin not authorized."
There's no explicit "denied" signal beyond that — treat continued failure
the same whether it's an explicit deny or the user ignoring the prompt.

Suggested pattern for your app:

```js
async function ensureAccess(extensionId) {
  const res = await sendToExtension(extensionId, { type: "REQUEST_ACCESS" });
  if (res.ok) return true;
  // res.pending === true: show your own "waiting for approval in the
  // extension popup" UI, then let the user retry (e.g. a "I've approved
  // it" button that re-calls this function) rather than silently polling
  // forever.
  return false;
}
```

### 2. Reading data — `GET_CURRICULUM_ANALYSIS`

Silent — never opens any UI, never prompts. Only succeeds if your origin is
already approved.

Request:

```json
{ "type": "GET_CURRICULUM_ANALYSIS" }
```

Response:

```jsonc
// Success
{ "ok": true, "data": CurriculumAnalysis, "fetchedAt": 1786701404559 }

// Failure (all of these are `{ ok: false, error: string }`)
// - "Origin not authorized. Call REQUEST_ACCESS or OPEN_LOGIN."
// - "No data yet. Open the UFRGS Connect extension and fetch it first."
```

The second one also fires if the user had data but wiped it with the popup's
"Limpar dados" button — same error either way, so treat "never fetched" and
"cleared it" identically: fall back to `OPEN_LOGIN`.

`fetchedAt` is a `Date.now()`-style epoch-millisecond timestamp from when
the user last scraped via the popup — **not** when your app called this
message. This data can be stale (the user might not have re-scraped in
weeks); show `fetchedAt` to the user or otherwise account for staleness
rather than assuming it's live. If there's no data yet, or it's too stale
for your purposes, use `OPEN_LOGIN` (below) to ask the user to (re)fetch it
— your app still never sees or transmits their credentials either way.

### 3. Requesting a (re)login — `OPEN_LOGIN`

Asks the extension to open its own login UI in a window, so the user can
fetch fresh data. Unlike `REQUEST_ACCESS`, this works for **any** origin,
not just ones already approved — you can call it as your first message if
you know there's no data cached yet, no `REQUEST_ACCESS` round trip needed
first.

Request:

```json
{ "type": "OPEN_LOGIN" }
```

Response:

```jsonc
{ "ok": true }
// A login window was opened (or an already-open one was focused). This
// does NOT mean a login/scrape has happened yet — that only occurs once
// the user actually submits the form in that window. There is no
// callback for when they finish; poll GET_CURRICULUM_ANALYSIS after a
// delay, same pattern as REQUEST_ACCESS's "pending" case.
```

A few things worth knowing before you build UX around this:

- **Your origin does not need to be approved to call this.** The window it
  opens never sends your app anything — the user types their password
  directly into the extension, same as opening the popup manually.
- **A successful login auto-approves your origin.** If the user completes
  the login in that window, your origin is immediately granted read access
  to the resulting data — you don't need to separately call
  `REQUEST_ACCESS` afterward. If the user just closes the window without
  logging in, nothing changes: your origin stays exactly as approved (or
  not) as it was before.
- **The window may not show a login form immediately.** If the user
  already has cached data, it opens to a "Conectado há &lt;relative
  time&gt;" summary (just the fetched item's name, the user's name, and
  when — never the raw data) with "Atualizar dados" and "Limpar dados"
  buttons, not the login form directly. The user has to click "Atualizar
  dados" to reach the login form. Word your own prompt accordingly (e.g.
  "we opened the extension — click 'Atualizar dados' if you want to
  refresh your data") rather than assuming a login form is on screen right
  away.
- **While logging in, the window shows live progress** (login → fetch →
  process → save), not a static spinner. Nothing for your app to hook
  into here — it's purely inside the extension's own UI.
- **Repeated calls don't spawn duplicate windows.** Calling `OPEN_LOGIN`
  again while a window from a previous call is still open just refocuses
  it.

### 4. Clearing data — `CLEAR_DATA`

Wipes the cached curriculum data — the same effect as the user clicking
"Limpar dados" in the popup. Silent, like `GET_CURRICULUM_ANALYSIS`: no UI,
no prompt. Requires your origin to already be approved (unapproved origins
have no legitimate reason to touch data they can't even read).

Request:

```json
{ "type": "CLEAR_DATA" }
```

Response:

```jsonc
{ "ok": true }
// Data cleared. Subsequent GET_CURRICULUM_ANALYSIS calls will fail with
// "No data yet" until someone reconnects via OPEN_LOGIN.

{ "ok": false, "error": "Origin not authorized. Call REQUEST_ACCESS or OPEN_LOGIN." }
```

This only clears the cache — it does **not** revoke your origin's
approval. There's normally little reason for your app to call this itself
(clearing a user's data on their behalf without them asking is a strange
thing to do); it mainly exists so a "disconnect" button in your own UI can
give the user a clean slate without you having to explain the popup's
"Limpar dados" button to them.

## Data shapes

```ts
interface CurriculumAnalysis {
  header: Record<string, string>;
  creditSummary: CreditSummaryRow[];
  stages: Stage[];
}

interface CreditSummaryRow {
  category: string;   // e.g. "Obrigatórios", "Eletivos", "Complementares"
  required: string;   // credits required by the curriculum ("Do Curso")
  obtained: string;   // credits the student has obtained
  percentage: string; // e.g. "66.22%" — a formatted string, not a number
}

interface Stage {
  name: string; // e.g. "Etapa 1" (roughly: semester/curriculum stage)
  activities: Activity[];
}

interface Activity {
  code: string;          // course code, e.g. "INF01202"
  name: string;           // course name, in Portuguese
  credits: number;
  totalHours: number;     // "CH Total"
  extensionHours: number; // "CH Extensão" (extension-activity hours)
  courseType: string;     // "Obrigatória" | "Eletiva" | "Alternativa" | "Adicional"
  status: string;         // e.g. "Habilitado", "Pré-requisito(s) não obtido(s)"
  statusClass: string;    // "textoVerde" | "textoAzul" | "textoVermelho"
}
```

Notes:

- **Field names are English; values are Portuguese**, matching UFRGS's own
  page — `courseType`/`status`/etc. are literal text scraped from the
  portal, not translated or normalized. Build display logic (colors,
  labels) around your own translation of these known Portuguese strings
  rather than assuming the set is exhaustive — UFRGS could introduce a new
  status string we haven't seen.
- **`statusClass` is the reliable signal for status *meaning*** (green /
  blue / red — pass / eligible / blocked), since the exact Portuguese
  wording for a given class isn't guaranteed to be a fixed enum. See
  `docs/scraper-notes/analise-curricular.md` in this repo (gitignored,
  internal — ask the maintainer if you need it) for the reverse-engineering
  notes behind this shape.
- **`header` keys observed so far**: `"Período Atual"`, `"Cartão"`,
  `"Nome"`, `"Currículo"`, `"Período de Ingresso"`. Treat this as a loose
  bag of strings rather than a fixed schema — don't assume all keys are
  always present.
- `credits`, `totalHours`, `extensionHours` are numbers; everything else
  quoted above as `string` is a string, including ones that look numeric
  (`percentage`, `required`, `obtained`) — UFRGS's own page renders these as
  formatted text (e.g. `"66.22%"`), not raw numbers, so we pass them through
  as-is rather than guessing a parse.

## Full example

```js
const EXTENSION_ID = "<fill in from chrome://extensions during dev>";

async function getUfrgsData() {
  const access = await sendToExtension(EXTENSION_ID, { type: "REQUEST_ACCESS" });
  if (!access.ok) {
    // access.pending === true — a consent window just opened.
    throw new Error("Aprove o acesso na janela que a extensão abriu, depois tente novamente.");
  }

  const result = await sendToExtension(EXTENSION_ID, { type: "GET_CURRICULUM_ANALYSIS" });
  if (result.ok) {
    console.log("Last fetched:", new Date(result.fetchedAt));
    return result.data; // CurriculumAnalysis
  }

  // Most likely "No data yet" — ask the extension to open its login UI.
  // (OPEN_LOGIN also covers "Origin not authorized": a successful login
  // there auto-approves this origin too.)
  await sendToExtension(EXTENSION_ID, { type: "OPEN_LOGIN" });
  throw new Error("Faça login na janela que a extensão abriu, depois tente novamente.");
}
```

## Revocation

There is currently no in-popup UI for a user to revoke a single approved
origin (it was removed to keep the popup focused on login — see
`ARCHITECTURE.md`). The only ways access changes today:

- The user clears the extension's storage entirely (or reinstalls it),
  which revokes every approved origin at once, not just yours.
- The user clicks "Limpar dados" in the popup — this only wipes the
  *cached data*, not your origin's approval. Your app stays approved;
  `GET_CURRICULUM_ANALYSIS` will just start failing with "No data yet"
  until someone reconnects (see above) rather than "Origin not
  authorized."

Regardless, don't assume approval is permanent — always handle
`GET_CURRICULUM_ANALYSIS` failing with "Origin not authorized" the same
way you'd handle a site that was never approved (fall back to
`REQUEST_ACCESS`, or `OPEN_LOGIN` if you also want fresh data). If a
revocation UI comes back later, a previously approved origin could stop
working at any time without your app being notified.
