import type { ScrapeRequest, ScrapeResponse } from "../messages";

const form = document.querySelector<HTMLFormElement>("#login-form")!;
const usernameInput = document.querySelector<HTMLInputElement>("#username")!;
const passwordInput = document.querySelector<HTMLInputElement>("#password")!;
const statusEl = document.querySelector<HTMLParagraphElement>("#status")!;
const outputEl = document.querySelector<HTMLPreElement>("#output")!;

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

  statusEl.textContent = "Pronto.";
  outputEl.textContent = JSON.stringify(response.data, null, 2);
});
