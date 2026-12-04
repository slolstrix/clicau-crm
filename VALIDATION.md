# VALIDATION — Fase 2 (2026-12-04)

Cópia limpa em `~/workspace/clicau-crm-clean/`, a partir do commit privado
`1e70ca5da525228bc4e968347b6e8d825b66c9b9`. **Nada foi publicado, nenhum
repositório GitHub foi criado, nada foi enviado (push), o repositório
privado não foi tocado.**

## Resultados — antes e depois

| Verificação | Antes (Fase 1) | Depois (Fase 2) |
|---|---|---|
| `node --version` | — | v24.22.1 |
| `npm install` / `npm ci` | `package-lock.json` ausente | `npm install` gerou o lockfile; `npm ci` validado numa cópia limpa (ver abaixo) |
| `npm run build` | Não executado; 0 municípios, 23 assets | **OK** — 45 assets, 5.570 municípios, 777 KB (`worker/index.js` + `dist/server/index.js`) |
| `npm test` | 22 passam, 1 arquivo falha (`tests/search.test.mjs` crasha: `ENOENT data/bbox-search-test.json`) | **28 passam, 0 falham** (incl. os 6 testes de busca, fontes WOFF2 e todas as páginas/assets) |
| `node --check` | 22 arquivos `.mjs`/`.js` OK | Todos os arquivos `.mjs`/`.js` de `src/` e `scripts/` OK, incl. os 2 scripts novos |
| Grep por valores proibidos | Zero ocorrências | **Zero ocorrências** (IDs de projeto/versão/deployment, URL do site privado, caminhos `C:\Users`, nome de usuário local, número real de WhatsApp) |
| Prévia local (`npm start`) | Não testada | **OK** — `/api/health` 200, `/api/catalog` 200, `/studio` 200, `/kit` 200, `/assets/dm-sans-latin.woff2` 200, `/assets/simbolo.svg` 200 (teste manual, servidor encerrado depois) |
| Simulação de clone limpo | Não feita | **OK** — cópia sem `node_modules`/`dist`/`worker` + `npm ci && npm run build && npm test`: 28/28 testes passam |

Comandos exatos (todos em `~/workspace/clicau-crm-clean/`):
```bash
node --version            # v24.22.1
npm install               # gerou package-lock.json (45 s, 19 pacotes)
npm run build             # Built Clicau: 45 assets; 5570 municipalities; 777 KB.
npm test                  # 28 pass, 0 fail
node scripts/fetch-public-data.mjs   # npm run data
node scripts/generate-placeholders.mjs  # npm run assets
```

## O que foi corrigido

1. **Dataset de municípios (IBGE, real, com fonte).**
   Novo `scripts/fetch-public-data.mjs` (`npm run data`) busca a lista
   oficial do IBGE (`https://servicodados.ibge.gov.br/api/v1/localidades/municipios`),
   transforma para `{id, name, uf}` e grava `data/cities.json` — **5.570
   municípios**, incluindo Mococa/SP (3530508) e Curitiba/PR. Também busca
   a geometria de Campinas/SP (3509502) via API de Malhas v3 e grava
   `data/campinas-geometry.json`. Nenhum dado de cidade foi inventado.
   Fontes e datas em `DATA_SOURCES.md`.
2. **Fixture de teste fictícia.** `data/bbox-search-test.json` foi gerado
   pelo mesmo script: 16 salões inventados (`Salão Fictício N [TESTE]`,
   sites `*.exemplo.com.br`, telefones `+55 19 90000-000N`), todos com
   coordenadas **dentro do polígono real de Campinas** (verificado com
   point-in-polygon no próprio script). É só para `tests/search.test.mjs`.
3. **Fontes OFL.** `assets/dm-sans-latin.woff2` (37 KB) e
   `assets/manrope-latin.woff2` (25 KB), variáveis latin, vindas dos
   pacotes `@fontsource-variable/dm-sans` e `@fontsource-variable/manrope`
   (instalados com `--no-save` e removidos depois — não são dependências).
   Licenças SIL OFL 1.1 copiadas para `assets/OFL-DM-Sans.txt` e
   `assets/OFL-Manrope.txt`. O teste de fontes confirma bytes idênticos
   (`wOF2`) e `Content-Type: font/woff2`.
