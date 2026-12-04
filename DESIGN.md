# Sistema visual Clicau

## Direção

O CRM é uma superfície de operação: a pergunta inicial é “qual é a próxima ação do meu negócio?”. Dados, tarefas e projetos recebem prioridade. O site público apresenta o trabalho e conduz à conversa comercial.

Preservar a marca, o azul #2849ef, o símbolo existente e as famílias DM Sans e Manrope. Azul identifica marca, ação principal e dados selecionados. Verde comunica recebimento; âmbar indica pendência; vermelho indica impedimento ou recusa. Nunca depender só da cor.

No CRM, direção Taste Skill `framed-sheet`, seed 609228535, com paleta e fontes da marca preservadas. Um fundo cinza frio contém a navegação e o cabeçalho; uma folha branca contém o trabalho. Nada de degradês, halo, fundos coloridos em todos os indicadores ou animação de entrada em cada tela.

## Fontes e escala

Fontes locais licenciadas sob OFL. DM Sans para leitura, campos, navegação e dados; Manrope para marca e títulos. CRM: 11/12/13/14/16/24/26px. Números em tabelas e indicadores usam tabular-nums. Colunas monetárias alinham à direita. Títulos do site público podem usar escala fluida, com tracking mínimo de -0,04em.

## Tokens e componentes

Tokens de referência e regras finais em src/studio-refined.css e src/site-refined.css. Base funcional em studio.css e site.css. Fundo #f4f5f8, superfície branca, texto #20252e, secundário #5d6776, linha #e6e8ed e controle #c5cbd5. Gutter principal 20px no CRM, folha com padding 28px e raio 16px; painéis com raio 12px. A borda define painéis; sombra apenas em sobreposições.

Ícones autorais em src/crm-icons.js, viewBox 24, traço 1,6, renderização em 18px. São decorativos e acompanham nomes de ação. Não usar setas em botões ou como rótulo de ação. Campos têm rótulo visível, foco claro e placeholder com contraste. Botões desativados continuam legíveis e explicam o bloqueio.

Movimento apenas como feedback de toque e abertura de menu, em até 200ms, sem atrasar teclado. Redução de movimento respeitada. Conteúdo essencial visível sem animação.

## Responsividade

Menu com largura 224–230px no desktop, rolagem independente em baixa altura. Abaixo de 800px, menu em gaveta com Escape, foco contido, fechamento pelo fundo e retorno do foco. A folha ocupa a tela no celular. Indicadores passam de quatro para duas colunas. Tabelas podem rolar no próprio contêiner; a página não deve transbordar.

## Conteúdo e estados

Contagens são calculadas dos registros. Zero permanece zero, inclusive nas barras do funil. Valor ausente é “A combinar”. Demonstração e dados parciais são identificados. Erro informa recuperação; bloqueio de WhatsApp é explícito. Não inventar crescimento, receita, clientes ou provas sociais.
