import { addAllowedOrigin } from "../lib/allowedOrigins";

const params = new URLSearchParams(location.search);
const origin = params.get("origin");

const messageEl = document.querySelector<HTMLParagraphElement>("#message")!;
const allowButton = document.querySelector<HTMLButtonElement>("#allow")!;
const denyButton = document.querySelector<HTMLButtonElement>("#deny")!;

if (!origin) {
  messageEl.textContent = "Origem inválida.";
  allowButton.disabled = true;
} else {
  messageEl.textContent =
    `${origin} quer ler seus dados de Análise Curricular (somente leitura, ` +
    "sem acesso à sua senha). Permitir?";
}

allowButton.addEventListener("click", async () => {
  if (!origin) return;
  await addAllowedOrigin(origin);
  window.close();
});

denyButton.addEventListener("click", () => {
  window.close();
});
