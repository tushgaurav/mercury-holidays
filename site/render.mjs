import { readFileSync } from 'node:fs'
import trips from '../src/trips.json' with { type: 'json' }

function template(file) {
  return readFileSync(new URL(file, import.meta.url), 'utf8')
}
const emblem = template('../public/mercury.svg')
  .replace('#154d40', 'currentColor')
  .replace('<svg ', '<svg aria-hidden="true" ')
const header = template('header.html')
const home = template('home.html')
const arrow = '<svg aria-hidden="true"><use href="#diagonal"/></svg>'
export const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
export const guidePath = (t) => '/destinations/' + t.id + '/'
const cards = trips
  .map(
    (t) => `
  <a class="trip" href="${guidePath(t)}">
    <div class="photo"><img src="/images/${t.id}.jpg" loading="lazy" alt=""></div>
    <div class="trip-name"><h3>${escape(t.name)}</h3>${arrow}</div>
    <span class="facts">${t.days} days <i></i> From $${t.price}</span>
  </a>`,
  )
  .join('')
const plan = (label) => `<button class="pill green" data-plan>${label} ${arrow}</button>`
function guide(t) {
  const next = trips[(trips.indexOf(t) + 1) % trips.length]
  return `
    <div class="cover" data-place="${t.id}">
      <img src="/images/${t.id}.jpg" alt="" fetchpriority="high">
      <!--header-->
      <div class="guide-heading">
        <a class="back" href="/destinations/"><svg><use href="#arrow"/></svg>All destinations</a>
        <h1>${escape(t.name)}</h1>
      </div>
      <button class="watch pill outline" data-film="${t.id}">
        <svg viewBox="0 0 24 24"><path d="M6 3 21 12 6 21Z" fill="currentColor" stroke="none"/></svg> Watch film
      </button>
    </div>
    <div class="guide-overview">
      <div><span>Trip length</span><strong>${t.days} days</strong></div>
      <div><span>Starting price</span><strong>US$${t.price}</strong></div>
      <div><span>Best time to go</span><strong>${t.season}</strong></div>
      ${plan('Get a quote')}
    </div>
    <section class="journey space">
      <div class="route-intro"><h2>Suggested itinerary</h2><p>${escape(t.intro)}</p></div>
      <ol class="route">${t.route
        .map(
          ([place, detail], i) => `
        <li><span>0${i + 1}</span><div><h3>${escape(place)}</h3><p>${escape(detail)}</p></div></li>`,
        )
        .join('')}
      </ol>
    </section>
    <a href="${guidePath(next)}" class="next-trip">
      <img src="/images/${next.id}.jpg" loading="lazy" alt="">
      <div><span>Next destination</span><strong>${escape(next.name)}</strong></div>
      <svg><use href="#arrow"/></svg>
    </a>`
}

export function pages() {
  return [
    {
      path: '/',
      title: 'Tailor-made holidays in Asia',
      description:
        'Plan a private holiday in Japan, Bali, Vietnam, Kashmir, Singapore or the Andaman Islands with Mercury Holidays. Explore routes and request a personalised quote.',
      content: home.replace('<!--cards-->', cards),
    },
    {
      path: '/destinations/',
      title: 'Explore our destinations in Asia',
      description:
        'Compare trips across Asia by season, price and length. Explore six sample itineraries and tailor the dates and stops to your plans.',
      content: `
      <!--header--><section class="directory space"><div class="section-head">
      <h1>Destinations</h1><p>Compare routes, starting prices and the best time to visit each place.</p></div>
      <div class="trips">${cards.replaceAll('<h3>', '<h2>').replaceAll('</h3>', '</h2>')}</div></section>`,
    },
    ...trips.map((t) => ({
      path: guidePath(t),
      trip: t,
      title: t.name + ' holidays & itinerary',
      description: t.intro,
      content: guide(t),
    })),
    {
      path: '/404.html',
      title: 'Page not found',
      description: 'Find a trip with Mercury Holidays.',
      content: `
      <!--header--><section class="missing space"><h1>Page not found</h1>
      <p>This address may have changed. You can still find all our routes in one place.</p>
      <a class="pill green" href="/destinations/">Browse destinations ${arrow}</a></section>`,
    },
  ]
}

export function render(shell, page) {
  const meta = `<title>${escape(page.title)} | Mercury Holidays</title>
    <meta name="description" content="${escape(page.description)}">`
  let html = shell
    .replace(
      '<!--meta-->',
      meta + (page.path === '/' ? '<link rel="preload" as="image" href="/films/vietnam.jpg">' : ''),
    )
    .replace('<!--content-->', page.content)
    .replace(
      '<!--header-->',
      header.replace('href="' + page.path + '"', 'aria-current="page" href="' + page.path + '"'),
    )
    .replace(
      '<!--options-->',
      trips
        .map((t) => `<option ${t === page.trip ? 'selected' : ''}>${escape(t.name)}</option>`)
        .join(''),
    )
  if (page.path !== '/')
    html = html
      .replace(/<!--footer-start-->[\s\S]*?<!--footer-end-->/, '')
      .replace('<footer id="contact" class="space">', '<footer id="contact" class="space compact">')
  let id = 0
  return html.replaceAll(/(<a [^>]*class="brand"[^>]*>)<\/a\s*>/g, (_, tag) => {
    id++
    return (
      tag +
      emblem.replaceAll('orbit', 'orbit' + id).replaceAll('sun', 'sun' + id) +
      '<span>Mercury Holidays</span></a>'
    )
  })
}
