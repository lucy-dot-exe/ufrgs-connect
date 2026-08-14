// Service worker: owns all communication with UFRGS and the popup. No
// network calls to any third-party origin happen here — see ARCHITECTURE.md.

import { login, fetchCurriculumAnalysisHtml } from "./lib/ufrgsClient";
import type { ParseRequest, ParseResponse, ScrapeRequest, ScrapeResponse } from "./messages";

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
    const loggedIn = await login(username, password);
    if (!loggedIn) {
      return { ok: false, error: "Login failed. Check your credentials." };
    }

    const html = await fetchCurriculumAnalysisHtml();
    const parsed = await parseCurriculumAnalysisHtml(html);
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }

    return { ok: true, data: parsed.data };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

chrome.runtime.onMessage.addListener((message: ScrapeRequest, _sender, sendResponse) => {
  if (message?.type !== "SCRAPE_CURRICULUM_ANALYSIS") return undefined;

  scrapeCurriculumAnalysis(message.username, message.password).then(sendResponse);
  return true; // keep the message channel open for the async sendResponse above
});
