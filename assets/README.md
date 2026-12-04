# Ativos (`assets/`)

A marca real da Clicau está nesta pasta desde 2026-12-04, recriada a
partir do perfil comercial da Clicau no WhatsApp enviado pelo
mantenedor (banner e foto de perfil): azul royal `#2849F0`, lima
`#DFFF8A` e branco. O “C” aberto com a seta é o símbolo; o wordmark é
“clicau.” em branco com o ponto em lima.

- `simbolo.svg` — símbolo “C” + seta sobre o azul da marca (favicon e
  navegação do site e do Studio).
- `logo-horizontal.svg` / `logo-horizontal.png` — logo horizontal
  (símbolo + “clicau.”) sobre o azul da marca; PNG 1200 × 320.
- `logo-branco.png` — logo horizontal todo em branco sobre fundo
  transparente (1200 × 400), para fundos escuros.
- `perfil-whatsapp.png` — foto de perfil do WhatsApp (1080 × 1080):
  “C” branco com seta lima sobre o azul da marca.
- `qr-whatsapp.png` — QR code real e escaneável (600 × 600) que abre
  uma conversa no WhatsApp comercial da Clicau. O número comercial só
  existe codificado dentro desta imagem; nenhum número real aparece em
  texto, código ou comentários deste repositório.
- `dm-sans-latin.woff2` / `manrope-latin.woff2` — fontes variáveis OFL
  (DM Sans e Manrope), com as licenças em `OFL-DM-Sans.txt` e
  `OFL-Manrope.txt`.
- `contrato-landing-page.pdf` — **ainda é o placeholder**: PDF de 1
  página marcado como modelo, não é um documento jurídico válido. O
  contrato real não foi fornecido; quando for, substitua este arquivo e
  atualize esta nota.
- `cartao-contato.png` / `catalogo-landing-page.png` /
  `catalogo-cuidado-landing-page.png` — imagens de catálogo e cartão
  ainda são blocos de cor neutros (placeholders), sem dados reais.
- `*.md` / `funil-mensagens.json` — guias curtos e modelos de mensagens
  genéricos, sem dados reais.

Atenção: `node scripts/generate-placeholders.mjs` (ou `npm run
assets`) regenera os placeholders neutros e **sobrescreveria os
arquivos da marca real** (`simbolo.svg`, `logo-horizontal.*`,
`perfil-whatsapp.png`, `qr-whatsapp.png`). Não rode esse script sem
antes guardar uma cópia da marca.
