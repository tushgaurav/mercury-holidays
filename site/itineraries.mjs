import { chromium } from 'playwright'
import { readFile, mkdir } from 'node:fs/promises'
import { escape } from './metadata.mjs'
import trips from '../src/trips.json' with { type: 'json' }
import contact from '../src/contact.json' with { type: 'json' }
import editorial from '../src/editorial.json' with { type: 'json' }

const data = async (path, type = 'image/jpeg') =>
  'data:' + type + ';base64,' + (await readFile(path)).toString('base64')
const font = async (name) =>
  data(
    'node_modules/@fontsource-variable/' + name.split('-latin')[0] + '/files/' + name + '.woff2',
    'font/woff2',
  )
const logo = (await readFile('public/mercury.svg', 'utf8')).replace('#154d40', 'currentColor')
const brand = `<div class="brand">${logo}Mercury Holidays</div>`
const style = `
@page{size:A4;margin:0}
@font-face{font-family:DM;src:url(${await font('dm-sans-latin-wght-normal')});font-weight:100 900}
@font-face{font-family:DM;src:url(${await font('dm-sans-latin-ext-wght-normal')});font-weight:100 900;unicode-range:U+0100-024F,U+1E00-1EFF}
@font-face{font-family:Mont;src:url(${await font('montserrat-latin-wght-italic')});font-weight:100 900;font-style:italic}
*{box-sizing:border-box;margin:0}
body{color:#10372f;background:#fbfaf7;font:16px/1.42 DM,sans-serif}
article{position:relative;width:210mm;height:296mm;break-after:page}
article:last-child{break-after:auto}
header,main,footer{padding:0 52px}
header,footer,.brand,.facts,.mast,.contact{display:flex;align-items:center;justify-content:space-between}
header{height:330px;color:white;flex-direction:column;align-items:flex-start;padding-block:33px;position:relative;isolation:isolate}
header:after,header img{position:absolute;inset:0;z-index:-1;content:"";width:100%;height:100%;object-fit:cover}
header:after{background:linear-gradient(#041f1bae,transparent 46%,#041f1bba)}
.brand{font:italic 650 21px Mont;letter-spacing:-.05em;gap:9px}
.brand svg{width:52px}
h1,h2,h3{font-weight:520;line-height:1.06;letter-spacing:-.048em}
h1{font-size:82px;letter-spacing:-.073em}
h2{font-size:41px;margin:27px 0 18px}
h3{font-size:22px;margin-bottom:6px;letter-spacing:-.035em}
.facts{border-bottom:1px solid #cdd7d0;padding:23px 0;font-size:17px;font-weight:600}
small{display:block;color:#465e52;font-size:13px;letter-spacing:0;font-weight:440;margin-bottom:4px}
p{color:#394f46}
.leg{display:grid;grid-template-columns:118px 1fr;gap:12px;padding:16px 0;border-top:1px solid #cdd7d0}
.leg span{font-weight:550}
footer{position:absolute;bottom:0;width:100%;font-size:14px;padding-bottom:30px;color:#485d55}
.mast{height:98px}
.scene{width:100%;height:197px;object-fit:cover;border-radius:10px}
.tip{padding:10px 0;border-top:1px solid #cdd7d0}
.tip h3{font-size:19px}
.contact{margin-top:22px;gap:14px;background:#10372f;color:white;padding:22px 25px;border-radius:10px}
.contact strong{font-size:23px;font-weight:500;letter-spacing:-.035em}
.contact a{color:inherit;text-decoration:none}
.contact div:last-child{text-align:right}
`
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH })
try {
  await mkdir('public/itineraries', { recursive: true })
  const page = await browser.newPage({ viewport: { width: 794, height: 2238 } })
  for (const t of trips) {
    const g = editorial.guides[t.id]
    const name = escape(t.name)
    const footer = (i) =>
      `<footer><span>Mercury Holidays &nbsp; / &nbsp; ${name}</span><span>0${i} &nbsp; / &nbsp; 02</span></footer>`
    await page.setContent(`<!doctype html><html lang="en"><title>${name} itinerary | Mercury Holidays</title><style>${style}</style>
   <article><header><img src="${await data('public/images/' + t.id + '.jpg')}" alt="">${brand}
   <h1 style="font-size:${t.id === 'andaman' ? 64 : 90}px">${name}</h1></header>
   <main><div class="facts"><div><small>Trip length</small>${t.days} days</div><div><small>Starting price</small>US$${t.price}</div><div><small>Best time to go</small>${t.season}</div></div>
   <h2>Suggested itinerary</h2>
   ${t.route.map(([place, desc], i) => `<div class="leg"><span>${g.days[i]}</span><div><h3>${escape(place)}</h3><p>${escape(desc)}</p></div></div>`).join('')}
   <small style="margin-top:20px">This is a sample route. Your dates, hotels and group size will shape the final quote.</small></main>${footer(1)}</article>
   <article><main><div class="mast">${brand}<span>You pack, we plan.</span></div>
   <img class="scene" src="${await data('public/films/' + t.id + '.jpg')}" alt="">
   <h2>When to go</h2><p>${escape(g.season)}</p>
   <h2>Travel notes</h2>
   ${g.tips.map(([q, a]) => `<div class="tip"><h3>${escape(q)}</h3><p>${escape(a)}</p></div>`).join('')}
   <div class="contact"><div><strong>Make this trip yours</strong><br>Ask for a personalised quote.</div>
   <div><a href="mailto:${contact.planningEmail}">${contact.planningEmail}</a><br><a href="tel:${contact.phone.replaceAll(' ', '')}">${contact.phone}</a></div></div>
   </main>${footer(2)}</article></html>`)
    await page.evaluate(async () => {
      await document.fonts.ready
      for (const sheet of document.querySelectorAll('article')) {
        const bottom = sheet.querySelector('main').getBoundingClientRect().bottom
        if (
          bottom > sheet.querySelector('footer').getBoundingClientRect().top - 12 ||
          sheet.scrollWidth > sheet.clientWidth
        )
          throw Error('Check page fit for ' + document.title)
      }
    })
    await page.pdf({
      path: 'public/itineraries/mercury-' + t.id + '.pdf',
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
    })
    console.log('Prepared ' + t.name)
  }
} finally {
  await browser.close()
}
