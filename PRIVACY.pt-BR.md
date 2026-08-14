# Política de Privacidade — UFRGS Connect

*[Read in English](./PRIVACY.md)*

**Última atualização:** 14/08/2026

UFRGS Connect é uma extensão de navegador não-oficial e open-source. Não é
afiliada nem endossada pela UFRGS. Esta página explica exatamente quais
dados a extensão acessa, o que ela armazena, e o que ela nunca faz.

## Suas credenciais da UFRGS nunca são armazenadas ou transmitidas para lugar nenhum

Quando você digita seu usuário e senha da UFRGS no popup da própria
extensão, essa senha é usada uma única vez, em memória, para enviar o
formulário de login real da UFRGS diretamente do seu navegador — a mesma
requisição que seu navegador faria se você digitasse no site da UFRGS
diretamente. Ela nunca é gravada em disco, nunca é enviada para nenhum
servidor que operamos (**não operamos nenhum servidor** — veja abaixo), e é
apagada da página assim que a requisição é enviada.

O código-fonte da extensão é público, então isso não é apenas uma promessa
— veja
[github.com/lucy-dot-exe/ufrgs-connect](https://github.com/lucy-dot-exe/ufrgs-connect),
em especial o [ARCHITECTURE.md](./ARCHITECTURE.md) (em inglês) para ver como
isso é garantido no código, não apenas descrito aqui.

## O que a extensão armazena, localmente, no seu próprio dispositivo

Usando o armazenamento interno do navegador (`chrome.storage.local`, nunca
sincronizado com nenhuma conta ou servidor):

- **Os últimos dados de Análise Curricular buscados** (seu horário,
  créditos e situação de matrícula), para você não precisar fazer login de
  novo toda vez que abrir o popup.
- **Seu usuário** (não sua senha), para não precisar redigitar.
- **Uma lista dos sites externos que você aprovou** a ler esses dados em
  cache (veja "Compartilhamento com outros sites" abaixo).

Nada disso sai do seu dispositivo, exceto conforme descrito na próxima
seção. Limpar os dados da extensão no navegador, ou desinstalá-la, apaga
tudo isso.

## Por que a extensão pede as permissões que pede

- **`cookies`** — necessário para manter a sessão de login com a UFRGS
  enquanto busca seus dados, da mesma forma que seu navegador normalmente
  mantém você logado em qualquer site.
- **`storage`** — para o cache local descrito acima.
- **`offscreen`** — um requisito técnico para interpretar o HTML que a
  UFRGS retorna (o código de fundo da extensão não consegue interpretar
  HTML diretamente; essa permissão permite fazer isso em uma página oculta
  e isolada, ainda inteiramente dentro do seu próprio navegador).
- **Acesso ao host `www1.ufrgs.br`** — a extensão só se comunica com os
  próprios servidores da UFRGS. Ela não faz, e não pode fazer, requisições
  para nenhum outro site em seu nome.

## Compartilhamento com outros sites (só se você permitir)

Algumas ferramentas relacionadas à UFRGS que você usa podem querer ler seus
dados de Análise Curricular já buscados (nunca suas credenciais)
diretamente da extensão, em vez de pedir que você procure manualmente. Isso
só acontece para um site que você aprovou explicitamente — seja
adicionando-o você mesmo pelo popup, ou clicando em "Permitir" em um pedido
de permissão real que a extensão abre, nomeando exatamente o site que está
pedindo. Nenhum site consegue ler seus dados, ou disparar um login, sem essa
aprovação explícita.

Veja [docs/integration.md](./docs/integration.md) (em inglês) no
repositório para os detalhes técnicos exatos do que um site aprovado pode e
não pode fazer.

## Por que esta extensão existe

A UFRGS não oferece uma API oficial para esses dados. Automatizar o login e
ler a página que a UFRGS já mostra para você, inteiramente dentro do seu
próprio navegador, é a única forma de disponibilizar esses dados para
outras ferramentas sem você ter que copiá-los manualmente.

## Dúvidas

Este é um projeto pessoal de um estudante, não de uma empresa. Se tiver
dúvidas, abra uma issue no
[repositório no GitHub](https://github.com/lucy-dot-exe/ufrgs-connect/issues).
