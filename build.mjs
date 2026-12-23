/** Standalone 3D Christmas Snow Globe builder. Outputs a single self-contained index.html. */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const dir = fileURLToPath(new URL('.', import.meta.url));
process.chdir(dir);

const base64 = (p) => fs.readFileSync(p).toString('base64');

const script = await build({
  absWorkingDir: dir,
  entryPoints: ['src/main.js'],
  format: 'iife',
  bundle: true,
  minify: true,
  write: false,
  loader: { '.mp3': 'base64', '.txt': 'text' },
  target: ['chrome105', 'edge105', 'safari16'],
  metafile: true,
});

const inputs = Object.keys(script.metafile.inputs).filter((n) => !n.includes('node_modules/'));
const font = base64('assets/fonts/allura-latin-400-normal.woff2');
const license = fs.readFileSync('assets/fonts/Allura-OFL.txt', 'utf8');

const html = fs.readFileSync('template.html', 'utf8')
  .replace('/*__ALLURA_LICENSE__*/', () => '/*\n' + license + '\n*/')
  .replace('__ALLURA_WOFF2__', () => font)
  .replace('<!--__APP_BUNDLE__-->', () => '<script>' + script.outputFiles[0].text.replace(/<\/script/gi, '<\\/script') + '</script>');

if (html.split('file:gift.txt').length !== 2) throw Error('Expected one editable gift marker');
fs.writeFileSync('index.html', html);
console.log('Built standalone index.html:', fs.statSync('index.html').size, 'bytes');
console.log('Bundled modules:', inputs.join(' '));
