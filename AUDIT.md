# AUDIT — Cópia limpa do Clicau CRM (LOCAL ONLY)

- **Origem:** repositório privado `slolstrix/clicau-crm`, branch `main`,
  commit `1e70ca5da525228bc4e968347b6e8d825b66c9b9`
- **Destino:** `~/workspace/clicau-crm-clean/` — cópia LOCAL, sem histórico Git.
- **Data:** 2026-12-04
- **Status: NÃO PUBLICADO.** Nada foi criado no GitHub, nada foi enviado
  (push), o repositório privado NÃO foi alterado nem tornado público.
- **Atenção:** esta cópia NÃO atende aos critérios do Claude for Open Source
  (0 estrelas/forks, 0 contribuidores externos, 0 dependentes/downloads).
  Abrir o código é apenas o passo 1; a elegibilidade depende de uso real
  posterior. Não publicar antes da revisão go/no-go com o Cauã.

## Verificação final (2026-12-04)

Grep executado na cópia limpa por: IDs de projeto/versão/deployment do
provedor de hospedagem, subdomínio do site privado, endereço de sincronização,
caminhos de usuário do Windows, nome de usuário local, o número real de
WhatsApp do proprietário e nome de arquivo de identidade de hospedagem
— **resultado: zero ocorrências.** (Os padrões exatos foram verificados via
grep antes da redação deste arquivo e novamente após, sem ocorrências.)

Também verificado: nenhum e-mail e nenhum segredo/token/chave de API
(`api_key`, `access_token`, `ghp_`, `sk-…`) no conteúdo copiado.

Checagem de sintaxe: `node --check` passou em todos os 22 arquivos
`.mjs`/`.js` (Node v24.22.1).

Testes rodados sem instalar dependências (`node --test`):
- `tests/crm.test.mjs`, `tests/crm-store.test.mjs`,
  `tests/outreach.test.mjs` — **19 testes, 19 passaram, 0 falharam**,
  incluindo o bloqueio da API de WhatsApp (HTTP 423, sem chamadas de rede).
- Não rodados: `tests/overture.test.mjs` (precisa de `hyparquet`/`fzstd`,
  não instalados) e `tests/search.test.mjs` (precisa do build
  `worker/index.js` + datasets públicos ausentes — ver abaixo).
- `npm run build` **não foi executado** nesta auditoria (precisa do
  `esbuild`, não instalado). O `scripts/build.mjs` foi adaptado, mas o
  build completo ainda precisa ser validado pelo Cauã com `npm ci`.

## Arquivos INCLUÍDOS (52 arquivos, ~307 KB)

### Raiz (novos, criados nesta cópia)
- `README.md` — pt-BR + resumo em EN; demo fictícia; WhatsApp bloqueado.
- `LICENSE` — MIT, Copyright (c) 2026 Cauã / slolstrix.
- `CONTRIBUTING.md`, `SECURITY.md` — regras, incl. nunca incluir dados reais.
- `.env.example` — só placeholders, nenhuma credencial válida.
- `.gitignore` — original ampliado: `worker/index.js`, `.openai/`, `.clicau/`,
  `data/`, `assets/` (ver “Decisões” abaixo).
- `package.json` — reescrito: nome `clicau-crm`, versão `1.0.0`,
  `private: false`, licença MIT. Dependências mantidas
  (`fzstd`, `hyparquet`, `drizzle-orm`, `esbuild`, `drizzle-kit`).
  `package-lock.json` **não incluído** (não foi verificado; gerar com `npm install`).
- `AUDIT.md` — este arquivo.

### Código — `src/` (27 arquivos, incl. 1 novo)
Todos os 26 arquivos originais, mais `src/overture-files.json` (stub, ver
“Patches aplicados”). Inclui `studio.*`, `site.*`, `crm-*.js`, `runtime.mjs`,
`whatsapp-api.mjs` (bloqueio de envio, HTTP 423), `crm-demo.js` (dados
**fictícios** marcados `[DEMO]`) e `kit.*`/`privacidade.html` (número de
WhatsApp substituído por placeholder — ver “Patches”).

### Testes — `tests/` (5 arquivos)
`crm.test.mjs`, `crm-store.test.mjs`, `outreach.test.mjs`,
`overture.test.mjs`, `search.test.mjs`.
Excluídos: `sync.test.mjs`, `setup-auth.test.mjs`,
`setup-initial-sync.test.mjs` (sincronização entre PCs).

### Scripts — `scripts/` (3 arquivos)
- `build.mjs` — adaptado (ver “Patches aplicados”).
- `serve.mjs` — prévia local (só `localhost`/`127.0.0.1`, porta 5199).
- `local-db.mjs` — incluído adicionalmente após varredura: adaptador SQLite
  local (cria `.local/`, aplica migrações `drizzle/*.sql`). Sem ele,
  `serve.mjs` e 2 testes não funcionariam (importam `./local-db.mjs`).
  Verificado limpo: sem IDs, segredos ou dados.

