# Fontes de dados e ativos públicos

Gerado em 2026-12-04. Tudo aqui é público ou fictício — nenhum dado real
de cliente, prospecção ou conversa está neste repositório.

## Datasets (`data/`)

| Arquivo | Fonte | Gerado por |
|---|---|---|
| `data/cities.json` | IBGE — API de Localidades v1, `https://servicodados.ibge.gov.br/api/v1/localidades/municipios` (5.570 municípios, transformados para `{id, name, uf}`) | `node scripts/fetch-public-data.mjs` (ou `npm run data`) |
| `data/campinas-geometry.json` | IBGE — API de Malhas v3, município 3509502 (Campinas/SP), `formato=application/vnd.geo+json&qualidade=minima` | `node scripts/fetch-public-data.mjs` |
| `data/bbox-search-test.json` | **Fictício, criado para testes**: 16 salões inventados (`Salão Fictício N [TESTE]`, sites `*.exemplo.com.br`, telefones `+55 19 90000-000N`), posicionados dentro do polígono de Campinas. Formato Overpass. | `node scripts/fetch-public-data.mjs` |

Para regenerar os datasets públicos: `npm run data`. Outros arquivos em
`data/` continuam ignorados pelo Git (ver `.gitignore`) para que nenhum dado
de pesquisa real seja commitado por acidente.

## Fontes (`assets/*.woff2`)

- **DM Sans** (variável, latin) — Copyright 2014 The DM Sans Project Authors,
  licença SIL Open Font License 1.1 (`assets/OFL-DM-Sans.txt`).
- **Manrope** (variável, latin) — Copyright 2019 The Manrope Project Authors,
  licença SIL Open Font License 1.1 (`assets/OFL-Manrope.txt`).
- Arquivos obtidos via pacotes `@fontsource-variable/dm-sans` e
  `@fontsource-variable/manrope` (que republicam as fontes OFL) e vendados
  em `assets/`; os pacotes npm não são dependências do projeto.

## Demais ativos (`assets/`)

Logos, QR, imagens de catálogo e o PDF de contrato são **placeholders
neutros gerados por `node scripts/generate-placeholders.mjs`** (ou
`npm run assets`): blocos de cor da identidade visual, SVGs simples criados
para esta cópia e um PDF de 1 página marcado como modelo. O QR placeholder
**não é escaneável** e não codifica nenhum número. A marca real da Clicau
deve ser republicada pelo mantenedor antes de uso em produção — ver
`assets/README.md`.

## O que continua ausente (por decisão)

- **Manifesto Overture** (`src/overture-files.json`): stub vazio. A busca
  principal usa Overture Maps quando o manifesto existe; sem ele, o Worker
  usa a alternativa OpenStreetMap/Overpass, conforme `docs/SEARCH_FIX.md`.
  Regenerar o manifesto exige ler o catálogo STAC oficial do Overture
  (`https://stac.overturemaps.org/catalog.json`) e os arquivos Parquet de
  Places — trabalho futuro, documentado em `VALIDATION.md`.
- **Dados reais de prospecção**: nunca entram neste repositório.
