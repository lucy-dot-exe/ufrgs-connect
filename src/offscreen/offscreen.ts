// Offscreen document: the only place in this extension with a real DOM
// (DOMParser, querySelectorAll). The background service worker has neither,
// so it hands HTML strings here to be parsed and structured.

import { parseCurriculumAnalysis } from "../lib/parseCurriculumAnalysis";
import type { ParseRequest, ParseResponse } from "../messages";

chrome.runtime.onMessage.addListener((message: ParseRequest, _sender, sendResponse) => {
  if (message?.type !== "PARSE_CURRICULUM_ANALYSIS") return undefined;

  try {
    const doc = new DOMParser().parseFromString(message.html, "text/html");
    const response: ParseResponse = { ok: true, data: parseCurriculumAnalysis(doc) };
    sendResponse(response);
  } catch (err) {
    const response: ParseResponse = {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
    sendResponse(response);
  }

  return undefined; // handled synchronously, no need to keep the channel open
});