4. **Ativos placeholder neutros.** Novo `scripts/generate-placeholders.mjs`
   (`npm run assets`) gera: 2 SVGs próprios (`simbolo.svg`,
   `logo-horizontal.svg`), 7 PNGs de cor sólida, 1 PDF de 1 página marcado
   como modelo, 6 `.md` (guias/prompts modelo) e `assets/funil-mensagens.json`
   (6 modelos genéricos de mensagem com `[empresa]`/`[cidade]`/`[servico]`).
   O `qr-whatsapp.png` é só um padrão quadriculado — **não é um QR
   escaneável** e não codifica número algum. Nenhum logo/fonte/QR/contrato
   do repositório privado foi copiado. Detalhes em `assets/README.md`.
5. **`.gitignore` corrigido.** Antes, `data/` e `assets/` eram ignorados —
   um clone limpo não teria nem o catálogo nem as fontes, e o build/teste
   falhariam. Agora: `data/*` ignorado, **exceto** os 3 arquivos públicos
   (`cities.json`, `campinas-geometry.json`, `bbox-search-test.json`); e
   `assets/` passou a ser versionado. `worker/`, `dist/`, `node_modules/`
   e `.local/` continuam ignorados (artefatos gerados).
6. **`package.json`.** Scripts novos `data` e `assets`; resto inalterado
   (`clicau-crm` 1.0.0, `private: false`, MIT).
7. **Documentação atualizada.** `README.md` (seção de testes e dados),
   `DATA_SOURCES.md` (novo) e `assets/README.md` (novo). O bloqueio de
   WhatsApp foi preservado: `whatsapp-api.mjs` continua respondendo HTTP
   423 e o teste correspondente passa; o número de contato continua o
   placeholder `+55 19 90000-0000` / `wa.me/5519900000000` (8 ocorrências,
   todas placeholder).

## Atualização — 2026-12-04: manifesto Overture regenerado (issue #1)

- `src/overture-files.json` agora está fixado na edição **2026-11-18.0**
  (16 arquivos Parquet, 12,0 GB), gerado por
  `scripts/fetch-overture-manifest.mjs` (`npm run overture`) a partir do
  catálogo STAC oficial. Validação ao vivo: busca por salões/barbearias em
  Campinas/SP retornou 535 registros via Overture. `docs/SEARCH_FIX.md`,
  `README.md` e `DATA_SOURCES.md` atualizados; teste de forma do manifesto
  adicionado a `tests/overture.test.mjs`.

## O que permanece (não resolvido nesta fase)

- **Manifesto Overture vazio** (`src/overture-files.json`, stub). A busca
  principal (Overture Maps Places) fica indisponível; o Worker usa a
  alternativa OpenStreetMap/Overpass, que é o comportamento documentado em
  `docs/SEARCH_FIX.md`. Regenerar o manifesto exige o catálogo STAC oficial
  do Overture e leitura de arquivos Parquet — é a good-first-issue nº 1.
- **Marca placeholder.** Logos, QR e contrato são neutros. A marca real da
  Clicau deve ser republicada pelo Cauã antes de uso em produção.
- **Artefatos gerados localmente** (`worker/index.js`, `dist/`,
  `node_modules/`) existem nesta cópia, mas são ignorados pelo Git e
  regenerados por `npm run build` / `npm ci`.
- **Sem usuários, estrelas, forks, dependentes ou contribuidores.** O
  repositório ainda não existe publicamente. Isso é esperado: abrir o
  código é só o passo 1.

## Go / No-Go para publicar

- **GO (código):** a cópia limpa compila, todos os 28 testes passam, a
  prévia local funciona, o grep de valores proibidos está zerado e um
  clone limpo reproduz tudo com `npm ci && npm run build && npm test`.
  Pode ser publicada como **novo repositório público** (histórico novo,
  só esta cópia) após a revisão final do Cauã.
