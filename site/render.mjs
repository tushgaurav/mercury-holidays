import { finder } from './finder.mjs'
import { routeMap, photos } from './guide.mjs'
import contact from '../src/contact.json' with { type: 'json' }
import { escape, guidePath, metadata, siteOrigin } from './metadata.mjs'
import editorial from '../src/editorial.json' with { type: 'json' }
import { information } from './information.mjs'
import { readFileSync } from 'node:fs'
import trips from '../src/trips.json' with { type: 'json' }

const details = {
  ...contact,
  tel: contact.phone.replaceAll(' ', ''),
  secondTel: contact.secondPhone.replaceAll(' ', ''),
  whatsapp: contact.phone.replace(/\D/g, ''),
}

function template(file) {
  return readFileSync(new URL(file, import.meta.url), 'utf8')
}
const emblem = template('../public/mercury.svg')
  .replace('#154d40', 'currentColor')
  .replace('<svg ', '<svg aria-hidden="true" ')
const header = template('header.html')
const questions = template('questions.html')
const first = trips[0]
const home = template('home.html')
  .replace('<!--questions-->', questions)
  .replaceAll('{{first-id}}', first.id)
  .replace('<!--first-place-->', escape(first.name))
  .replace('<!--first-location-->', escape(first.location))
  .replace('<!--first-facts-->', first.days + ' days <i></i> From $' + first.price)
  .replace('<!--total-->', String(trips.length).padStart(2, '0'))
const months = Array.from({ length: 12 }, (_, i) =>
  new Date(2026, i, 1).toLocaleString('en-GB', { month: 'long' }),
)
const arrow = '<svg aria-hidden="true"><use href="#diagonal"/></svg>'
function photo(id, sizes, alt = '', priority = false) {
  const widths = id === 'fuji' ? [800, 1200, 2000] : [480, 800, 1200]
  const srcset = widths.map((width) => `/optimized/${id}-${width}.webp ${width}w`).join(', ')
  return `<img src="/images/${id}.jpg" srcset="${srcset}" sizes="${sizes}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'} alt="${escape(alt)}">`
}
const cards = (directory = false) =>
  trips
    .map(
      (t) => `
  <a class="trip" data-months="${t.months.join(',')}" href="${guidePath(t)}">
    <div class="photo">${photo(t.id, '(max-width: 680px) 90vw, (max-width: 1000px) 46vw, 31vw')}</div>
    <div class="trip-name">${directory ? '<h2>' : '<h3>'}${escape(t.name)}${directory ? '</h2>' : '</h3>'}${arrow}</div>
    <span class="facts">${t.days} days <i></i> From $${t.price}</span>
    ${directory ? `<span class="when">${t.season}</span>` : ''}
  </a>`,
    )
    .join('')
const plan = (label) => `<button class="pill green" data-plan>${label} ${arrow}</button>`
function guide(t) {
  const guide = editorial.guides[t.id]
  const [min, max] = t.days.split('–')
  const estimate = template('estimate.html')
    .replace('{{min}}', min)
    .replace('{{max}}', max)
    .replace('{{days}}', guide.days.at(-1).match(/\d+$/)[0])
    .replace('{{price}}', t.price)
  const next = trips[(trips.indexOf(t) + 1) % trips.length]
  return `
    <div class="cover" data-place="${t.id}">
      <picture>
        <source media="(max-aspect-ratio: 3/5) and (max-width: 680px)" srcset="/optimized/${t.id}-portrait.webp">
        ${photo(t.id, '100vw', '', true)}
      </picture>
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
      <div><span>Starting price</span><strong class="starting-price" data-price="${t.price.replaceAll(',', '')}">US$${t.price}</strong><a class="estimate-link" hidden href="#estimate">Estimate cost</a></div>
      <div><span>Best time to go</span><strong>${t.season}</strong></div>
      ${plan('Get a quote')}
    </div>
    <section class="journey space">
      <div class="route-intro"><h2>Suggested itinerary</h2><p>${escape(guide.lead)}</p>
      <div class="route-actions"><button class="share text-link" aria-live="polite"><svg viewBox="0 0 24 24"><path d="M8 9H5v12h14V9h-3M12 15V2m-5 5 5-5 5 5"/></svg><span>Share itinerary</span></button>
      <a class="text-link" href="/itineraries/mercury-${t.id}.pdf" download><svg viewBox="0 0 24 24"><path d="M4 15v5h16v-5M12 3v12m-5-5 5 5 5-5"/></svg> Download PDF</a></div>
      ${routeMap(t, guide.days)}
      </div>
      <ol class="route">${t.route
        .map(
          ([place, detail], i) => `
        <li><span>${guide.days[i]}</span><div><h3>${escape(place)}</h3><p>${escape(detail)}</p></div></li>`,
        )
        .join('')}
      </ol>
    </section>
    ${photos(t)}
    <section class="tips space">
      <div><img loading="lazy" src="/optimized/${t.id}-scene.webp" alt=""><h2>When to go</h2><p>${escape(guide.season)}</p></div>
      <div><h2>Travel notes</h2>
        ${guide.tips.map(([q, a]) => `<details><summary>${escape(q)}</summary><p>${escape(a)}</p></details>`).join('')}
        ${plan('Plan my trip')}
      </div>
    </section>
    ${estimate}
    <a href="${guidePath(next)}" class="next-trip">
      ${photo(next.id, '(max-width: 480px) 480px, 100vw')}
      <div><span>Next destination</span><strong>${escape(next.name)}</strong></div>
      <svg><use href="#arrow"/></svg>
    </a>`
}

