import { crawlFiles, siteOrigin } from './metadata.mjs'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { pages, render } from './render.mjs'

const shell = await readFile('dist/index.html', 'utf8')
if (!shell.includes('<!--content-->')) throw new Error('Missing content slot')
const routes = pages()
const origin = siteOrigin()
for (const page of routes) {
  const file = join('dist', page.path, page.path.endsWith('/') ? 'index.html' : '')
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, render(shell, page, origin))
  console.log('Generated ' + file)
}

for (const [path, body] of Object.entries(crawlFiles(routes, origin))) {
  await writeFile(join('dist', path), body)
}
if (process.env.NETLIFY && process.env.CONTEXT !== 'production')
  await writeFile('dist/_headers', '/*\n  X-Robots-Tag: noindex\n')
