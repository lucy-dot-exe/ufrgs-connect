# Privacy Policy — UFRGS Connect

*[Leia em Português](./PRIVACY.pt-BR.md)*

**Last updated:** 2026-08-14

UFRGS Connect is an unofficial, open-source browser extension. It is not
affiliated with or endorsed by UFRGS. This page explains exactly what data
the extension touches, what it stores, and what it never does.

## Your UFRGS credentials are never stored or transmitted anywhere

When you enter your UFRGS username and password in the extension's own
popup, that password is used once, in memory, to submit UFRGS's real login
form directly from your browser — the same request your browser would make
if you typed it into UFRGS's website yourself. It is never written to disk,
never sent to any server we operate (**we don't operate any server** — see
below), and is cleared from the page as soon as the request is sent.

The extension's source code is public, so this isn't just a promise — see
[github.com/lucy-dot-exe/ufrgs-connect](https://github.com/lucy-dot-exe/ufrgs-connect),
in particular [ARCHITECTURE.md](./ARCHITECTURE.md) for how this is enforced
in the code, not just described here.

## What the extension does store, locally, on your own device

Using the browser's built-in extension storage (`chrome.storage.local`,
never synced to any account or server):

- **The last curriculum data you fetched** ("Análise Curricular" — your
  schedule, credits, and enrollment status), so you don't have to log in
  again every time you open the popup.
- **Your username** (not your password), to save you re-typing it.
- **A list of external websites you've approved** to read that cached data
  (see "Sharing with other sites" below).

None of this ever leaves your device except as described in the next
section. Clearing your browser's data for the extension, or uninstalling
it, deletes all of it.

## Why the extension needs the permissions it asks for

- **`cookies`** — needed to maintain the login session with UFRGS while
  fetching your data, the same way your browser normally keeps you logged
  into any website.
- **`storage`** — for the local caching described above.
- **`offscreen`** — a technical requirement to parse the HTML UFRGS returns
  (background extension code can't parse HTML directly; this permission
  lets it do so in a hidden, sandboxed page, still entirely within your own
  browser).
- **Host access to `www1.ufrgs.br`** — the extension only ever talks to
  UFRGS's own servers. It does not, and cannot, make requests to any other
  website on your behalf.

## Sharing with other sites (only if you say so)

Some UFRGS-related tools you use might want to read your already-fetched
curriculum data (never your credentials) directly from the extension,
instead of asking you to look it up manually. This only ever happens for a
website you've explicitly approved — either by adding it yourself from the
popup, or by clicking "Permitir" on a real permission prompt the extension
opens naming the exact site asking. No site can read your data, or trigger
a login, without that explicit approval.

See [docs/integration.md](./docs/integration.md) in the repository for the
exact technical details of what an approved site can and can't do.

## Why this extension exists

UFRGS does not provide an official API for this data. Automating the login
and reading the page UFRGS already shows you, entirely inside your own
browser, is the only way to make this data available to other tools
without you manually copying it out by hand.

## Questions

This is a student side-project, not a company. If you have questions,
please open an issue on the
[GitHub repository](https://github.com/lucy-dot-exe/ufrgs-connect/issues).