function about({ lead, paragraphs, principles }) {
  return `<!--header--><section class="about-page space">
    <h1>About us</h1>
    <div class="story"><div><p class="lead">${escape(lead)}</p>
      ${paragraphs.map((p) => `<p>${escape(p)}</p>`).join('')}
      ${plan('Talk to a planner')}</div>
      ${photo('japan', '(max-width: 1000px) 90vw, 46vw', 'Two travellers exploring Kyoto’s streets at dusk', true)}</div>
    </section>
    <section class="promise space"><h2>You pack, we plan.</h2>
    <ol class="steps">${principles.map(([h, p]) => `<li><h3>${escape(h)}</h3><p>${escape(p)}</p></li>`).join('')}</ol>
    </section>`
}

export function pages() {
  return [
    {
      path: '/',
      title: 'Tailor-made holidays in Asia',
      description:
        'Plan a private holiday in Japan, Bali, Vietnam, Kashmir, Singapore or the Andaman Islands with Mercury Holidays. Explore routes and request a personalised quote.',
      content: home.replace('<!--cards-->', cards()),
    },
    {
      path: '/destinations/',
      title: 'Explore our destinations in Asia',
      description:
        'Compare trips across Asia by season, price and length. Explore six sample itineraries and tailor the dates and stops to your plans.',
      content: `
      <!--header--><section class="directory space"><div class="section-head">
      <h1>Destinations</h1><p>Compare routes, starting prices and the best time to visit each place.</p></div>
      <div class="filter" hidden>
        <label>Travel month<select id="month"><option value="">Any month</option>${months.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('')}</select></label>
        <span role="status"></span>
      </div>
      <div class="trips">${cards(true)}</div><!--finder-link--></section>`,
    },
    {
      path: '/holiday-finder/',
      title: 'Find my holiday in Asia',
      description:
        'Take our five-question holiday finder to compare routes in Asia by travel month, length, interests and budget. Get a shortlist of three trips.',
      content: finder(),
    },
    ...trips.map((t) => ({
      path: guidePath(t),
      trip: t,
      title: t.name + ' holidays & itinerary',
      description: editorial.guides[t.id].meta,
      content: guide(t),
    })),
    {
      path: '/about/',
      title: 'About us',
      description:
        'See how Mercury Holidays plans private trips in Asia, from choosing the route and comparing hotels to finding help while you travel.',
      content: about(editorial.about),
    },
    {
      path: '/contact/',
      title: 'Contact our travel planners',
      description:
        'Reach Mercury Holidays by phone, WhatsApp or email. Share a trip idea, ask for a personalised quote or contact your planner while travelling.',
      content: template('contact.html').replace(
        '<!--temple-->',
        photo(
          'bali',
          '(max-width: 1000px) 90vw, 46vw',
          'A lakeside temple in Bali reflected in the water',
          true,
        ),
      ),
    },
    {
      path: '/faq/',
      title: 'Trip planning FAQs',
      description:
        'Get answers about private holidays, pricing, flexible dates, itinerary changes, payment and support during your trip with Mercury Holidays.',
      content: template('faq.html').replace('<!--questions-->', questions),
    },
    ...information,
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

export function render(shell, page, origin = siteOrigin()) {
  const meta = metadata(page, origin)
  let html = shell
    .replace(
      '<!--meta-->',
      meta + (page.path === '/' ? `<link rel="preload" as="image" href="/films/${first.id}.jpg">` : ''),
    )
    .replace('<!--content-->', page.content.replace('<h1', '<h1 id="content" tabindex="-1"'))
    .replace(
      '<!--finder-link-->',
      `<div class="find-link"><h3>Not sure where to go?</h3><a class="pill green" href="/holiday-finder/">Find my holiday ${arrow}</a></div>`,
    )
    .replace('<!--footer-photo-->', photo('fuji', '100vw'))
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
    .replace(
      '<!--chat-->',
      `<a class="chat" href="https://wa.me/${details.whatsapp}?text=${encodeURIComponent('Hello Mercury Holidays, I’d like to plan a holiday' + (page.trip ? ' in ' + page.trip.name : '') + '. Could we discuss the options?')}" target="_blank" rel="noopener" aria-label="Chat on WhatsApp"><img src="/whatsapp.svg" width="26" height="26" alt=""><span>Chat on WhatsApp</span></a>`,
    )
    .replaceAll(/{{contact\.(\w+)}}/g, (_, key) => escape(details[key]))
  if (page.path !== '/')
    html = html
      .replace(/<!--footer-start-->[\s\S]*?<!--footer-end-->/, '')
      .replace('<footer id="contact" class="space">', '<footer id="contact" class="space compact">')
  if (page.path === '/contact/')
    html = html.replace(/<div class="contact-info">[\s\S]*?(?=<div class="footer-links")/, '')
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
