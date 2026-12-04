// Gera os ativos placeholder de assets/ — NENHUM arquivo da marca privada
// foi copiado: logos, QR e contrato originais ficaram fora da cópia limpa.
// Os PNGs são blocos de cor sólida (ou padrão quadriculado, no caso do QR
// placeholder, que NÃO é um QR escaneável), os SVGs são desenhos neutros
// criados aqui, e o PDF é um modelo de 1 página marcado como placeholder.
// Uso: node scripts/generate-placeholders.mjs
import {mkdir, writeFile} from 'node:fs/promises';
import {deflateSync} from 'node:zlib';

const crcTable = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
const crc32 = buf => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
// PNG RGBA sólido (ou quadriculado, se checker=true)
function png(width, height, [r, g, b, a = 255], checker = false) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0;
    for (let x = 0; x < width; x++) {
      const o = y * (1 + width * 4) + 1 + x * 4;
      const on = checker ? ((x >> 4) + (y >> 4)) % 2 === 0 : true;
      raw[o] = on ? r : 255; raw[o + 1] = on ? g : 255; raw[o + 2] = on ? b : 255; raw[o + 3] = a;
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
  ]);
}

await mkdir('assets', {recursive: true});

// PNGs placeholder (cor sólida da identidade; QR é só um padrão, não escaneável)
await writeFile('assets/perfil-whatsapp.png', png(1080, 1080, [0x28, 0x49, 0xef]));
await writeFile('assets/logo-horizontal.png', png(1200, 400, [0xf5, 0xf3, 0xeb]));
await writeFile('assets/logo-branco.png', png(1200, 400, [0xff, 0xff, 0xff]));
await writeFile('assets/qr-whatsapp.png', png(600, 600, [0x16, 0x1b, 0x24], true));
await writeFile('assets/cartao-contato.png', png(1050, 600, [0xf5, 0xf3, 0xeb]));
await writeFile('assets/catalogo-landing-page.png', png(1080, 1080, [0xdf, 0xff, 0x8a]));
await writeFile('assets/catalogo-cuidado-landing-page.png', png(1080, 1080, [0xea, 0xe9, 0xe1]));

// SVGs neutros (desenho próprio, sem reutilizar a marca privada)
await writeFile('assets/simbolo.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Clicau">
<rect width="64" height="64" rx="14" fill="#2849ef"/>
<text x="32" y="43" font-family="sans-serif" font-size="34" font-weight="700" fill="#fff" text-anchor="middle">C</text>
<path d="M44 44l10 6-4 2-3 6-3-2 3-6-5-2z" fill="#dfff8a"/>
</svg>
`);
await writeFile('assets/logo-horizontal.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 64" role="img" aria-label="Clicau">
<rect width="240" height="64" rx="12" fill="#f5f3eb"/>
<text x="20" y="42" font-family="sans-serif" font-size="30" font-weight="700" fill="#161b24">clicau<tspan fill="#2849ef">.</tspan></text>
</svg>
`);

// PDF placeholder mínimo (1 página, sem campos) — modelo, não documento jurídico.
const text = 'Contrato - landing page (modelo placeholder). Este arquivo e um espaco reservado: o contrato real deve ser fornecido e revisado pelo responsavel antes de qualquer uso.';
const content = `BT /F1 14 Tf 40 760 Td (${text}) Tj ET`;
const objects = [
  '<< /Type /Catalog /Pages 2 0 R >>',
  '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
  '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
  '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
];
let pdf = '%PDF-1.4\n', offsets = [0];
for (const [i, body] of objects.entries()) {
  offsets.push(pdf.length);
  pdf += `${i + 1} 0 obj\n${body}\nendobj\n`;
}
const xref = pdf.length;
pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
for (const off of offsets.slice(1)) pdf += `${String(off).padStart(10, '0')} 00000 n \n`;
pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
await writeFile('assets/contrato-landing-page.pdf', pdf);

