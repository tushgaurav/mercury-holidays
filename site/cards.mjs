import { chromium } from 'playwright'
import { mkdir, readFile } from 'node:fs/promises'
import { pages } from './render.mjs'
import { escape, socialId } from './metadata.mjs'

const asset = async (file, type) =>
  'data:' + type + ';base64,' + (await readFile(file)).toString('base64')
const mark = await readFile('public/mercury.svg', 'utf8')
const dm = await asset(
  'node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2',
  'font/woff2',
)
const mont = await asset(
  'node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-italic.woff2',
  'font/woff2',
)
const styles = `
@font-face{font-family:dm;src:url(${dm});font-weight:100 1000}
@font-face{font-family:mont;src:url(${mont});font-weight:100 900;font-style:italic}
body{margin:0;color:white;font:500 30px dm}
main{height:630px;display:flex;flex-direction:column;box-sizing:border-box;padding:52px 64px 54px}
header{display:flex;align-items:center;gap:15px;font:italic 650 34px mont;letter-spacing:-.05em}
header svg{width:85px}
h1{margin:auto 0 0 -.04em;font:470 154px/.99 dm;letter-spacing:-.073em;white-space:nowrap}
p{margin:24px 0 0;letter-spacing:-.024em}
`
const brand = mark.replace('#154d40', '#ffffff')
const covers = {
  home: ['films/vietnam', 'You pack, we plan.', 'Private holidays across Asia'],
  about: ['images/japan', 'About us', 'The people behind your holiday'],
  destinations: ['films/bali', 'Destinations', 'Six routes across Asia'],
  'holiday-finder': ['images/vietnam', 'Find my holiday', 'Five questions. Three trips across Asia.'],
  contact: ['images/bali', 'Contact us', 'Talk to a travel planner'],
  faq: ['films/kashmir', 'Trip planning FAQs', 'From your first enquiry to the journey home'],
  privacy: ['images/fuji', 'Privacy policy', 'How we handle your enquiry'],
  terms: ['films/singapore', 'Website terms', 'Planning and enquiries'],
}
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  const tab = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await mkdir('public/social', { recursive: true })
  for (const page of pages()) {
    if (page.path === '/404.html') continue
    const id = socialId(page)
    const t = page.trip
    const [src, heading, line] = t
      ? ['images/' + id, t.name, t.days + ' days  ·  From US$' + t.price]
      : covers[id]
    const photo = await asset('public/' + src + '.jpg', 'image/jpeg')
    await tab.setContent(`<style>${styles}main{background:linear-gradient(#021610a8,transparent 44%,#011913ce),url("${photo}") center ${id === 'bali' ? 45 : 52}% /cover}</style>
      <main><header>${brand}Mercury Holidays</header><h1>${escape(heading)}</h1><p>${escape(line)}</p></main>`)
    await tab.evaluate(async () => {
      await document.fonts.ready
      const title = document.querySelector('h1')
      let size = 154
      while (title.scrollWidth > title.clientWidth && size > 72) title.style.fontSize = --size + 'px'
    })
    await tab.screenshot({ path: 'public/social/' + id + '.jpg', quality: 88 })
  }
  for (const [file, size] of [
    ['logo', 512],
    ['apple-touch-icon', 180],
  ]) {
    await tab.setViewportSize({ width: size, height: size })
    await tab.setContent(
      '<style>body{background:#fbfaf7;margin:0;display:grid;place-items:center}svg{width:84%}</style>' +
        mark,
    )
    await tab.screenshot({ path: 'public/social/' + file + '.png' })
  }
} finally {
  await browser.close()
}
