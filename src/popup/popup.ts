import { addAllowedOrigin } from "../lib/allowedOrigins";
import { clearCurriculumAnalysis, getCachedCurriculumAnalysis } from "../lib/curriculumCache";
import type { CachedCurriculumAnalysis } from "../lib/curriculumCache";
import { getSavedUsername, saveUsername } from "../lib/savedUsername";
import type { ScrapeProgressMessage, ScrapeRequest, ScrapeResponse } from "../messages";

const form = document.querySelector<HTMLFormElement>("#login-form")!;
const usernameInput = document.querySelector<HTMLInputElement>("#username")!;
const passwordInput = document.querySelector<HTMLInputElement>("#password")!;
const statusEl = document.querySelector<HTMLParagraphElement>("#status")!;

// Set only when this popup window was opened via the external OPEN_LOGIN
// message (background.ts passes it in the URL) -- a successful login here
// auto-approves that origin to read the refreshed data, since the user just
// actively completed a login on its behalf.
const originToApprove = new URLSearchParams(location.search).get("originToApprove");

// Same signal doubles as "am I a standalone window, not the toolbar's
// auto-sized action popup" -- only OPEN_LOGIN opens this page that way.
if (originToApprove !== null) {
  document.body.classList.add("full-window");
}

// --- Loading view --------------------------------------------------

const loadingViewEl = document.querySelector<HTMLDivElement>("#loading-view")!;
const loadingMessageEl = document.querySelector<HTMLParagraphElement>("#loading-message")!;

chrome.runtime.onMessage.addListener((message: ScrapeProgressMessage) => {
  if (message?.type !== "SCRAPE_PROGRESS") return;
  loadingMessageEl.textContent = message.message;
});

// --- Connected view --------------------------------------------------

const connectedViewEl = document.querySelector<HTMLDivElement>("#connected-view")!;
const connectedUserEl = document.querySelector<HTMLParagraphElement>("#connected-user")!;
const connectedTimeEl = document.querySelector<HTMLParagraphElement>("#connected-time")!;
const updateDataButton = document.querySelector<HTMLButtonElement>("#update-data-btn")!;
const clearDataButton = document.querySelector<HTMLButtonElement>("#clear-data-btn")!;

// --- Safety-info view --------------------------------------------------

const safetyViewEl = document.querySelector<HTMLDivElement>("#safety-view")!;
const safetyLinkButton = document.querySelector<HTMLButtonElement>("#safety-link-btn")!;
const safetyBackButton = document.querySelector<HTMLButtonElement>("#safety-back-btn")!;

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

function showConnectedView(cached: CachedCurriculumAnalysis): void {
  connectedUserEl.textContent = cached.data.header["Nome"] ?? "";
  connectedTimeEl.textContent = `Conectado ${formatRelativeTime(cached.fetchedAt)}.`;
  connectedViewEl.hidden = false;
  loadingViewEl.hidden = true;
  safetyViewEl.hidden = true;
  form.hidden = true;
  safetyLinkButton.hidden = true;
}

function showLoginForm(): void {
  connectedViewEl.hidden = true;
  loadingViewEl.hidden = true;
  safetyViewEl.hidden = true;
  form.hidden = false;
  safetyLinkButton.hidden = false;
}

function showSafetyView(): void {
  form.hidden = true;
  safetyLinkButton.hidden = true;
  safetyViewEl.hidden = false;
}

updateDataButton.addEventListener("click", showLoginForm);

clearDataButton.addEventListener("click", async () => {
  await clearCurriculumAnalysis();
  showLoginForm();
});

safetyLinkButton.addEventListener("click", showSafetyView);
safetyBackButton.addEventListener("click", showLoginForm);

getCachedCurriculumAnalysis().then((cached) => {
  if (cached) showConnectedView(cached);
});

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

  statusEl.textContent = "";
  loadingMessageEl.textContent = "Conectando...";
  loadingViewEl.hidden = false;
  form.hidden = true;
  safetyLinkButton.hidden = true;
  passwordInput.value = ""; // never keep the password in the DOM longer than needed

  const response: ScrapeResponse = await chrome.runtime.sendMessage(request);

  if (!response.ok) {
    loadingViewEl.hidden = true;
    form.hidden = false;
    safetyLinkButton.hidden = false;
    statusEl.textContent = `Erro: ${response.error}`;
    return;
  }

  await saveUsername(request.username);

  if (originToApprove) {
    await addAllowedOrigin(originToApprove);
    statusEl.textContent = `${originToApprove} agora pode acessar seus dados.`;
  }

  showConnectedView({ data: response.data, fetchedAt: Date.now() });
});
