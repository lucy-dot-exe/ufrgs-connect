// Service worker: owns all communication with UFRGS and the popup. No
// network calls to any third-party origin happen here — see ARCHITECTURE.md.

import { isOriginAllowed } from "./lib/allowedOrigins";
import { clearCurriculumAnalysis, getCachedCurriculumAnalysis, saveCurriculumAnalysis } from "./lib/curriculumCache";
import { login, fetchCurriculumAnalysisHtml } from "./lib/ufrgsClient";
import type {
  ClearDataRequest,
  ClearDataResponse,
  GetDataRequest,
  GetDataResponse,
  OpenLoginRequest,
  OpenLoginResponse,
  ParseRequest,
  ParseResponse,
  RequestAccessRequest,
  RequestAccessResponse,
  ScrapeProgressMessage,
  ScrapeRequest,
  ScrapeResponse,
} from "./messages";

function reportProgress(message: string): void {
  const progress: ScrapeProgressMessage = { type: "SCRAPE_PROGRESS", message };
  // Fire-and-forget: no listener (e.g. the popup already closed) is fine.
  chrome.runtime.sendMessage(progress).catch(() => {});
}

chrome.runtime.onInstalled.addListener(() => {
  console.log("UFRGS Connect installed.");
});

async function ensureOffscreenDocument(): Promise<void> {
  const existing = await chrome.runtime.getContexts({
    contextTypes: [chrome.runtime.ContextType.OFFSCREEN_DOCUMENT],
  });
  if (existing.length > 0) return;

  await chrome.offscreen.createDocument({
    url: "offscreen/offscreen.html",
    reasons: [chrome.offscreen.Reason.DOM_PARSER],
    justification:
      "Parse UFRGS HTML responses with DOMParser, which is unavailable in the service worker.",
  });
}

async function parseCurriculumAnalysisHtml(html: string): Promise<ParseResponse> {
  await ensureOffscreenDocument();
  const request: ParseRequest = { type: "PARSE_CURRICULUM_ANALYSIS", html };
  return chrome.runtime.sendMessage(request);
}

