import {
  readFileSync,
  writeFileSync,
  copyFileSync,
  mkdirSync,
  rmSync,
  readdirSync,
  statSync,
} from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildBoard, fitModel, parseSnapshot } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
const args = process.argv.slice(2);
let input = '/input/snapshot.json';

for (let index = 0; index < args.length; index++) {
  if (args[index] === '--input' && args[index + 1]) {
    input = args[++index];
  }
}

input = resolve(input);

if (statSync(input).isDirectory()) {
  input = join(input, 'snapshot.json');
}

const output = resolve(process.env.MAKEFUN_OUTPUT_DIR || '/output');
mkdirSync(output, { recursive: true });

const snapshot = parseSnapshot(readFileSync(input, 'utf8'));
const fit = fitModel(snapshot.protocols);
const rows = buildBoard(snapshot, fit);
const board = {
  as_of: snapshot.as_of,
  model: {
    label: 'Implied mcap from TVL, calibrated on traded tokens',
    ...fit,
  },
  rows,
};

writeFileSync(join(output, 'board.json'), JSON.stringify(board, null, 2) + '\n');

// Include the live traded-token reference alongside the ranked candidates.
const peers = snapshot.protocols.filter(protocol => protocol.mcap_usd && protocol.mcap_usd > 0);
const live = peers.map(protocol => ({
  slug: protocol.slug,
  name: protocol.name,
  category: protocol.category,
  chains: protocol.chains,
  tvl_usd: protocol.tvl_usd,
  mcap_usd: protocol.mcap_usd,
}));
const dashboardData = {
  as_of: snapshot.as_of,
  floor_usd: snapshot.floor_usd,
  model: fit,
  rows,
  live,
};

writeFileSync(join(output, 'data.js'), 'window.RADAR_DATA=' + JSON.stringify(dashboardData) + ';\n');

// Clean output assets before copying the existing regular files.
for (const directory of ['dashboard', 'screenshots']) {
  const source = join(root, directory);
  const destination = join(output, directory);

  rmSync(destination, { recursive: true, force: true });
  mkdirSync(destination, { recursive: true });

  for (const filename of readdirSync(source)) {
    const sourceFile = join(source, filename);

    if (statSync(sourceFile).isFile()) {
      copyFileSync(sourceFile, join(destination, filename));
    }
  }
}

writeFileSync(join(output, 'dossier.json'), buildDossier(output, { text_max_bytes: 65536 }));

console.log(
  `fit n=${fit.count} intercept=${fit.intercept.toFixed(6)} slope=${fit.slope.toFixed(6)} ` +
  `median=${fit.median_abs_log_error.toFixed(6)} loo=${fit.loo_median_abs_log_error.toFixed(6)}; ` +
  `rows=${rows.length}; output=${output}`,
);