### Schema — `db/schema.ts`, `drizzle.config.ts`, `drizzle/`
`db/schema.ts` (tabela `crm_workspaces`, sem dados),
`drizzle/0000_faulty_roland_deschain.sql`,
`drizzle/meta/0000_snapshot.json`, `drizzle/meta/_journal.json`.

### Documentação — `docs/`, `DESIGN.md`
- `docs/REVISAO-2026-10-22.md` — limpo: só contagens agregadas e testes;
  sem IDs, URLs de ambiente ou dados reais.
- `docs/DESIGN-TOOLS-2026-10-22.md` — mantido com 1 redação (ver “Patches”).
- `docs/SEARCH_FIX.md` — mantido: documenta as fontes públicas (Overture,
  IBGE) e como regenerar o manifesto. Cita `data/verified-campinas-*.json`
  (excluído) apenas como evidência local, sem reproduzir os dados.
- `DESIGN.md` — incluído adicionalmente após varredura: documentação de
  design, sem IDs ou dados.

## Arquivos EXCLUÍDOS (não copiados, nem no histórico desta cópia)

| Item | Motivo |
|---|---|
| `data/` (12 arquivos, incl. `PESQUISA_REAL_CAMPINAS.json`, `verified-campinas-automotiva.json`, `research-snapshots.json`, `cities.json`) | Dados reais de pesquisa/prospecção e dataset de municípios; `data/` está no `.gitignore` desta cópia |
| `db/` — só `schema.ts` foi incluído | O resto do `db/` não existia além do schema; nenhum dado copiado |
| `.local/` | Banco SQLite local (não estava no repo, mas está ignorado) |
| `.clicau/` (`sync.json`) | Configuração de sincronização entre PCs |
| `.openai/` (arquivo de identidade de hospedagem) | Identidade de hospedagem do site privado |
| `docs/conversas/` (2 arquivos) | Histórico de conversas |
| `docs/referencias/` (4 arquivos, incl. vídeo 6,6 MB) | Referências internas, imagens/vídeo de trabalho |
| `docs/PUBLICACAO-2026-10-22.json` | Continha IDs de projeto/versão/deployment e a URL do site privado |
| `docs/SINCRONIZACAO.md` | Sincronização entre PCs / conta de produção |
| `docs/CRM-VERIFICACAO.json` | Registro interno que referencia os dados reais excluídos |
| `CONTEXTO.md`, `AGENTS.md`, `PRODUCT.md`, `LEIA-ME-CRM.md`, `LEIA PRIMEIRO.md`, `CORRECAO-LOGIN.txt`, `CONTINUAR NO OUTRO PC.txt` | Documentos internos com IDs de site/deployment, caminhos de PC e contexto de operação privada |
| Todos os `*.cmd` / `*.vbs` da raiz | Scripts de sincronização/inicialização no Windows |
| `scripts/sync.mjs`, `scripts/*sync*.ps1`, `scripts/setup-*.ps1`, `scripts/configure-sync.ps1`, `scripts/github-auth.ps1`, `scripts/initial-sync.ps1`, `scripts/restart-sync.ps1`, `scripts/run-sync.ps1`, `scripts/start-sync.ps1`, `scripts/audit-sync-history.mjs`, `scripts/export-context.mjs`, `scripts/finalize.mjs`, `scripts/bootstrap.mjs`, `scripts/demos.mjs`, `scripts/diagnose.mjs`, `scripts/package-local.py`, `scripts/probe-*.mjs`, `scripts/qr.py`, `scripts/save-research.mjs`, `scripts/smoke-live.mjs`, `scripts/validate-artifact.mjs`, `scripts/verify-search-fix.mjs`, `scripts/assets.mjs`, `scripts/build.sh` | Scripts de sincronização, empacotamento local, smoke test do site privado ou auxiliares não necessários ao projeto aberto (não foram verificados individualmente; listados aqui como excluídos por categoria) |
| `worker/index.js` (1,7 MB) | Artefato gerado pelo build; rebuildável com `npm run build` |
| `assets/` (~30 arquivos: logos, QR do WhatsApp, contrato PDF, fontes WOFF2, prompts) | Marca/contrato/QR do negócio privado; fontes são referenciadas pelo CSS, então as páginas carregam sem elas até os ativos serem republicados (ver “Revisão manual”) |
| `tools/design-tools.json` | Manifesto de ferramentas do PC de origem |

## Patches aplicados (alterações em relação ao privado)

1. **Telefone do WhatsApp → placeholder.** O número real do proprietário
   (DDD 19) estava fixo em 7 arquivos
   (`src/crm-core.js`, `src/index.html`, `src/kit.html`, `src/kit.js`,
   `src/privacidade.html`, `src/runtime.mjs`, `src/site.js`). Substituído por
   `+55 19 90000-0000` / `wa.me/5519900000000` (padrão fictício). O nome
   “Cauã” foi mantido (é a marca pública). Telefones fictícios de testes
   (`19999999999` etc.) foram mantidos e são claramente fixtures.
