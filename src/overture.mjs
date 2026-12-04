// A busca Overture/IBGE vive no pacote `overture-br` (packages/overture-br/)
// e é reexportada aqui para o Worker. O manifesto incluído no pacote
// (packages/overture-br/data/overture-files.json) é a fonte da verdade;
// src/overture-files.json é mantido sincronizado por `npm run overture`
// para compatibilidade com os testes existentes.
export {readPlaces, matchesNiche, groupMatches, range, release} from 'overture-br';
