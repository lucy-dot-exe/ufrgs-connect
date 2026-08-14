import { addAllowedOrigin, getAllowedOrigins, removeAllowedOrigin } from "../lib/allowedOrigins";
import { getCachedCurriculumAnalysis } from "../lib/curriculumCache";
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

async function showCachedViewIfDataExists(): Promise<void> {
  const cached = await getCachedCurriculumAnalysis();
  if (!cached) return;

  cachedMessageEl.textContent = `Dados buscados em ${new Date(cached.fetchedAt).toLocaleString("pt-BR")}.`;
  cachedInfoEl.hidden = false;
  form.hidden = true;
}

updateDataButton.addEventListener("click", () => {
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

// --- Connected sites -------------------------------------------------

const toggleSitesButton = document.querySelector<HTMLButtonElement>("#toggle-sites-btn")!;
const sitesSectionEl = document.querySelector<HTMLDivElement>("#sites-section")!;
const addOriginForm = document.querySelector<HTMLFormElement>("#add-origin-form")!;
const originInput = document.querySelector<HTMLInputElement>("#origin-input")!;
const originList = document.querySelector<HTMLUListElement>("#origin-list")!;

toggleSitesButton.addEventListener("click", () => {
  const showing = !sitesSectionEl.hidden;
  sitesSectionEl.hidden = showing;
  toggleSitesButton.textContent = showing ? "Mostrar sites conectados" : "Ocultar sites conectados";
});

function normalizeOrigin(rawValue: string): string | null {
  try {
    return new URL(rawValue).origin;
  } catch {
    return null;
  }
}

async function renderOriginList(): Promise<void> {
  const origins = await getAllowedOrigins();
  originList.replaceChildren(
    ...origins.map((origin) => {
      const li = document.createElement("li");
      li.textContent = `${origin} `;

      const removeButton = document.createElement("button");
      removeButton.textContent = "Remover";
      removeButton.type = "button";
      removeButton.addEventListener("click", async () => {
        await removeAllowedOrigin(origin);
        await renderOriginList();
      });

      li.appendChild(removeButton);
      return li;
    })
  );
}

addOriginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const origin = normalizeOrigin(originInput.value);
  if (!origin) {
    statusEl.textContent = "URL inválida.";
    return;
  }

  await addAllowedOrigin(origin);
  originInput.value = "";
  await renderOriginList();
});

renderOriginList();
