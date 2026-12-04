// Regenera o manifesto Overture Maps Places a partir do catálogo STAC oficial.
// Fonte: https://stac.overturemaps.org/catalog.json
// - Lê a edição mais recente ("latest") do catálogo raiz.
// - Segue até a coleção places/place e lê cada item STAC (um por arquivo Parquet).
// - Extrai de cada item: URL HTTPS no S3 (assets.aws.href), tamanho em bytes
//   (assets.aws["file:size"]) e bbox.
// Saída: src/overture-files.json — {release, generated, source, files:[{url,size,bbox}]}
// O formato é o consumido por src/overture.mjs (readPlaces): cada arquivo é
// filtrado pelo bbox e lido por trechos HTTP Range; nenhum arquivo é baixado.
// Uso: npm run overture
import {writeFile} from 'node:fs/promises';

const ROOT_CATALOG = 'https://stac.overturemaps.org/catalog.json';

async function fetchJson(url) {
  const r = await fetch(url, {headers: {'Accept': 'application/json'}});
  if (!r.ok) throw new Error(`Falha ao buscar ${url}: HTTP ${r.status}`);
  return r.json();
}

function findLink(doc, rel, title) {
  const link = (doc.links || []).find(l => l.rel === rel && (!title || l.title === title));
  if (!link) throw new Error(`Link rel=${rel}${title ? ` title=${title}` : ''} não encontrado em ${doc.id || doc.href || 'catálogo'}`);
  return link.href;
}

const root = await fetchJson(ROOT_CATALOG);
const release = root.latest;
if (!release) throw new Error('Catálogo raiz não informa a edição mais recente (latest).');
const releaseCatalog = await fetchJson(`https://stac.overturemaps.org/${release}/catalog.json`);
const placesCatalogUrl = findLink(releaseCatalog, 'child', 'places');
const placesCatalog = await fetchJson(placesCatalogUrl);
const collectionUrl = findLink(placesCatalog, 'child', 'place');
const collection = await fetchJson(collectionUrl);
const items = (collection.links || []).filter(l => l.rel === 'item');
if (!items.length) throw new Error('Coleção places/place não lista nenhum item (arquivo Parquet).');

const files = [];
for (const item of items) {
  const doc = await fetchJson(item.href);
  const asset = doc.assets?.aws;
  if (!asset?.href || !Number.isSafeInteger(asset['file:size']) || !Array.isArray(doc.bbox) || doc.bbox.length !== 4) {
    throw new Error(`Item STAC sem URL/tamanho/bbox válidos: ${item.href}`);
  }
  files.push({url: asset.href, size: asset['file:size'], bbox: doc.bbox});
}
files.sort((a, b) => a.url.localeCompare(b.url));

const manifest = {
  _note: 'Manifesto gerado a partir do catálogo STAC oficial do Overture Maps (npm run overture). Não editar manualmente.',
  release,
  generated: new Date().toISOString().slice(0, 10),
  source: ROOT_CATALOG,
  files,
};
await writeFile(new URL('../src/overture-files.json', import.meta.url), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Manifesto Overture ${release}: ${files.length} arquivos Parquet, ${files.reduce((s, f) => s + f.size, 0)} bytes no total.`);
