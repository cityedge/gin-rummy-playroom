import { build } from 'esbuild';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const root = fileURLToPath(new URL('../', import.meta.url));
export async function buildStandalone(destination, {
  source = 'index.html', main = 'src/ui/app.mjs', entryTag,
  assets = ['daida/club','daida/chiyo','daida/tsubaki','daida/room','daida/back','daida/felt','daida/standings','characters/cast-v1']
} = {}) {
  destination ??= resolve(root, 'dist/gin_rummy.html');
  const result = await build({ absWorkingDir: root, entryPoints: [main], bundle: true,
    platform: 'browser', format: 'iife', target: ['es2022'], charset: 'utf8', write: false,
    minify: true, legalComments: 'none', metafile: true, sourcemap: false });
  if (result.outputFiles.length !== 1 || Object.values(result.metafile.outputs).some(o => o.imports.length)) {
    throw new Error('Standalone build must have exactly one script and no external imports');
  }
  let html = await readFile(resolve(root, source), 'utf8');
  // The downloadable HTML is often shared on its own. Keep the license with it.
  const license = (await readFile(resolve(root, 'LICENSE'), 'utf8')).trim();
  if (!html.includes('</head>') || !license || license.includes('-->')) throw new Error('Cannot embed license');
  html = html.replace('</head>', () => `<!--\n${license}\n-->\n</head>`);
  const styles = [...html.matchAll(/<link rel="stylesheet" href="\.\/(src\/[\w/-]+\.css)">/g)];
  let css = (await Promise.all(styles.map(([,file]) => readFile(resolve(root,file),'utf8')))).join('\n');
  for (const asset of assets) {
    const url = `../../assets/${asset}.png`;
    if (!css.includes(url)) throw new Error('Missing stylesheet reference: ' + url);
    const bytes = await readFile(resolve(root, 'assets', asset + '.png'));
    css = css.replaceAll(url, `data:image/png;base64,${bytes.toString('base64')}`);
  }
  if (/url\(\s*["']?(?!data:)/i.test(css.replaceAll('url("data:', 'url(data:'))) throw new Error('External CSS assets remain');
  // The offline build must never redirect back to itself.
  const entry = entryTag ?? html.match(/<script id="club-entry">[\s\S]*?<\/script>/)?.[0];
  if (!styles.length || !entry || !html.includes(entry) || /<\/style/i.test(css)) throw new Error('Unexpected HTML/CSS build input');
  // Replacement callbacks preserve literal $ characters in embedded source.
  const script = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  for (const [link] of styles.slice(1)) html = html.replace(link, '');
  html = html.replace(styles[0][0], () => `<style>\n${css}\n</style>`)
    .replace(entry, () => `<script>\n${script}\n</script>`);
  if (/<script\b[^>]*\bsrc\s*=|<link\b[^>]*\bhref\s*=/i.test(html)) throw new Error('External assets remain');
  await mkdir(dirname(destination), { recursive: true });
  await writeFile(destination, html, 'utf8');
  return { path: destination, bytes: Buffer.byteLength(html), sha256: createHash('sha256').update(html).digest('hex'),
    bundledModules: Object.keys(result.metafile.inputs).length };
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const result = await buildStandalone();
  console.log(JSON.stringify(result,null,2));
}
