// One public file list for both manual upload and the release snapshot.
import { lstatSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { zipSync, unzipSync } from 'fflate';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildStandalone } from './build-standalone.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const name = process.argv[2] ?? 'github-upload';
if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(name)) throw new Error('Specify a folder name, not a path');
const target = join(root, 'output', name);
const from = file => resolve(root, file);
const files = (dir, names, suffix = '.mjs') => names.split(' ').map(n => dir+'/'+n+suffix);

const batches = {
  '01-game': [
    '.gitattributes', '.gitignore', '.nojekyll', 'LICENSE', 'README.md', 'README.en.md',
    'CHARACTER_SHEETS.md', 'index.html', 'dist/gin_rummy.html',
    'docs/PLAY.md', 'docs/DEVELOPMENT.md', 'docs/PUBLISH.md',
    'docs/images/room.png', 'docs/images/stand-in.png', 'docs/images/rankings.png', 'docs/images/request.png',
    'docs/images/play-map.png',
    'assets/characters/README.md', 'assets/characters/cast-v1.png',
    ...files('assets/daida','back chiyo club felt room standings tsubaki','.png'),
    ...files('src/agents','counting-policy counting hand-evaluation hint policies preference-policy'),
    ...files('src/core','cards engine melds scoring'),
    ...files('src/daida','banter case dialogue free-play free-table lesson-notes lessons play-map play-records rankings records regulars requests room sheets stories table voices'),
    ...files('src/daida','free-table play-records rankings room table','.css'),
    ...files('src/evaluation','metrics play-tendencies'),
    ...files('src/league','club match standings'),
    ...files('src/simulation','batch random runner worker'),
    ...files('src/ui','app characters play-guide profiles roster tendency-storage'),
    'src/ui/play-guide.css'
  ],
  '02-development': [
    'package.json', 'package-lock.json',
    ...files('scripts','build-character-book build-standalone prepare-github serve'),
    ...files('tests','club-league club core counting-ability counting daida free-table hand-evaluation hints play-map play-tendencies preferences requests simulation standalone ui-roster','.test.mjs'),
    ...files('tests','helpers routes'),
    ...files('tests/ui','club daida-collection daida-sheets daida entry free-table guide play-records preview rankings runtime','.cjs'),
    ...files('tests/fixtures','counting-choice preference-draw-choices','.json')
  ]
};

const pkg = JSON.parse(readFileSync(from('package.json'), 'utf8'));
const { version } = pkg;
const commands = ['start','test','build','build:book','test:ui','test:entry','test:daida',
  'test:rankings','test:records','test:guide','test:free','prepare:github','release'];
pkg.scripts = Object.fromEntries(commands.map(key => {
  if (!pkg.scripts[key]) throw Error('Missing command: '+key);
  return [key, pkg.scripts[key]];
}));
if (!/^\d+\.\d+\.\d+(?:-[\w.-]+)?$/.test(version)) throw Error('Invalid release version');
const folder = 'gin-rummy-playroom-v' + version;
const archive = join(target, folder + '.zip');
mkdirSync(dirname(target), { recursive: true });
mkdirSync(target); // Fail on an existing upload instead of mixing two versions.
await buildStandalone();

const filesByPath = Object.create(null);
for (const [batch, paths] of Object.entries(batches)) {
  if (paths.length > 100) throw new Error('Split this batch before uploading: ' + batch);
  for (const file of paths) {
    const info = lstatSync(from(file));
    if (!info.isFile() || info.size > 25 * 1024 ** 2) throw new Error('Check upload file: ' + file);
    const dest = join(target, batch, file);
    mkdirSync(dirname(dest), { recursive: true });
    const key = folder + '/' + file;
    if (Object.hasOwn(filesByPath, key)) throw Error('Duplicate public path: ' + file);
    const data = file === 'package.json'
      ? Buffer.from(JSON.stringify(pkg, null, 2)+'\n') : readFileSync(from(file));
    writeFileSync(dest, data, { flag: 'wx' });
    filesByPath[key] = data;
  }
  console.log(batch, paths.length, 'files');
}
// Use a fixed local ZIP timestamp so a fresh checkout can reproduce the archive.
const bytes = zipSync(filesByPath, { level: 6, mtime: new Date(2000, 0, 1) });
const unpacked = unzipSync(bytes);
for (const [key, data] of Object.entries(filesByPath)) {
  if (!unpacked[key] || !data.equals(unpacked[key])) throw Error('ZIP verification failed: ' + key);
}
writeFileSync(archive, bytes, { flag: 'wx' });
console.log('Release:', archive, Object.keys(filesByPath).length, 'files');
console.log('SHA-256:', createHash('sha256').update(bytes).digest('hex'));
console.log('Upload the contents of each folder at the repository root:', target);
