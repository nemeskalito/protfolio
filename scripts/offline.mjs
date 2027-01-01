import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { extname, resolve } from 'node:path'
import { build } from 'vite'
import vue from '@vitejs/plugin-vue'

// Use the same SFCs as Nuxt. This second entry avoids file:// module or fetch
// requests, so a downloaded preview does not need a local HTTP server.
const bundle = await build({
  configFile: false,
  plugins: [vue()],
  define: {
    'process.env.NODE_ENV': JSON.stringify('production'),
    __VUE_OPTIONS_API__: 'true',
    __VUE_PROD_DEVTOOLS__: 'false',
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: 'false',
  },
  build: {
    target: 'es2022',
    write: false,
    cssCodeSplit: false,
    lib: { entry: resolve('scripts/standalone.ts'), name: 'Portfolio', formats: ['iife'] },
    rolldownOptions: { output: { codeSplitting: false } },
  },
})
const output = [bundle].flat().flatMap(b => b.output)
const scripts = output.filter(file => file.type === 'chunk')
if (scripts.length !== 1) throw Error('Offline preview requires one script.')
const script = scripts[0].code.replace(/<\/script/gi, '<\\/script')
const css = output.filter(file => file.fileName.endsWith('.css')).map(file => file.source).join('\n')
const mime = { '.mp3': 'audio/mpeg', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ttf': 'font/ttf', '.pdf': 'application/pdf', '.svg':'image/svg+xml' }
let html = '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
  '<meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#090c21">' +
  '<link rel="icon" href="/media/igor.jpg"><title>Igor Borisenko — Frontend Developer</title>' +
  '<style>' + css + '</style></head><body><div id="portfolio"></div><script>' + script + '</script></body></html>'
for (const path of new Set(html.match(/\/(?:media\/[\w.-]+\.(?:jpg|webp|ttf|pdf|mp3))/g))) {
  const blob = await readFile('public' + path)
  html = html.replaceAll(path, 'data:' + mime[extname(path)] + ';base64,' + blob.toString('base64'))
}
if (!html.includes('data:audio/mpeg') || !html.includes('data:image/webp') || !html.includes('data:application/pdf') || !html.includes('data:font/ttf')) throw Error('Missing media')
const license = await readFile('public/media/OFL.txt', 'utf8') + '\n' + await readFile('public/NOTICE.txt', 'utf8')
html = html.replace('</body>', '<!-- ' + license.replaceAll('--','- -') + ' --></body>')
await mkdir('offline', { recursive: true })
await writeFile('offline/Igor-Borisenko-Portfolio.html', html)
console.log('Offline HTML bytes:', Buffer.byteLength(html))
