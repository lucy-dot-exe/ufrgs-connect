# UFRGS Connect

*[Leia em Português](./README.pt-BR.md)*

An unofficial, open-source browser extension that lets a UFRGS student fetch
their own academic data (schedule, enrollment status, etc.) from UFRGS's own
systems, using their own login, entirely inside their own browser.

**Not affiliated with or endorsed by UFRGS.** Your credentials are never sent
to any server we operate — the extension authenticates directly against
UFRGS's own pages inside your browser and never transmits your password
anywhere else. See [ARCHITECTURE.md](./ARCHITECTURE.md) for how that
guarantee is enforced, not just promised, or [PRIVACY.md](./PRIVACY.md) for
the full privacy policy.

## Status

Early scaffolding. Not yet functional.

## Why this exists

Companion project to [Mindles](https://github.com/lucy-dot-exe/ufrgs-helper),
an unofficial UFRGS enrollment planner. Mindles only ever reads public UFRGS
pages; this extension is a separate, deliberately isolated project because it
touches a different trust boundary — a student's own authenticated session —
and that risk shouldn't be bundled into the main app.

## Development

Written in TypeScript, bundled with [esbuild](https://esbuild.github.io/).

```sh
npm install
npm run build     # one-off build -> dist/
npm run watch      # rebuild on change
npm run typecheck  # tsc --noEmit
```

Load unpacked in Chrome: `chrome://extensions` → enable Developer mode →
"Load unpacked" → select the `dist/` directory (run `npm run build` first).

## License

MIT — see [LICENSE](./LICENSE).
