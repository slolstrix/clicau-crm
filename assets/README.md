# Ativos (`assets/`)

Os arquivos desta pasta são **placeholders neutros**, gerados por
`node scripts/generate-placeholders.mjs` (ou `npm run assets`). Nenhum
logo, QR, contrato ou fonte da operação privada foi copiado para cá.

- `dm-sans-latin.woff2` / `manrope-latin.woff2` — fontes variáveis OFL
  (DM Sans e Manrope), com as licenças em `OFL-DM-Sans.txt` e
  `OFL-Manrope.txt`. São as únicas fontes reais da pasta.
- `simbolo.svg` / `logo-horizontal.svg` — desenhos simples criados para
  esta cópia (um “C” azul e o nome clicau.).
- `*.png` — blocos de cor sólida da identidade visual. O arquivo
  `qr-whatsapp.png` é apenas um padrão quadriculado: **não é um QR
  escaneável** e não codifica nenhum número.
- `contrato-landing-page.pdf` — PDF de 1 página marcado como modelo
  placeholder; não é um documento jurídico válido.
- `*.md` / `funil-mensagens.json` — guias curtos e modelos de mensagens
  genéricos, sem dados reais.

Antes de usar em produção, o mantenedor deve substituir os placeholders
pela marca real (logos, QR e contrato), mantendo as fontes OFL ou
substituindo-as por outras com licença compatível e documentando a troca
aqui e em `DATA_SOURCES.md`.
