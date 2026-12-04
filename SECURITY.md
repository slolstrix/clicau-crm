# Política de segurança

## Como reportar uma vulnerabilidade

**Não abra uma issue pública** para vulnerabilidades. Reporte de forma
privada ao mantenedor (Cauã / slolstrix) — por exemplo, por mensagem privada
no GitHub — descrevendo o problema, os passos para reproduzir e o impacto
estimado. Você receberá uma confirmação e uma previsão de correção.

## Regras

- Não inclua dados reais de clientes, credenciais ou segredos no reporte.
  Use apenas dados fictícios de demonstração.
- Não teste em ambientes de produção de terceiros nem tente acessar dados
  de outros usuários do CRM.
- Não tente contornar o bloqueio de envio do WhatsApp: ele é intencional.
  Se encontrar uma forma de contorná-lo, reporte como vulnerabilidade —
  não a explore nem a publique.

## Escopo

- Código em `src/`, `scripts/` e `db/` deste repositório.
- A prévia local (`scripts/serve.mjs`) só aceita `localhost`/`127.0.0.1`
  por design; contornar isso também é um problema de segurança.
- O banco local (`.local/crm.sqlite`) e qualquer dado de produção do
  mantenedor estão fora do escopo: nunca tente acessá-los.
