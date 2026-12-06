<div align="center">

<img src="assets/logo-hero.svg" width="420" alt="Clicau">

# Clicau CRM

**O CRM open source para quem vende landing pages — do primeiro contato ao pagamento.**

[![CI](https://github.com/slolstrix/clicau-crm/actions/workflows/ci.yml/badge.svg)](https://github.com/slolstrix/clicau-crm/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/slolstrix/clicau-crm)](https://github.com/slolstrix/clicau-crm/releases/tag/v1.0.0)
[![License: MIT](https://img.shields.io/badge/License-MIT-2849F0.svg)](https://github.com/slolstrix/clicau-crm/blob/main/LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-24%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES2024-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/pt-BR/docs/Web/JavaScript)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-DFFF8A)](https://github.com/slolstrix/clicau-crm/blob/main/CONTRIBUTING.md)
[![GitHub Repo stars](https://img.shields.io/github/stars/slolstrix/clicau-crm?style=social)](https://github.com/slolstrix/clicau-crm/stargazers)

[⚡ Início rápido](#-início-rápido) •
[🎬 Demonstração](#-demonstração) •
[🔎 Como funciona](#-como-funciona) •
[✨ Recursos](#-o-que-o-clicau-crm-faz-por-você) •
[🤝 Contribuindo](#-contribuindo)

</div>

> **English summary:** Clicau CRM is an open-source CRM for freelancers and
> small agencies selling landing pages: prospecting, contacts, tasks, projects,
> proposals, receivables and draft campaigns. It ships with a demo mode using
> **fictional seed data only** — no real client data is included in this
> repository. WhatsApp sending is blocked by design (drafts only; the API
> answers HTTP 423). License: MIT.

---

## 💡 O que o Clicau CRM faz por você

Você vende landing pages e organiza tudo na cabeça, na planilha ou no
WhatsApp. O Clicau CRM junta tudo em um só lugar — **prospecção, funil,
tarefas, projetos, propostas e recebimentos** — numa interface simples, feita
para quem não é da área de tecnologia.

| Recurso | O que resolve |
|---|---|
| 🔎 **Buscar empresas** | Encontra empresas reais sem site próprio, em dados abertos (Overture Maps + IBGE) — ou seja, quem pode precisar de uma landing page |
| 📇 **Contatos e funil** | Cada empresa vira um contato com etapa, necessidade, valor esperado e próxima ação |
| ✅ **Tarefas e agenda** | Nada se perde: próximas ações e compromissos em um só lugar |
| 📁 **Projetos e propostas** | Acompanha o trabalho do primeiro contato à entrega |
| 💰 **Contas a receber** | Sabe o que já entrou e o que ainda falta receber; cobrança Pix opcional pelo Asaas, com chave guardada só no computador |
| ✉️ **Campanhas em rascunho** | Prepara mensagens para revisar e enviar quando quiser — sem envio automático |
| 🎬 **Demonstração isolada** | Dados fictícios separados da conta, sem abrir WhatsApp nem cobrar no Asaas |

---

## 🖼️ Veja como fica

![Início do Clicau CRM — demonstração com dados fictícios](docs/screenshots/studio-inicio.png)

*Início com próxima ação e funil, usando apenas dados fictícios.*

![Contatos do Clicau CRM — demonstração com dados fictícios](docs/screenshots/studio-funil.png)

*Contatos e etapas do funil na demonstração isolada.*

![Financeiro do Clicau CRM — demonstração com dados fictícios](docs/screenshots/studio-financeiro.png)

*Financeiro com contas e recebidos fictícios; Asaas não conectado na demo.*

![Buscar empresas no Clicau CRM](docs/screenshots/studio-busca.png)

*Busca por nicho e cidade em dados abertos, antes de consultar a fonte.*

---

## 🔎 Como funciona

1. **Buscar empresas** — escolha um nicho (salões, restaurantes, oficinas…) e
   uma cidade brasileira. O CRM consulta empresas reais em dados abertos
   ([Overture Maps Places](https://overturemaps.org) + IBGE) e mostra quem
   ainda não tem site próprio.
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

---

## ⚡ Início rápido

Pré-requisitos: **Node.js 24+**.

```bash
git clone https://github.com/slolstrix/clicau-crm.git
cd clicau-crm
npm ci
npm run data     # baixa o catálogo de municípios do IBGE (5.571 cidades)
npm run build
npm test
npm start
```

Depois abra **http://127.0.0.1:5199/studio** — a prévia local só aceita
`localhost`/`127.0.0.1` e usa SQLite em `.local/crm.sqlite` (ignorado pelo Git).

Para experimentar sem instalar nada além do Node, pule o `npm run data`:
sem o catálogo, a busca por cidade fica vazia até o dataset ser regenerado.

> 🎬 **Quer só ver funcionando?** Abra direto a demonstração:
> **http://127.0.0.1:5199/studio?demo=1**

| Comando | O que faz |
|---|---|
| `npm ci` | Instala as dependências |
| `npm run data` | Baixa/regenera os dados públicos (municípios IBGE) |
| `npm run build` | Gera o Worker e o `dist/` |
| `npm test` | Roda os 56 testes (`node --test`) |
| `npm start` | Sobe a prévia local na porta 5199 |
| `npm run overture` | Regenera o manifesto do Overture Maps |

---

## 🎬 Demonstração

Abra `/studio?demo=1` na prévia local. A demonstração usa **apenas dados
fictícios** (empresas, pessoas e valores marcados como `[DEMO]` em
`src/crm-demo.js`) e armazenamento separado no navegador. **Nenhum dado real
de cliente está incluído neste repositório.**

A demo cobre **5 nichos em 5 cidades** e inclui um **tour guiado de 3 passos**
na primeira abertura. Na demonstração, WhatsApp, importação de dados reais e
cobrança no Asaas ficam desativados. O dicionário PT/EN e o tour traduzido
continuam em `src/i18n.js`; a interface atual do Studio está em pt-BR.

---

## 💬 WhatsApp: envio bloqueado por decisão de produto

O envio de mensagens pelo WhatsApp é **bloqueado por design**: só a preparação
de rascunhos é permitida. O endpoint `/api/whatsapp/*` responde HTTP 423
(`OWNER_DELIVERY_LOCK`) e não existe transporte de envio conectado. Nenhuma
configuração, backup ou variável de ambiente libera o bloqueio. Uma futura
entrega automática exigiria transporte oficial, credenciais protegidas, modelo
aprovado e autorização expressa — nada disso existe nesta versão.

---

## 🔒 Dados e privacidade

- Este repositório **não contém dados reais**: sem lista de prospecção, sem
  contatos reais, sem propostas, recebimentos ou conversas de clientes.
- O número de WhatsApp que aparece no código é um placeholder
  (`+55 19 90000-0000` / `wa.me/5519900000000`). Substitua pelo seu número
  público ao implantar, ou deixe em branco.
- A busca por empresas usa fontes públicas (Overture Maps Places e IBGE).
  O catálogo de municípios (`data/cities.json`, 5.571 municípios do IBGE)
  e a geometria de Campinas estão incluídos e são regeneráveis com
  `npm run data` — ver `DATA_SOURCES.md`. O manifesto do Overture
  (`packages/overture-br/data/overture-files.json`) está fixado na edição
  **2026-11-18.0** (16 arquivos Parquet) e é regenerável com
  `npm run overture`, conforme `docs/SEARCH_FIX.md`.

---

## 🗂️ Estrutura

| Pasta / arquivo | O que é |
|---|---|
| `src/` | Site público, CRM (`studio.*`), módulos `crm-*.js`, `runtime.mjs` (Worker) e `whatsapp-api.mjs` (bloqueio de envio) |
| `packages/overture-br/` | Biblioteca reutilizável de busca por empresas (Overture Maps + IBGE), com testes próprios. O Worker importa a busca dela |
| `scripts/` | `build.mjs` (gera `worker/index.js` e `dist/`), `serve.mjs` (prévia local) e `local-db.mjs` (adaptador SQLite local) |
| `db/schema.ts` + `drizzle/` | Schema Drizzle/SQLite (tabela `crm_workspaces`) |
| `tests/` | Testes com `node --test` |
| `docs/` | Revisão funcional/visual, ferramentas de design, correção da busca e capturas de tela da demonstração (`docs/screenshots/`) |

---

## ✅ Testes

`npm test` roda todos os testes com `node --test` (**56 testes: 48 do CRM e 8
do pacote `overture-br`**). A suíte inclui o bloqueio da API de WhatsApp
(HTTP 423, sem chamadas de rede), os cálculos do CRM, as campanhas em
rascunho e a busca por cidade com dados públicos (`tests/search.test.mjs`,
com fixture fictícia em `data/bbox-search-test.json`). Para regenerar os
datasets públicos antes de rodar os testes em uma cópia nova: `npm run data`.

---

## 📈 Status

**v1.1.0**, atualizada em 2026-12-06 com a interface atual, busca filtrada por
celular, descarte lembrado, ficha de contato renovada, Financeiro com Asaas
opcional e demonstração isolada. Projeto novo, com **1 estrela** e **0
contribuidores externos** até aqui — procurando as primeiras pessoas para
testar e contribuir. As **5 primeiras *good-first-issues* já foram fechadas**,
incluindo a aplicação da marca real da Clicau. Issues e PRs são bem-vindos.

---

## 🤝 Contribuindo

Veja [`CONTRIBUTING.md`](CONTRIBUTING.md). Issues e PRs são bem-vindos — nunca
inclua dados reais de clientes, números de telefone, e-mails ou credenciais
em issues, PRs ou commits. Leia [`SECURITY.md`](SECURITY.md) antes de reportar
uma vulnerabilidade.

---

## 📄 Licença

MIT — ver [`LICENSE`](LICENSE). Copyright (c) 2026 slolstrix.
