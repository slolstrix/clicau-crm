# Contribuindo com o Clicau CRM

Obrigado por querer ajudar! Algumas regras para manter o projeto seguro e útil:

## Como contribuir

1. Abra uma issue descrevendo o problema ou a ideia antes de um PR grande.
2. Faça fork, crie uma branch a partir de `main` e envie um PR pequeno e
   focado, com testes quando o comportamento mudar.
3. Rode `npm run build` e `npm test` antes de enviar. Se algum teste depender
   de datasets públicos ausentes (ver `AUDIT.md`), diga isso no PR.
4. Escreva commits e descrições em português (o projeto é pt-BR); um resumo
   curto em inglês no PR é bem-vindo, mas opcional.

## O que nunca incluir

- **Nunca** inclua dados reais: nomes, telefones, e-mails, endereços ou
  valores de clientes/prospects, nem em código, testes, fixtures, issues ou
  prints. Use apenas os dados fictícios de `src/crm-demo.js` (marcados
  `[DEMO]`) ou crie novos fictícios e marcados como tal.
- **Nunca** inclua credenciais, tokens, chaves, arquivos `.env` reais,
  identidades de hospedagem ou URLs de ambientes privados.
- **Nunca** tente contornar o bloqueio de envio do WhatsApp
  (`src/whatsapp-api.mjs`, HTTP 423). Ele existe por decisão do mantenedor.
  Propostas de envio precisam ser discutidas em issue antes de qualquer código.

## Padrões

- Node.js 24+, JavaScript (ESM), sem framework no front-end.
- Interface em pt-BR, simples, sem inventar clientes, depoimentos ou
  resultados comerciais.
- Respeite a LGPD: o CRM lida com dados de terceiros — consentimento de
  contato nunca é inferido; quando desconhecido, fica como desconhecido.

## Código de conduta

Seja respeitoso e direto. Discussões técnicas em issues/PRs; sem assédio,
sem spam, sem autopromoção fora de contexto. O mantenedor pode fechar
contribuições que violem estas regras.
