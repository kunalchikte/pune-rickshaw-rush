// Bundles the game into one self-contained file: docs/index.html
// (GitHub Pages can serve /docs directly, and double-clicking the file also works.)
import * as esbuild from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import http from 'node:http';

const serve = process.argv.includes('--serve');

async function build() {
  const js = await esbuild.build({
    entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife',
    target: ['es2020'], write: false, legalComments: 'none',
  });
  const css = await esbuild.build({
    entryPoints: ['src/style.css'], bundle: true, minify: true, write: false,
    loader: { '.woff2': 'dataurl' },
  });
  const html = await readFile('src/index.html', 'utf8');
  const out = html
    .replace('/*CSS*/', () => css.outputFiles[0].text)
    .replace('/*JS*/', () => js.outputFiles[0].text.replaceAll('</script', '<\\/script'));
  await mkdir('docs', { recursive: true });
  await writeFile('docs/index.html', out);
  return out;
}

const first = await build();
console.log(`docs/index.html  ${(first.length / 1024).toFixed(0)} KB`);

if (serve) {
  const port = process.env.PORT || 5173;
  http.createServer(async (_, res) => {
    try {
      const page = await build();
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
      res.end(page);
    } catch (e) {
      res.writeHead(500, { 'content-type': 'text/plain' });
      res.end(String(e));
    }
  }).listen(port, () => console.log(`Play at http://localhost:${port}  (rebuilds on every refresh)`));
}
