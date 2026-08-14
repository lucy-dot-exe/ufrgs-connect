// Caches the most recent successful scrape (academic data, not a
// credential) so approved external sites can read it without ever touching
// login. See ARCHITECTURE.md.

import type { CurriculumAnalysis } from "../messages";

const STORAGE_KEY = "cachedCurriculumAnalysis";

export interface CachedCurriculumAnalysis {
  data: CurriculumAnalysis;
  fetchedAt: number;
}

export async function saveCurriculumAnalysis(data: CurriculumAnalysis): Promise<void> {
  const entry: CachedCurriculumAnalysis = { data, fetchedAt: Date.now() };
  await chrome.storage.local.set({ [STORAGE_KEY]: entry });
}

export async function getCachedCurriculumAnalysis(): Promise<CachedCurriculumAnalysis | null> {
  const stored = await chrome.storage.local.get(STORAGE_KEY);
  return stored[STORAGE_KEY] ?? null;
}

export async function clearCurriculumAnalysis(): Promise<void> {
  await chrome.storage.local.remove(STORAGE_KEY);
}
