import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { pages, render } from './render.mjs'

const shell = await readFile('dist/index.html', 'utf8')
if (!shell.includes('<!--content-->')) throw new Error('Missing content slot')
for (const page of pages()) {
  const file = join('dist', page.path, page.path.endsWith('/') ? 'index.html' : '')
  await mkdir(dirname(file), { recursive: true })
  await writeFile(file, render(shell, page))
  console.log('Generated ' + file)
}
