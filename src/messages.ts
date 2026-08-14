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

export type ParseResponse =
  | { ok: true; data: CurriculumAnalysis }
  | { ok: false; error: string };

// Sent by external web pages (chrome.runtime.onMessageExternal) — the only
// external-facing request. Read-only: credentials are never accepted here.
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