// Documentos .md placeholder / guias curtos (conteúdo genérico, sem dados reais)
const docs = {
  'ferramentas-design.md': '# Ferramentas de design\n\nFerramentas usadas na revisão visual do Clicau CRM (ver `docs/DESIGN-TOOLS-2026-10-22.md` para o registro completo): revisão de layout e tipografia, testes de navegação em desktop, tablet e celular, e verificação de contraste.\n\nContribuidores podem sugerir outras ferramentas por issue — nenhuma ferramenta é obrigatória para contribuir.\n',
  'prompt-revisao-funcional.md': '# Prompt — revisão funcional (modelo)\n\nRevise esta funcionalidade do CRM e responda em tópicos: (1) o que ela faz hoje; (2) o que quebra ou confunde um usuário iniciante; (3) o menor ajuste que resolve cada problema; (4) quais testes cobrem o comportamento. Não invente clientes, valores ou resultados.\n',
  'prompt-melhoria-interface.md': '# Prompt — melhoria de interface (modelo)\n\nProponha uma melhoria visual para esta tela: objetivo, mudança concreta (tipografia, espaçamento, contraste ou hierarquia), como fica em monitor pequeno e em celular, e como testar. Mantenha a identidade: azul #2849EF, lima #DFFF8A, papel #F5F3EB, tinta #161B24.\n',
  'prompt-crm.md': '# Prompt — uso do CRM (modelo)\n\nVocê é o assistente do Clicau CRM. Ajude a organizar contatos, tarefas, projetos, propostas e recebimentos de quem vende landing pages. Seja direto, em português, e nunca invente clientes, valores ou autorizações de contato. O envio pelo WhatsApp está bloqueado por design: só rascunhos.\n',
  'relatorio-revisao.md': '# Relatório de revisão\n\nO registro completo da revisão funcional e visual de 22/10/2026 está em `docs/REVISAO-2026-10-22.md` (e o de ferramentas em `docs/DESIGN-TOOLS-2026-10-22.md`). Este arquivo existe apenas porque a página de ajustes do Studio oferece o download — o conteúdo de referência vive nos documentos de `docs/`.\n',
  'guia-crm.md': '# Guia rápido do Clicau CRM\n\n1. **Visão geral** — contatos em aberto, ações de hoje, a receber e recebido.\n2. **Contatos e funil** — cadastre a empresa, a pessoa, o nicho e a cidade; mova a ficha entre etapas e registre cada decisão.\n3. **Buscar empresas** — escolha nicho e cidade (catálogo IBGE) e salve os resultados como fichas; confira o site de cada empresa no Maps antes de contatar.\n4. **Mensagens** — use os modelos com `[empresa]`, `[cidade]` e `[servico]`; nada é enviado automaticamente — o WhatsApp está bloqueado por design.\n5. **Projetos e propostas** — crie o projeto após o aceite, registre escopo, valor e prazo.\n6. **Financeiro** — registre recebimentos manualmente; receita é o que foi recebido, não o valor da proposta.\n7. **Demonstração** — abra `/studio?demo=1` para ver o CRM com dados fictícios.\n',
};
for (const [name, body] of Object.entries(docs)) await writeFile('assets/' + name, body);

// Respostas rápidas do funil (modelos genéricos; variáveis: [empresa], [cidade], [servico])
const funil = {
  messages: [
    {shortcut: 'oi', when: 'Primeiro contato', text: 'Oi! Aqui é o Cauã, da Clicau. Vi que [empresa] está em [cidade] e queria apresentar nosso trabalho com [servico]. Posso mandar um exemplo?', next: 'Aguardar resposta e, se houver interesse, enviar uma demonstração.'},
    {shortcut: 'exemplo', when: 'Enviar demonstração', text: 'Segue um exemplo de [servico] que fizemos: uma página simples, com contato fácil e fotos do negócio. Quer ver como ficaria para [empresa]?', next: 'Registrar se a pessoa abriu o exemplo e qual seção chamou atenção.'},
    {shortcut: 'duvida', when: 'Responder dúvida sobre preço', text: 'O valor depende do escopo: número de seções, fotos e prazo. Para [empresa], consigo montar uma proposta fechada depois de entender o que precisa. Pode me contar em poucas linhas?', next: 'Montar a proposta com escopo, valor e prazo e registrar a decisão.'},
    {shortcut: 'prazo', when: 'Responder dúvida sobre prazo', text: 'Depois do aceite, o prazo é combinado na proposta e registrado no projeto. Para [servico] em [cidade], o prazo típico é informado antes do fechamento.', next: 'Criar o projeto com o prazo combinado e a próxima ação.'},
    {shortcut: 'retorno', when: 'Retomar conversa parada', text: 'Oi! Retomando nossa conversa sobre [servico] para [empresa]: ainda faz sentido conversarmos? Sem compromisso — se não for o momento, me avisa e eu arquivei a ficha.', next: 'Se não houver resposta, arquivar a ficha e registrar a tentativa.'},
    {shortcut: 'agradecer', when: 'Após o aceite', text: 'Obrigado pela confiança, [empresa]! Vou abrir o projeto de [servico] e te mandar o cronograma com os próximos passos.', next: 'Criar o projeto, registrar a entrada e agendar a entrega.'},
  ],
};
await writeFile('assets/funil-mensagens.json', JSON.stringify(funil, null, 2) + '\n');

console.log('assets/ gerados: 2 fontes OFL + 7 PNG + 2 SVG + 1 PDF + 6 MD + 1 JSON (placeholders neutros).');