async function scrapeCurriculumAnalysis(username: string, password: string): Promise<ScrapeResponse> {
  try {
    reportProgress("Fazendo login...");
    const loggedIn = await login(username, password);
    if (!loggedIn) {
      return { ok: false, error: "Login failed. Check your credentials." };
    }

    reportProgress("Buscando Análise Curricular...");
    const html = await fetchCurriculumAnalysisHtml();

    reportProgress("Processando dados...");
    const parsed = await parseCurriculumAnalysisHtml(html);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }

    reportProgress("Salvando...");
    await saveCurriculumAnalysis(parsed.data);
    return { ok: true, data: parsed.data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

// Internal messages — from this extension's own popup only (onMessage is not
// reachable by external web pages unless they're also listed in
// externally_connectable, which is handled separately below).
chrome.runtime.onMessage.addListener((message: ScrapeRequest, _sender, sendResponse) => {
  if (message?.type !== "SCRAPE_CURRICULUM_ANALYSIS") return undefined;

  scrapeCurriculumAnalysis(message.username, message.password).then(sendResponse);
  return true; // keep the message channel open for the async sendResponse above
});

// windowId of an already-open consent prompt per origin, so a page spamming
// requests doesn't spawn a new window each time — only in-memory, so a
// service-worker restart just means a duplicate window in the rare case a
// prompt was already open; not a correctness issue.
const pendingConsentWindows = new Map<string, number>();

chrome.windows.onRemoved.addListener((windowId) => {
  for (const [origin, id] of pendingConsentWindows) {
    if (id === windowId) pendingConsentWindows.delete(origin);
  }
});

async function openConsentWindow(origin: string): Promise<void> {
  const existingWindowId = pendingConsentWindows.get(origin);
  if (existingWindowId !== undefined) {
    try {
      await chrome.windows.update(existingWindowId, { focused: true });
      return;
    } catch {
      pendingConsentWindows.delete(origin); // window was already closed
    }
  }

  const url = chrome.runtime.getURL(
    `consent/consent.html?origin=${encodeURIComponent(origin)}`
  );
  const win = await chrome.windows.create({ url, type: "popup", width: 380, height: 220 });
  if (win.id !== undefined) {
    pendingConsentWindows.set(origin, win.id);
  }
}

// windowId of an already-open login popup per requesting origin, same
// dedupe rationale as pendingConsentWindows above.
const pendingLoginWindows = new Map<string, number>();

chrome.windows.onRemoved.addListener((windowId) => {
  for (const [origin, id] of pendingLoginWindows) {
    if (id === windowId) pendingLoginWindows.delete(origin);
  }
});

async function openLoginWindow(origin: string): Promise<void> {
  const existingWindowId = pendingLoginWindows.get(origin);
  if (existingWindowId !== undefined) {
    try {
      await chrome.windows.update(existingWindowId, { focused: true });
      return;
    } catch {
      pendingLoginWindows.delete(origin); // window was already closed
    }
  }

  // Same popup.html the toolbar icon opens, just in a window instead of the
  // action popup (MV3 can't programmatically open the action popup outside
  // a user gesture) and told which origin to auto-approve on success.
  const url = chrome.runtime.getURL(
    `popup/popup.html?originToApprove=${encodeURIComponent(origin)}`
  );
  // Close to the card's natural size (roughly 360x400) plus window chrome
  // overhead, so it doesn't open as a large mostly-empty window -- the
  // "full-window" centering in popup.css covers any remaining slack for
  // taller states (e.g. the safety-info view).
  const win = await chrome.windows.create({ url, type: "popup", width: 380, height: 480 });
  if (win.id !== undefined) {
    pendingLoginWindows.set(origin, win.id);
  }
}

// External messages — from any web page (externally_connectable is
// deliberately *://*/*, see ARCHITECTURE.md). sender.origin is verified by
// Chrome itself, not spoofable by page script, so it's the actual gate:
// GET_CURRICULUM_ANALYSIS and CLEAR_DATA only respond to origins the user
// has explicitly approved; REQUEST_ACCESS and OPEN_LOGIN work for any
// origin since they're the approval/login entry points themselves. None of
// these ever expose credentials or a live login to the page — only
// already-cached data, or a window where the user types their password
// directly into the extension.
chrome.runtime.onMessageExternal.addListener(
  (
    message: GetDataRequest | RequestAccessRequest | OpenLoginRequest | ClearDataRequest,
    sender,
    sendResponse
  ) => {
    const origin = sender.origin;
    if (!origin) return undefined;

    if (message?.type === "GET_CURRICULUM_ANALYSIS") {
      (async () => {
        try {
          if (!(await isOriginAllowed(origin))) {
            const response: GetDataResponse = {
              ok: false,
              error: "Origin not authorized. Call REQUEST_ACCESS or OPEN_LOGIN.",
            };
            sendResponse(response);
            return;
          }

          const cached = await getCachedCurriculumAnalysis();
          if (!cached) {
            const response: GetDataResponse = {
              ok: false,
              error: "No data yet. Open the UFRGS Connect extension and fetch it first.",
            };
            sendResponse(response);
            return;
          }

          const response: GetDataResponse = { ok: true, data: cached.data, fetchedAt: cached.fetchedAt };
          sendResponse(response);
        } catch (err) {
          const response: GetDataResponse = {
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          };
          sendResponse(response);
        }
      })();
      return true; // keep the message channel open for the async sendResponse above
    }

    if (message?.type === "REQUEST_ACCESS") {
      (async () => {
        try {
          if (await isOriginAllowed(origin)) {
            const response: RequestAccessResponse = { ok: true };
            sendResponse(response);
            return;
          }

          await openConsentWindow(origin);
          const response: RequestAccessResponse = { ok: false, pending: true };
          sendResponse(response);
        } catch (err) {
          const response: RequestAccessResponse = {
            ok: false,
            pending: false,
            error: err instanceof Error ? err.message : String(err),
          };
          sendResponse(response);
        }
      })();
      return true; // keep the message channel open for the async sendResponse above
    }

    if (message?.type === "OPEN_LOGIN") {
      (async () => {
        try {
          await openLoginWindow(origin);
          const response: OpenLoginResponse = { ok: true };
          sendResponse(response);
        } catch (err) {
          const response: OpenLoginResponse = {
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          };
          sendResponse(response);
        }
      })();
      return true; // keep the message channel open for the async sendResponse above
    }

    if (message?.type === "CLEAR_DATA") {
      (async () => {
        try {
          if (!(await isOriginAllowed(origin))) {
            const response: ClearDataResponse = {
              ok: false,
              error: "Origin not authorized. Call REQUEST_ACCESS or OPEN_LOGIN.",
            };
            sendResponse(response);
            return;
          }

          await clearCurriculumAnalysis();
          const response: ClearDataResponse = { ok: true };
          sendResponse(response);
        } catch (err) {
          const response: ClearDataResponse = {
            ok: false,
            error: err instanceof Error ? err.message : String(err),
          };
          sendResponse(response);
        }
      })();
      return true; // keep the message channel open for the async sendResponse above
    }

    return undefined;
  }
);
