// Gera os datasets públicos do Clicau CRM a partir de fontes oficiais.
// Fontes:
// - Municípios: IBGE, API de Localidades v1
//   https://servicodados.ibge.gov.br/api/v1/localidades/municipios
// - Geometria de Campinas (3509502): IBGE, API de Malhas v3
//   https://servicodados.ibge.gov.br/api/v3/malhas/municipios/3509502?formato=application/vnd.geo+json&qualidade=minima
// Saídas (todas públicas, sem dados reais de clientes):
// - data/cities.json — [{id, name, uf}] (5.571 municípios, formato usado pelo Worker)
// - data/campinas-geometry.json — GeoJSON cru do IBGE (usado como fixture de teste)
// - data/bbox-search-test.json — fixture FICTÍCIA no formato Overpass (salões
//   inventados dentro do polígono de Campinas), só para tests/search.test.mjs.
//   Nenhum estabelecimento real: nomes, sites e telefones são fictícios.
// Uso: node scripts/fetch-public-data.mjs
import {mkdir, writeFile} from 'node:fs/promises';

const IBGE_MUNICIPIOS = 'https://servicodados.ibge.gov.br/api/v1/localidades/municipios';
const IBGE_GEOMETRY = 'https://servicodados.ibge.gov.br/api/v3/malhas/municipios/3509502?formato=application/vnd.geo+json&qualidade=minima';

async function fetchJson(url) {
  const r = await fetch(url, {headers: {'Accept': 'application/json'}});
  if (!r.ok) throw new Error(`Falha ao buscar ${url}: HTTP ${r.status}`);
  return r.json();
}

function insideRing(p, ring) {
  let yes = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j];
    if (((a[1] > p[1]) !== (b[1] > p[1])) && (p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0])) yes = !yes;
  }
  return yes;
}
function inGeometry(p, g) {
  const polygons = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  return polygons.some(poly => insideRing(p, poly[0]) && !poly.slice(1).some(r => insideRing(p, r)));
}

await mkdir('data', {recursive: true});

// 1. Municípios (IBGE)
const municipios = await fetchJson(IBGE_MUNICIPIOS);
const cities = municipios
  .map(m => ({id: Number(m.id), name: m.nome, uf: m.microrregiao?.mesorregiao?.UF?.sigla}))
  .filter(c => Number.isFinite(c.id) && c.name && c.uf)
  .sort((a, b) => a.id - b.id);
if (cities.length < 5570) throw new Error(`Catálogo incompleto do IBGE: ${cities.length} municípios`);
if (!cities.some(c => c.name === 'Mococa' && c.uf === 'SP')) throw new Error('Mococa/SP ausente do catálogo');
if (!cities.some(c => c.name === 'Curitiba' && c.uf === 'PR')) throw new Error('Curitiba/PR ausente do catálogo');
await writeFile('data/cities.json', JSON.stringify(cities));
console.log(`data/cities.json: ${cities.length} municípios`);

// 2. Geometria de Campinas (IBGE, GeoJSON cru)
const geometry = await fetchJson(IBGE_GEOMETRY);
if (!geometry.features?.length) throw new Error('Geometria de Campinas sem features');
await writeFile('data/campinas-geometry.json', JSON.stringify(geometry));
console.log(`data/campinas-geometry.json: ${geometry.features.length} feature(s)`);

// 3. Fixture fictícia Overpass dentro de Campinas (só para testes)
// Grade de pontos ao redor do centro de Campinas; mantém só os dentro do polígono.
const candidates = [];
for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) {
  candidates.push([-47.12 + j * 0.02, -22.97 + i * 0.02]);
}
const inside = candidates.filter(p => geometry.features.some(f => inGeometry(p, f.geometry)));
if (inside.length < 12) throw new Error(`Poucos pontos dentro de Campinas: ${inside.length}`);
const elements = inside.slice(0, 16).map(([lon, lat], i) => {
  const n = i + 1;
  const tags = {name: `Salão Fictício ${n} [TESTE]`, shop: 'hairdresser'};
  if (n % 3 !== 0) tags.website = `https://www.salao-ficticio-${n}.exemplo.com.br`;
  if (n % 2 === 0) tags['contact:phone'] = '+55 19 90000-000' + (n % 10);
  return {type: 'node', id: 1000000 + n, lat, lon, tags};
});
const overpass = {
  version: 0.6,
  generator: 'clicau-crm test fixture (dados fictícios)',
  osm3s: {timestamp_osm_base: '2026-12-04T00:00:00Z', copyright: 'OpenStreetMap contributors'},
  elements,
};
await writeFile('data/bbox-search-test.json', JSON.stringify({body: JSON.stringify(overpass)}));
console.log(`data/bbox-search-test.json: ${elements.length} elementos fictícios dentro de Campinas`);
console.log('OK — datasets públicos gerados. Fontes e datas em DATA_SOURCES.md.');
