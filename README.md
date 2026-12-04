# Clicau CRM

[![CI](https://github.com/slolstrix/clicau-crm/actions/workflows/ci.yml/badge.svg)](https://github.com/slolstrix/clicau-crm/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://github.com/slolstrix/clicau-crm/blob/main/LICENSE)
[![Release](https://img.shields.io/github/v/release/slolstrix/clicau-crm)](https://github.com/slolstrix/clicau-crm/releases/tag/v1.0.0)

CRM open source para freelancers e pequenas agências que vendem landing pages:
prospecção de empresas, contatos, tarefas, projetos, propostas, contas a receber
e campanhas em rascunho — tudo em uma interface simples, pensada para quem não
é da área de tecnologia.

> **English summary:** Clicau CRM is an open-source CRM for freelancers and
> small agencies selling landing pages: prospecting, contacts, tasks, projects,
> proposals, receivables and draft campaigns. It ships with a demo mode using
> **fictional seed data only** — no real client data is included in this
> repository. WhatsApp sending is blocked by design (drafts only; the API
> answers HTTP 423). License: MIT.

## Como funciona

1. **Buscar empresas** — escolha um nicho (salões, restaurantes, oficinas…)
   e uma cidade brasileira. O CRM consulta empresas reais em dados abertos
   ([Overture Maps Places](https://overturemaps.org) + IBGE) e mostra quem
   ainda não tem site próprio — ou seja, quem pode precisar de uma landing page.
2. **Salvar no funil** — as empresas viram contatos no funil, com etapa,
   necessidade, valor esperado e próxima ação.
3. **Abordar sem enviar nada sozinho** — o CRM prepara rascunhos de mensagem
   para você revisar e enviar quando quiser. O envio automático pelo WhatsApp
   é **bloqueado por design** (ver abaixo).
4. **Acompanhar** — projetos, propostas, recebimentos e agenda em um só lugar.

A busca por empresas vive no pacote reutilizável
[`overture-br`](packages/overture-br/) (Overture Maps + IBGE), que pode ser
usado em qualquer projeto Node — ver
[`packages/overture-br/README.md`](packages/overture-br/README.md).

## Demonstração

![Contatos e funil — demonstração com dados fictícios](docs/screenshots/studio-funil.png)

Abra `/studio?demo=1` na prévia local. A demonstração usa apenas dados
fictícios (empresas, pessoas e valores marcados como `[DEMO]` em
`src/crm-demo.js`) e armazenamento separado no navegador. Nenhum dado real de
cliente está incluído neste repositório. A demo cobre 5 nichos em 5 cidades e
inclui um tour guiado de 3 passos na primeira abertura. O Studio tem seletor
de idioma (PT/EN) em Ajustes — os textos da interface estão em
`src/i18n.js`.

![Buscar empresas — salões e barbearias em Campinas/SP, dados do Overture Maps](docs/screenshots/studio-busca-resultados.png)

A busca acima é real: 160 salões e barbearias em Campinas/SP, do Overture
Maps (edição 2026-11-18.0), com 144 sem site cadastrado.

## Como rodar localmente

Pré-requisitos: Node.js 24+.

```bash
git clone https://github.com/slolstrix/clicau-crm.git
cd clicau-crm
npm ci
npm run data     # baixa o catálogo de municípios do IBGE (5.570 cidades)
npm run build
npm test
npm start
```

Depois abra http://127.0.0.1:5199/studio — a prévia local só aceita
`localhost`/`127.0.0.1` e usa SQLite em `.local/crm.sqlite` (ignorado pelo Git).

Para experimentar sem instalar nada além do Node, pule o `npm run data`:
sem o catálogo, a busca por cidade fica vazia até o dataset ser regenerado.
Para abrir direto a demonstração, use
http://127.0.0.1:5199/studio?demo=1.

## WhatsApp: envio bloqueado por decisão de produto

O envio de mensagens pelo WhatsApp é **bloqueado por design**: só a preparação
de rascunhos é permitida. O endpoint `/api/whatsapp/*` responde HTTP 423
(`OWNER_DELIVERY_LOCK`) e não existe transporte de envio conectado. Nenhuma
configuração, backup ou variável de ambiente libera o bloqueio. Uma futura
entrega automática exigiria transporte oficial, credenciais protegidas, modelo
aprovado e autorização expressa — nada disso existe nesta versão.

## Dados e privacidade

- Este repositório **não contém dados reais**: sem lista de prospecção, sem
  contatos reais, sem propostas, recebimentos ou conversas de clientes.
- O número de WhatsApp que aparece no código é um placeholder
  (`+55 19 90000-0000` / `wa.me/5519900000000`). Substitua pelo seu número
  público ao implantar, ou deixe em branco.
- A busca por empresas usa fontes públicas (Overture Maps Places e IBGE).
  O catálogo de municípios (`data/cities.json`, 5.570 municípios do IBGE)
  e a geometria de Campinas estão incluídos e são regeneráveis com
  `npm run data` — ver `DATA_SOURCES.md`. O manifesto do Overture
  (`packages/overture-br/data/overture-files.json`) está fixado na edição
  **2026-11-18.0** (16 arquivos Parquet) e é regenerável com
  `npm run overture`, conforme `docs/SEARCH_FIX.md`.

## Estrutura

- `src/` — site público, CRM (`studio.*`), módulos `crm-*.js`, `runtime.mjs`
  (Worker) e `whatsapp-api.mjs` (bloqueio de envio).
- `packages/overture-br/` — biblioteca reutilizável de busca por empresas
  (Overture Maps + IBGE), com testes próprios. O Worker importa a busca dela.
- `scripts/` — `build.mjs` (gera `worker/index.js` e `dist/`), `serve.mjs`
  (prévia local) e `local-db.mjs` (adaptador SQLite local).
- `db/schema.ts` + `drizzle/` — schema Drizzle/SQLite (tabela `crm_workspaces`).
- `tests/` — testes com `node --test` (ver limitações abaixo).
- `docs/` — revisão funcional/visual, ferramentas de design, correção da busca
  e capturas de tela da demonstração (`docs/screenshots/`).

## Testes

`npm test` roda todos os testes com `node --test` (43 testes: 35 do CRM e 8
do pacote `overture-br`). A suíte inclui o bloqueio da API de WhatsApp
(HTTP 423, sem chamadas de rede), os cálculos do CRM, as campanhas em
rascunho e a busca por cidade com dados públicos (`tests/search.test.mjs`,
com fixture fictícia em `data/bbox-search-test.json`). Para regenerar os
datasets públicos antes de rodar os testes em uma cópia nova: `npm run data`.

## Status

v1.0.0, publicada em 2026-12-04. Projeto novo, com 1 estrela e 0
contribuidores externos até aqui — procurando as primeiras pessoas para
testar e contribuir. As 5 primeiras *good-first-issues* já foram fechadas,
incluindo a aplicação da marca real da Clicau. Issues e PRs são bem-vindos.

## Contribuindo

Veja `CONTRIBUTING.md`. Issues e PRs são bem-vindos — nunca inclua dados
reais de clientes, números de telefone, e-mails ou credenciais em issues,
PRs ou commits. Leia `SECURITY.md` antes de reportar uma vulnerabilidade.

## Licença

MIT — ver `LICENSE`. Copyright (c) 2026 Cauã / slolstrix.
