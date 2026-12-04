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

Logos, QR e foto de perfil são a **marca real da Clicau** desde
2026-12-04, recriada a partir do perfil comercial enviado pelo
mantenedor (azul `#2849F0`, lima `#DFFF8A`): `simbolo.svg`,
`logo-horizontal.svg` / `logo-horizontal.png`, `logo-branco.png` e
`perfil-whatsapp.png`. O `qr-whatsapp.png` é um QR real e escaneável
que abre uma conversa no WhatsApp comercial da Clicau (o número só
existe codificado dentro da imagem). As imagens de catálogo e o cartão
continuam sendo blocos de cor neutros, e o PDF de contrato continua
sendo o modelo de 1 página — o contrato real não foi fornecido. Ver
`assets/README.md`.

## O que continua ausente (por decisão)

- **Manifesto Overture** (`packages/overture-br/data/overture-files.json`):
  fixado na edição **2026-11-18.0** do catálogo STAC oficial
  (`https://stac.overturemaps.org/catalog.json`), com 16 arquivos Parquet
  de Places. Regenerável com `npm run overture`
  (`scripts/fetch-overture-manifest.mjs`, que delega ao pacote
  `overture-br` e espelha o manifesto em `src/overture-files.json` por
  compatibilidade); a busca principal usa o Overture quando o manifesto
  existe e o OpenStreetMap/Overpass como alternativa, conforme
  `docs/SEARCH_FIX.md`. A lógica de busca (Overture + IBGE) vive no pacote
  `overture-br` (`packages/overture-br/`) e o Worker a importa dele.
- **Dados reais de prospecção**: nunca entram neste repositório.
