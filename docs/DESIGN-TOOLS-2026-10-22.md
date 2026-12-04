# Design e ferramentas — 22/10/2026

## Resultado

As ferramentas identificadas no vídeo do proprietário foram instaladas ou conectadas neste computador. O CRM e o site público receberam uma revisão de hierarquia, legibilidade, densidade, estados e responsividade. A marca Clicau foi preservada. A configuração é local ao Codex e não instala extensões automaticamente em outros dispositivos ou no ChatGPT web.

## Configuração verificada

| Ferramenta | Origem e versão | Verificação |
| --- | --- | --- |
| Emil Design Engineering | emilkowalski/skills, commit 2d228630ba1446365f614a108cb8252f1feda202 | Skill instalada; instruções e orientações de revisão aplicadas |
| Impeccable | pbakaus/impeccable 4.7.0, commit 69c34b7c3d6267dfd783dacb9f58f04522656b2b | Contexto, orientações de acabamento e detector consultados |
| Taste Skill | Leonxlnx/taste-skill, commit 6010f91a9935f1c167dfc500fb1a475681892e6b | Direção de aplicativo escolhida e lint executado |
| Playwright MCP | @playwright/mcp 0.0.83, pacote oficial Microsoft | Servidor inicializado por stdio; 25 ferramentas anunciadas; Edge isolado e headless configurado |
| Context7 | Plugin conectado | Documentação atual do Playwright MCP consultada |
| Figma MCP | https://mcp.figma.com/mcp | Registro habilitado e OAuth concluído; CLI confirmou login bem-sucedido |

Skills em `<pasta do usuário>\.codex\skills`. Playwright em `<pasta do usuário>\.codex\tools\playwright-mcp`. Configuração MCP em `<pasta do usuário>\.codex\config.toml`, com backup anterior preservado. Nenhuma credencial é incluída neste relatório ou no site.

As novas skills e ferramentas MCP precisam de uma nova sessão para descoberta automática. As instruções das três skills foram lidas diretamente nesta revisão. As ferramentas do Figma ainda não estavam expostas ao turno atual; nenhum arquivo do Figma foi lido ou alterado. Os testes de navegador usaram a integração CUA disponível nesta sessão, não o MCP recém-instalado.

## Revisão aplicada

Direção `framed-sheet`, seed 609228535, adaptada a um CRM de pequenos negócios. Paleta, símbolo, DM Sans e Manrope preservados. Regras duráveis em DESIGN.md e contexto do produto em PRODUCT.md.

| Antes | Depois | Motivo |
| --- | --- | --- |
| Cabeçalho e introduções ocupavam grande parte da altura | Cabeçalho compacto e guia recolhível | Expor mais trabalho em monitores pequenos |
| Símbolos Unicode com formas e pesos diferentes | Família SVG consistente, com nomes de ação | Facilitar reconhecimento e leitura |
| Indicadores como vários blocos concorrentes | Faixa de indicadores e projetos em linhas | Dar prioridade aos próximos passos |
| Contagens zero com barra mínima artificial | Barra de zero mede zero | Representar os dados corretamente |
| Colunas monetárias sem alinhamento uniforme | Alinhamento à direita e números tabulares | Comparar valores com facilidade |
| Fontes buscadas em serviço externo | WOFF2 locais com licenças OFL | Reduzir dependências no carregamento |
| Movimentos repetidos, faixas e adornos no site público | Demonstrações estáveis, tipografia mais calma e fatos estáticos | Facilitar leitura e comparação |
| Alguns rótulos pequenos e estados desativados pouco claros | Rótulos e contraste reforçados, bloqueio explicado | Melhorar uso de formulários e busca |

## Validação

- 28 testes automatizados passaram, incluindo integridade binária e MIME das fontes, persistência, finanças, busca, campanhas e bloqueio do WhatsApp com zero chamadas de rede.
- Dez áreas do CRM conferidas em 1440×900, 768×900 e 390×760: 30 combinações, um painel ativo e sem transbordamento horizontal da página.
- Menu em 1024×600 com conteúdo de 425px em área de 390px, rolagem independente e último item alcançável. Menu móvel, foco e Escape também conferidos durante a revisão funcional.
- Site público conferido em desktop e celular; fontes locais, título e demonstrações legíveis. Não foram acionados links de WhatsApp.
- Busca real de salões/barbearias em Campinas/SP manteve 160 resultados parciais, fonte Overture Maps e edição 2026-09-23.1. Cobertura parcial continua explícita.
- Console do CRM sem erros no fim da revisão. Barras vazias mediram 0px; valores financeiros usam alinhamento à direita e tabular-nums.
- Build e validação do artefato ESM concluídos; revisão de whitespace sem erros.

O lint de aplicativo Taste terminou com zero falhas e três avisos de sombra, restritos a diálogo, toast e menu móvel, onde a elevação identifica uma sobreposição. O detector Impeccable foi executado uma vez e orientou ajustes em texto, contraste e decoração. Ele também aponta CSS antigo sobrescrito, contêineres de largura total e elementos de ilustrações; não foi declarado como um selo de aprovação nem como zero achados. As verificações de estilo computado e de navegação foram feitas no navegador.

## Limites

Os ensaios de interface usam o modo de demonstração local, sem alterar a conta de produção. Não foram realizados pagamentos, comunicações externas ou alterações no Figma. A publicação mantém a autenticação e o público privado existentes; acesso autenticado à conta de produção depende do login do proprietário. As verificações cobrem os fluxos descritos e não garantem ausência de todo defeito possível.

Nenhuma mensagem foi enviada pelo WhatsApp. A preparação automática produz apenas rascunhos; o envio segue bloqueado na interface e no servidor até nova autorização expressa do proprietário e implementação da conexão apropriada.