- **NO-GO (elegibilidade Claude for Open Source):** publicar **não**
  torna o projeto elegível. Os critérios exigem impacto real e verificável
  — 500+ repositórios dependentes, 200 mil downloads/mês, 100+ PRs aceitos
  em projetos de terceiros, 20+ contribuidores externos ou OpenSSF ≥ 0.4.
  Hoje: 0 em todos. Isso só muda com uso real, divulgação e contribuidores
  ao longo de semanas/meses, e não pode ser fabricado.

## Próximos passos — publicar (NÃO executados)

Pré-requisito: revisão final do Cauã (`AUDIT.md` + este arquivo) e a
confirmação do nome público `clicau-crm` e da licença MIT (já aceitos em
princípio).

```bash
# 1. Criar o repositório público vazio (a partir da conta slolstrix)
gh repo create slolstrix/clicau-crm --public \
  --description "CRM open source para freelancers e pequenas agências que vendem landing pages" \
  --disable-wiki

# 2. Nesta cópia (~/workspace/clicau-crm-clean/), iniciar o histórico NOVO
git init -b main
git add .
git status        # conferir: sem node_modules, .local, dist, worker, data/ extra
git commit -m "Publicação inicial: Clicau CRM 1.0.0 (MIT)"
git remote add origin https://github.com/slolstrix/clicau-crm.git
git push -u origin main

# 3. Primeira release
git tag v1.0.0
git push origin v1.0.0
gh release create v1.0.0 --title "Clicau CRM 1.0.0" \
  --notes "Primeira versão pública: CRM para vender landing pages, com demo fictícia, busca por cidade (IBGE) e WhatsApp bloqueado por design."

# 4. Depois de publicar: abrir as good-first-issues abaixo e divulgar
#    (README, comunidades de freelancers/agências, dev.to etc.)
```

Nunca: tornar o repositório privado `slolstrix/clicau-crm` público
diretamente (o histórico antigo contém dados/IDs internos), nem enviar
(`push`) nada desta cópia para o repositório privado.

## Good-first-issues para abrir após publicar

1. **Regenerar o manifesto Overture a partir do catálogo STAC oficial.**
   Ler `https://stac.overturemaps.org/catalog.json`, fixar a edição mais
   recente de Places, gerar `src/overture-files.json` com os arquivos
   Parquet (URL + tamanho) e validar com `npm test`. Critério de aceite:
   busca por cidade usando a fonte Overture retorna resultados e o
   `docs/SEARCH_FIX.md` registra a edição usada.
2. **Adicionar CI no GitHub Actions.**
   Workflow em `.github/workflows/ci.yml`: `npm ci`, `npm run build`,
   `npm test` em Node 24 a cada push/PR. Critério: badge verde no README
   e PRs bloqueados quando um teste falha.
3. **Substituir os ativos placeholder pela marca real da Clicau.**
   Republicar `simbolo.svg`, `logo-horizontal.*`, `perfil-whatsapp.png`,
   `qr-whatsapp.png` (QR real do número público) e o contrato, atualizando
   `assets/README.md` e `DATA_SOURCES.md`. Critério: páginas `/`, `/kit`
   e `/studio` exibem a marca real e todos os testes continuam verdes.
4. **Expandir a demonstração (`/studio?demo=1`).**
   Adicionar fichas fictícias de outros nichos/cidades e um tour guiado
   de 3 passos na primeira abertura. Critério: demo cobre pelo menos 5
   niches e nenhum dado real é usado (todos os exemplos marcados `[DEMO]`).
5. **Internacionalizar os textos do Studio (pt-BR → en).**
   Extrair as strings fixas de `src/studio.js`/`src/crm-*.js` para um
   dicionário `pt`/`en` com seletor de idioma, sem mudar comportamento.
   Critério: trocar o idioma não quebra nenhum teste e a demo funciona
   nos dois idiomas.
