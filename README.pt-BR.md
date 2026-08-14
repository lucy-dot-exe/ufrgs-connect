# UFRGS Connect

*[Read in English](./README.md)*

Uma extensão de navegador não-oficial e open-source que permite a um
estudante da UFRGS buscar seus próprios dados acadêmicos (horário, situação
de matrícula, etc.) diretamente dos sistemas da UFRGS, usando o próprio
login, inteiramente dentro do seu navegador.

**Não afiliada nem endossada pela UFRGS.** Suas credenciais nunca são
enviadas para nenhum servidor que operamos — a extensão autentica
diretamente nas páginas da UFRGS, dentro do seu navegador, e nunca transmite
sua senha para nenhum outro lugar. Veja [ARCHITECTURE.md](./ARCHITECTURE.md)
(em inglês) para entender como essa garantia é *aplicada*, não apenas
prometida, ou [PRIVACY.pt-BR.md](./PRIVACY.pt-BR.md) para a política de
privacidade completa.

## Status

Em desenvolvimento inicial. Ainda não funcional.

## Por que isso existe

Projeto complementar ao [Mindles](https://github.com/lucy-dot-exe/ufrgs-helper),
um planejador de matrícula não-oficial da UFRGS. O Mindles só lê páginas
públicas da UFRGS; esta extensão é um projeto separado e deliberadamente
isolado, porque ela lida com uma fronteira de confiança diferente — a sessão
autenticada do próprio estudante — e esse risco não deveria ser misturado
com o app principal.

## Desenvolvimento

Escrita em TypeScript, empacotada com [esbuild](https://esbuild.github.io/).

```sh
npm install
npm run build      # build único -> dist/
npm run watch      # rebuild a cada mudança
npm run typecheck  # tsc --noEmit
```

Para carregar sem empacotar no Chrome: `chrome://extensions` → ative o
"Modo do desenvolvedor" → "Carregar sem compactação" → selecione o
diretório `dist/` (rode `npm run build` antes).

## Licença

MIT — veja [LICENSE](./LICENSE).
