// Regenera o manifesto Overture Maps Places a partir do catálogo STAC oficial.
// Fonte: https://stac.overturemaps.org/catalog.json
// - Lê a edição mais recente ("latest") do catálogo raiz.
// - Segue até a coleção places/place e lê cada item STAC (um por arquivo Parquet).
// - Extrai de cada item: URL HTTPS no S3 (assets.aws.href), tamanho em bytes
//   (assets.aws["file:size"]) e bbox.
// Saída: packages/overture-br/data/overture-files.json (fonte da verdade do
// pacote `overture-br`) e, por compatibilidade, src/overture-files.json.
// O formato é o consumido por `readPlaces` do pacote: cada arquivo é
// filtrado pelo bbox e lido por trechos HTTP Range; nenhum arquivo é baixado.
// Uso: npm run overture
import {writeFile} from 'node:fs/promises';
import {fetchManifest} from 'overture-br';

const manifest = await fetchManifest();
const text = JSON.stringify(manifest, null, 2) + '\n';
await writeFile(new URL('../packages/overture-br/data/overture-files.json', import.meta.url), text);
await writeFile(new URL('../src/overture-files.json', import.meta.url), text);
console.log(`Manifesto Overture ${manifest.release}: ${manifest.files.length} arquivos Parquet, ${manifest.files.reduce((s, f) => s + f.size, 0)} bytes no total.`);
