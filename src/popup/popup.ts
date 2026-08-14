import { addAllowedOrigin } from "../lib/allowedOrigins";
import { clearCurriculumAnalysis, getCachedCurriculumAnalysis } from "../lib/curriculumCache";
import { getSavedUsername, saveUsername } from "../lib/savedUsername";
import type { ScrapeRequest, ScrapeResponse } from "../messages";

const form = document.querySelector<HTMLFormElement>("#login-form")!;
const usernameInput = document.querySelector<HTMLInputElement>("#username")!;
const passwordInput = document.querySelector<HTMLInputElement>("#password")!;
const statusEl = document.querySelector<HTMLParagraphElement>("#status")!;
const outputEl = document.querySelector<HTMLPreElement>("#output")!;

// Set only when this popup window was opened via the external OPEN_LOGIN
// message (background.ts passes it in the URL) -- a successful login here
// auto-approves that origin to read the refreshed data, since the user just
// actively completed a login on its behalf.
const originToApprove = new URLSearchParams(location.search).get("originToApprove");

// --- Cached-data view --------------------------------------------------

const cachedInfoEl = document.querySelector<HTMLDivElement>("#cached-info")!;
const cachedMessageEl = document.querySelector<HTMLParagraphElement>("#cached-message")!;
const updateDataButton = document.querySelector<HTMLButtonElement>("#update-data-btn")!;
const clearDataButton = document.querySelector<HTMLButtonElement>("#clear-data-btn")!;

function pluralize(count: number, singular: string, plural: string): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

function formatRelativeTime(timestampMs: number): string {
  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestampMs) / 1000));
  if (diffSeconds < 60) return "agora mesmo";

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `há ${pluralize(diffMinutes, "minuto", "minutos")}`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `há ${pluralize(diffHours, "hora", "horas")}`;

  const diffDays = Math.floor(diffHours / 24);
  return `há ${pluralize(diffDays, "dia", "dias")}`;
}

async function showCachedViewIfDataExists(): Promise<void> {
  const cached = await getCachedCurriculumAnalysis();
  if (!cached) return;

  cachedMessageEl.textContent = `Dados buscados ${formatRelativeTime(cached.fetchedAt)}.`;
  cachedInfoEl.hidden = false;
  form.hidden = true;
}

updateDataButton.addEventListener("click", () => {
  cachedInfoEl.hidden = true;
  form.hidden = false;
});

clearDataButton.addEventListener("click", async () => {
  await clearCurriculumAnalysis();
  cachedInfoEl.hidden = true;
  form.hidden = false;
});

showCachedViewIfDataExists();

getSavedUsername().then((saved) => {
  if (saved) usernameInput.value = saved;
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const request: ScrapeRequest = {
    type: "SCRAPE_CURRICULUM_ANALYSIS",
    username: usernameInput.value,
    password: passwordInput.value,
  };

  statusEl.textContent = "Buscando...";
  outputEl.textContent = "";
  passwordInput.value = ""; // never keep the password in the DOM longer than needed

  const response: ScrapeResponse = await chrome.runtime.sendMessage(request);

  if (!response.ok) {
    statusEl.textContent = `Erro: ${response.error}`;
    return;
  }

  await saveUsername(request.username);

  if (originToApprove) {
    await addAllowedOrigin(originToApprove);
    statusEl.textContent = `Pronto. ${originToApprove} agora pode acessar seus dados.`;
  } else {
    statusEl.textContent = "Pronto.";
  }
  outputEl.textContent = JSON.stringify(response.data, null, 2);
});
