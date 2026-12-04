# Clicau CRM

[![CI](https://github.com/slolstrix/clicau-crm/actions/workflows/ci.yml/badge.svg)](https://github.com/slolstrix/clicau-crm/actions/workflows/ci.yml)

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

## Demonstração

Abra `/studio?demo=1` na prévia local. A demonstração usa apenas dados
fictícios (empresas, pessoas e valores marcados como `[DEMO]` em
`src/crm-demo.js`) e armazenamento separado no navegador. Nenhum dado real de
cliente está incluído neste repositório. A demo cobre 5 nichos em 5 cidades e
inclui um tour guiado de 3 passos na primeira abertura. O Studio tem seletor
de idioma (PT/EN) em Ajustes — os textos da interface estão em
`src/i18n.js`.

## Como rodar localmente

Pré-requisitos: Node.js 24+.

```bash
npm ci
npm run build
npm test
npm start
```

Depois abra http://127.0.0.1:5199/studio — a prévia local só aceita
`localhost`/`127.0.0.1` e usa SQLite em `.local/crm.sqlite` (ignorado pelo Git).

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
  (`src/overture-files.json`) está fixado na edição **2026-11-18.0** (16
  arquivos Parquet) e é regenerável com `npm run overture`, conforme
  `docs/SEARCH_FIX.md`.

## Estrutura

- `src/` — site público, CRM (`studio.*`), módulos `crm-*.js`, `runtime.mjs`
  (Worker) e `whatsapp-api.mjs` (bloqueio de envio).
- `scripts/` — `build.mjs` (gera `worker/index.js` e `dist/`), `serve.mjs`
  (prévia local) e `local-db.mjs` (adaptador SQLite local).
- `db/schema.ts` + `drizzle/` — schema Drizzle/SQLite (tabela `crm_workspaces`).
- `tests/` — testes com `node --test` (ver limitações abaixo).
- `docs/` — revisão funcional/visual, ferramentas de design e correção da busca.

## Testes

`npm test` roda todos os testes com `node --test`. A suíte inclui o
bloqueio da API de WhatsApp (HTTP 423, sem chamadas de rede), os cálculos
do CRM, as campanhas em rascunho e a busca por cidade com dados públicos
(`tests/search.test.mjs`, com fixture fictícia em
`data/bbox-search-test.json`). Para regenerar os datasets públicos antes
de rodar os testes em uma cópia nova: `npm run data`.

## Contribuindo

Veja `CONTRIBUTING.md`. Issues e PRs são bem-vindos — nunca inclua dados
reais de clientes, números de telefone, e-mails ou credenciais em issues,
PRs ou commits. Leia `SECURITY.md` antes de reportar uma vulnerabilidade.

## Licença

MIT — ver `LICENSE`. Copyright (c) 2026 Cauã / slolstrix.
