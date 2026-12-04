# Correção da busca — 18/10/2026

## Falha observada

A pesquisa de estética automotiva em Campinas retornava HTTP 503. Os registros do serviço mostraram HTTP 502 em overpass-api.de e HTTP 500 no servidor alternativo Private.coffee. Não era uma pesquisa concluída sem empresas.

## Correção

A fonte principal agora é Overture Maps Places, lida diretamente nos arquivos públicos AWS S3. O índice de arquivos está fixado na edição **2026-11-18.0** (a mais recente do catálogo oficial em 04/12/2026), com 16 arquivos Parquet (12,0 GB no total). O manifesto `src/overture-files.json` é regenerado por `npm run overture` (script `scripts/fetch-overture-manifest.mjs`), que lê o catálogo STAC oficial e extrai URL, tamanho e bbox de cada arquivo. Validação em 04/12/2026: busca real por salões/barbearias em Campinas/SP retornou 535 registros (limitada pelo teto da consulta) a partir dos arquivos Parquet, sem baixar nenhum arquivo inteiro. A leitura usa estatísticas espaciais e trechos HTTP Range; nunca baixa o arquivo global inteiro. Somente negócios da categoria escolhida e dentro da geometria municipal são mantidos. Registros com confiança abaixo de 0,5 ou marcados como permanentemente fechados são excluídos. Esse filtro não substitui a conferência do cadastro no Maps.

A consulta é limitada a 160 empresas e a 12 grupos espaciais por pesquisa, processados sequencialmente. A lista é marcada como parcial ao atingir algum limite. A edição fixada pode ser atualizada regenerando `src/overture-files.json` a partir do catálogo STAC oficial com `npm run overture`; não se afirma que os dados são atualizados em tempo real.


- Overpass preservado somente como alternativa: serviço global VK Maps, listado como disponível para uso em qualquer projeto. Private.coffee permanece como alternativa para falhas temporárias, com pausa após erro. Rejeições de acesso ou limite não são contornadas por tentativas em outros servidores.
- Retirada a dependência de FOSSGIS. A política atual desse operador desencoraja o uso comercial e a dependência por plataformas de publicação rápida.
- Respostas reais são armazenadas por município e nicho por até sete dias. Durante uma hora são reaproveitadas; depois disso há uma nova tentativa. Falhas permitem mostrar a pesquisa anterior com aviso e data originais. O cache do serviço depende da disponibilidade da Cache API; o navegador guarda até 24 pesquisas como proteção adicional.
- O funil e as propostas continuam nas chaves originais. O cache de pesquisas é separado e não substitui os contatos do usuário.
- Na ausência de resultado anterior, falha aparece como falha, com acesso direto à pesquisa equivalente no Maps. Contadores não mostram zero e empresas de outra consulta não permanecem sob o novo título.
- Limites: cobertura de dados aberta variável, até 160 objetos por consulta e nenhum SLA dos serviços públicos. “Site não cadastrado” continua sendo um indício para conferência, não prova de ausência de site.

## Fontes verificadas

- [Overture Places](https://docs.overturemaps.org/guides/places/) e [arquivos públicos](https://docs.overturemaps.org/getting-data/cloud-sources/).
- [Catálogo oficial de edições](https://stac.overturemaps.org/catalog.json).
- [Licenças e atribuição Overture](https://docs.overturemaps.org/attribution/).
- [Leitor Hyparquet](https://github.com/hyparam/hyparquet), usado com fzstd, ambos sob licença MIT.

- [Operadores e políticas de uso do Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances), consultado em 18/10/2026.
- [VK Maps Overpass](https://maps.mail.ru/osm/tools/overpass/).
- [Licença e atribuição OpenStreetMap](https://www.openstreetmap.org/copyright).

A evidência local da consulta real está em `data/verified-campinas-automotiva.json`. Ela conserva município, nicho, servidor, datas e links dos registros originais.
