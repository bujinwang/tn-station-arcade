import { readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const load = (p) => readFileSync('dist/' + p, 'utf8')
const code = execFileSync(
  process.env.ESBUILD || 'esbuild',
  ['dist/app.js', '--bundle', '--minify', '--format=iife', '--target=es2021', '--legal-comments=inline'],
  { encoding: 'utf8', maxBuffer: 64e6 },
)
const html = load('index.html')
  .replace('<body>', '<body data-redaction>')
  .replace(
    '<link rel="stylesheet" href="./style.css">',
    () => '<style>' + load('style.css') + '</style>',
  )
  .replace(
    '<script type="module" src="./app.js"></script>',
    () => '<script>' + code.replace(/<\/script/gi, '<\\/script') + '</script>',
  )
const credits =
  '<!--\n' +
  load('vendor/three-LICENSE.txt') +
  '\n' +
  load('vendor/lucide-LICENSE.txt') +
  '\n' +
  load('vendor/qr-LICENSE.txt') +
  '\n-->'
writeFileSync(
  process.argv[2] || 'Station-Arcade.html',
  html.replace('</body>', () => credits + '\n</body>').replace(/[ \t]+$/gm, ''),
)