2. **`docs/DESIGN-TOOLS-2026-10-22.md`:** caminhos
   caminhos locais do Windows com nome de usuário substituídos por
   `<pasta do usuário>\.codex\...`.
3. **`src/overture.mjs`:** o import do manifesto mudou de
   `../data/overture-files.json` para `./overture-files.json`, e foi criado
   `src/overture-files.json` como stub vazio (`release: ""`, `files: []`).
   A busca real (Overture) fica indisponível até o manifesto público ser
   regenerado a partir do catálogo STAC oficial (ver `docs/SEARCH_FIX.md`).
4. **`scripts/build.mjs`:** reescrito para tolerar ausência de `assets/` e
   de `data/cities.json` (catálogo vazio, com aviso); não embute mais
   `data/research-snapshots.json` (agora sempre `[]`); não copia identidade
   de hospedagem nem cria pasta de publicação.

## O que NÃO foi verificado (limites desta auditoria)

- **Histórico Git do repositório privado:** esta cópia foi montada arquivo a
  arquivo, sem histórico — por isso nenhum segredo antigo pode vazar por
  aqui. Mas o histórico do repo privado NÃO foi auditado; se um dia o repo
  privado for tornado público diretamente (não recomendado), o histórico
  precisaria de varredura própria.
- **Conteúdo dos arquivos excluídos:** `data/`, `docs/conversas/`,
  `docs/referencias/` e `assets/` foram excluídos pela listagem de nomes e
  descrições, sem abrir/baixar o conteúdo de cada arquivo (ex.: o QR do
  WhatsApp e o contrato PDF não foram inspecionados).
- **Build completo (`npm run build`) e `tests/overture.test.mjs` /
  `tests/search.test.mjs`:** não executados por falta de dependências
  instaladas e dos datasets públicos.
- **Licenças de terceiros:** as fontes DM Sans/Manrope (OFL) não foram
  copiadas com `assets/`; se os ativos forem republicados, republicar
  também as licenças correspondentes.

## Atualização — Fase 2 (2026-12-04, validação completa)

Ver `VALIDATION.md` para o registro completo. Resumo:

- `npm ci && npm run build && npm test` validados — inclusive numa
  simulação de clone limpo: **build OK (45 assets, 5.570 municípios,
  777 KB) e 28/28 testes passam** (antes: 22 passam, `search.test.mjs`
  crashava por falta de fixtures).
- Datasets públicos regenerados do IBGE (`data/cities.json`,
  `data/campinas-geometry.json`) + fixture fictícia
  (`data/bbox-search-test.json`) via `scripts/fetch-public-data.mjs`
  (`npm run data`). Fontes em `DATA_SOURCES.md`.
- Fontes OFL vendadas (`assets/dm-sans-latin.woff2`,
  `assets/manrope-latin.woff2`, com `OFL-*.txt`) e demais ativos como
  placeholders neutros via `scripts/generate-placeholders.mjs`
  (`npm run assets`) — nenhum logo/fonte/QR/contrato privado copiado.
- `.gitignore` corrigido: os 3 arquivos públicos de `data/` e `assets/`
  agora são versionados; o resto de `data/` continua ignorado.
- Grep de valores proibidos refeito: **zero ocorrências**. Prévia local
  testada (`/api/health`, `/api/catalog`, `/studio`, `/kit`, fonte e logo:
  todos 200).
- **Status continua: NÃO PUBLICADO.** Go para publicar o código como novo
  repositório público após revisão do Cauã; **não elegível ao Claude for
  Open Source** (0 usuários/dependentes/contribuidores — impacto real
  ainda precisa ser construído).

## Revisão manual pendente (Cauã — antes de qualquer go/no-go)

1. Confirmar o placeholder de WhatsApp: inserir o número público real ou
   deixar em branco (ver `.env.example`).
2. ~~Decidir os ativos da marca~~ — **resolvido na Fase 2:** fontes OFL
   vendadas e demais ativos como placeholders neutros (ver `VALIDATION.md`).
   Resta só decidir se a marca real substitui os placeholders antes ou
   depois da publicação.
3. ~~Dataset público de municípios~~ — **resolvido na Fase 2:** 5.570
   municípios do IBGE em `data/cities.json`, regenerável com `npm run data`.
4. Regenerar o manifesto Overture (`src/overture-files.json`) a partir do
   catálogo STAC oficial, conforme `docs/SEARCH_FIX.md` — **pendente**,
   virou a good-first-issue nº 1 em `VALIDATION.md` (a busca usa a
   alternativa OSM sem ele).
5. ~~Rodar `npm ci && npm run build && npm test`~~ — **resolvido na Fase 2:**
   build OK e 28/28 testes, inclusive em simulação de clone limpo.
6. Revisar `src/crm-demo.js` e os textos do site: confirmar que todos os
   exemplos são fictícios e que não há cliente real citado.
7. Decidir o nome do novo repositório público (sugerido: `clicau-crm`) e
   confirmar a licença MIT — esta cópia ainda NÃO está no GitHub.
