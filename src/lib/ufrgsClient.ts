// Talks directly to UFRGS's own servers (see ARCHITECTURE.md) — credentials
// and the resulting session cookie never leave the browser's own networking
// stack. No third-party origin is ever contacted from here.

const LOGIN_URL = "https://www1.ufrgs.br/sistemas/portal/login";
const CURRICULUM_ANALYSIS_URL =
  "https://www1.ufrgs.br/intranet/portal/public/index.php?cods=1,1,2,81";

// The portal declares iso-8859-1 in its HTML <meta> tag; fetch's own .text()
// only auto-detects charset from the real Content-Type header, which may be
// absent, so we decode manually to avoid mojibake on accented characters.
async function fetchDecoded(
  url: string,
  init?: RequestInit
): Promise<{ text: string; url: string; ok: boolean }> {
  const res = await fetch(url, init);
  const buffer = await res.arrayBuffer();
  const headerCharset = res.headers
    .get("content-type")
    ?.match(/charset=([^;]+)/i)?.[1];
  const decoder = new TextDecoder(
    headerCharset?.trim().toLowerCase() || "iso-8859-1"
  );
  return { text: decoder.decode(buffer), url: res.url, ok: res.ok };
}

// Assumes ASCII-only credentials: URLSearchParams encodes as UTF-8, while a
// real browser would submit using the page's own iso-8859-1 charset. Fine
// for a numeric matrícula + ASCII password; would need charset-aware
// encoding to support accented passwords.
export async function login(username: string, password: string): Promise<boolean> {
  const { text: loginPageHtml } = await fetchDecoded(LOGIN_URL, {
    credentials: "include",
  });

  // UFRGS appears to serve at least two different login page templates
  // (observed: double-quoted vs single-quoted HTML attributes) — match both.
  const destino = loginPageHtml.match(
    /name=['"]Destino['"]\s+value=['"]([^'"]*)['"]/
  )?.[1];
  if (destino === undefined) {
    throw new Error(
      'Login page structure changed: could not find the "Destino" token.'
    );
  }

  // Field names on the wire (usuario/senha/Destino/...) are UFRGS's own form
  // field names, not ours — kept in Portuguese to match what the server expects.
  const body = new URLSearchParams({
    Destino: destino,
    Origem: "-",
    Var1: "",
    Var2: "",
    usuario: username,
    senha: password,
    login: "",
  });

  const res = await fetch(LOGIN_URL, {
    method: "POST",
    credentials: "include",
    redirect: "follow",
    body,
  });

  // Failed logins re-render the login form at the same URL; success
  // redirects to the portal's "Geral" home. See docs/scraper-notes.
  return res.ok && !res.url.includes("/sistemas/portal/login");
}

export async function fetchCurriculumAnalysisHtml(): Promise<string> {
  const { text } = await fetchDecoded(CURRICULUM_ANALYSIS_URL, {
    credentials: "include",
  });
  return text;
}
