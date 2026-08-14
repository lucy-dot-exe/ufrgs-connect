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
