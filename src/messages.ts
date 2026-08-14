// Message shapes passed between popup, background, and the offscreen document.

export interface ScrapeRequest {
  type: "SCRAPE_CURRICULUM_ANALYSIS";
  username: string;
  password: string;
}

export interface ParseRequest {
  type: "PARSE_CURRICULUM_ANALYSIS";
  html: string;
}

export interface Activity {
  code: string;
  name: string;
  credits: number;
  totalHours: number; // "CH Total"
  extensionHours: number; // "CH Extensão"
  courseType: string; // "Caráter": Obrigatória | Eletiva | Alternativa | Adicional
  status: string; // "Situação" text, e.g. "Habilitado"
  statusClass: string; // textoVerde | textoAzul | textoVermelho
}

export interface Stage {
  name: string; // e.g. "Etapa 1"
  activities: Activity[];
}

export interface CreditSummaryRow {
  category: string; // e.g. "Obrigatórios"
  required: string; // "Do Curso"
  obtained: string; // "Obtidos"
  percentage: string; // "Percentual"
}

export interface CurriculumAnalysis {
  header: Record<string, string>;
  creditSummary: CreditSummaryRow[];
  stages: Stage[];
}

export type ScrapeResponse =
  | { ok: true; data: CurriculumAnalysis }
  | { ok: false; error: string };

// Broadcast (not request/response) from background.ts to any open extension
// page while a scrape is in progress, so the popup can show live step-by-step
// status instead of one static "loading" message. There may be no listener
// (e.g. the popup already closed) -- that's fine, it's fire-and-forget.
export interface ScrapeProgressMessage {
  type: "SCRAPE_PROGRESS";
  message: string;
}

export type ParseResponse =
  | { ok: true; data: CurriculumAnalysis }
  | { ok: false; error: string };

// Sent by external web pages (chrome.runtime.onMessageExternal) to read the
// cached data. Read-only: credentials are never accepted here.
export interface GetDataRequest {
  type: "GET_CURRICULUM_ANALYSIS";
}

export type GetDataResponse =
  | { ok: true; data: CurriculumAnalysis; fetchedAt: number }
  | { ok: false; error: string };

// Sent by external web pages to ask the user to approve their origin — the
// site-initiated counterpart to GetDataRequest, similar to how a page
// requests a native browser permission. Never auto-approved: always either
// "already approved" or "a consent window was opened, ask again once the
// user responds."
export interface RequestAccessRequest {
  type: "REQUEST_ACCESS";
}

export type RequestAccessResponse =
  | { ok: true }
  | { ok: false; pending: true }
  | { ok: false; pending: false; error: string };

// Sent by external web pages to ask the user to (re)log in — covers both
// "no data yet, please fetch it" and "data is stale, please reload it".
// Never returns credentials or data itself: it just surfaces the extension's
// own login UI in a window, where the user types their password directly
// into the extension (never into the requesting page). If the resulting
// login succeeds, the requesting origin is auto-approved to read the
// refreshed data via GET_CURRICULUM_ANALYSIS.
export interface OpenLoginRequest {
  type: "OPEN_LOGIN";
}

export type OpenLoginResponse = { ok: true } | { ok: false; error: string };

// Sent by external web pages to wipe the cached curriculum data (the same
// effect as clicking "Limpar dados" in the popup). Only ever affects the
// cache, never the origin's approval -- GET_CURRICULUM_ANALYSIS will start
// failing with "No data yet" afterward, not "Origin not authorized". Gated
// the same way as GET_CURRICULUM_ANALYSIS: only approved origins can call
// it, since an unapproved page has no legitimate reason to touch data it
// can't even read.
export interface ClearDataRequest {
  type: "CLEAR_DATA";
}

export type ClearDataResponse = { ok: true } | { ok: false; error: string };
