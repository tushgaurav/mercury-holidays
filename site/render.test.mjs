import contact from '../src/contact.json' with { type: 'json' }
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { pages, render } from './render.mjs'
import { crawlFiles, siteOrigin, socialId } from './metadata.mjs'
import editorial from '../src/editorial.json' with { type: 'json' }
const shell = readFileSync('index.html', 'utf8')
const origin = 'https://travel.example'
const routes = pages()
const publicPages = routes.filter((p) => p.path !== '/404.html')

test('unique metadata, structured data, social images and crawlable HTML for every public page', () => {
  for (const field of ['path', 'title', 'description'])
    assert.equal(new Set(publicPages.map((p) => p[field])).size, publicPages.length)
  const files = crawlFiles(routes, origin)
  assert.ok(files['/robots.txt'].includes(origin + '/sitemap.xml'))
  assert.ok(!files['/sitemap.xml'].includes('404.html'))
  for (const page of publicPages) {
    const html = render(shell, page, origin)
    const url = origin + page.path
    assert.equal(html.match(/<h1\b/g)?.length, 1, page.path)
    assert.equal(html.match(/class="brand"[^>]*><svg/g)?.length, 2)
    assert.ok(files['/sitemap.xml'].includes('<loc>' + url + '</loc>'))
    assert.ok(html.includes('rel="canonical" href="' + url + '"'))
    assert.ok(html.includes('property="og:url" content="' + url + '"'))
    assert.ok(!html.includes('localhost'))
    const image = '/social/' + socialId(page) + '.jpg'
    assert.ok(html.includes('property="og:image" content="' + origin + image + '"'))
    assert.ok(html.includes('name="twitter:image" content="' + origin + image + '"'))
    assert.ok(existsSync('public' + image))
    const json = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1])
    assert.equal(json['@graph'].at(-1).url, url)
    if (page.trip) assert.equal(json['@graph'].at(-1).mainEntity.itinerary.itemListElement.length, 4)
  }
})
test('internal links, anchors and templates resolve without JavaScript', () => {
  for (const page of routes) {
    const html = render(shell, page, origin)
    assert.doesNotMatch(
      html,
      /<!--(?:meta|content|questions|cards|header|options|first-\w+|temple|footer-photo|total)-->|{{first-id}}/,
    )
    assert.doesNotMatch(html, /{{contact\./)
    assert.ok(html.includes('href="mailto:' + contact.planningEmail + '"'))
    assert.ok(html.includes('href="tel:' + contact.phone.replaceAll(' ', '') + '"'))
    assert.ok(html.includes('href="https://wa.me/' + contact.phone.replace(/\D/g, '') + '"'))
    for (const [, link] of html.matchAll(/<a\s[^>]*?href="([/#][^"]*)"/g)) {
      if (link.startsWith('#')) assert.ok(html.includes('id="' + link.slice(1) + '"'), link)
      else if (link.endsWith('.pdf')) {
        assert.equal(link, '/itineraries/mercury-' + page.trip.id + '.pdf')
        assert.equal(
          readFileSync('public' + link)
            .subarray(0, 5)
            .toString(),
          '%PDF-',
        )
      } else
        assert.ok(
          publicPages.some((p) => p.path === link),
          link,
        )
    }
  }
})
test('all destination plans have consecutive days within the advertised range and select the right quote', () => {
  const guides = routes.filter((p) => p.trip)
  assert.equal(guides.length, 6)
  for (const page of guides) {
    const t = page.trip
    assert.ok(
      render(shell, page, origin).includes(
        '<option selected>' + t.name.replaceAll('&', '&amp;') + '</option>',
      ),
    )
    const days = editorial.guides[t.id].days
    assert.equal(days.length, t.route.length)
    let end = 0
    for (const day of days) {
      const [first, last = first] = day.match(/\d+/g).map(Number)
      assert.equal(first, end + 1)
      assert.ok(last >= first)
      end = last
    }
    const [min, max] = t.days.split('–').map(Number)
    assert.ok(end >= min && end <= max)
  }
  for (let i = 1; i <= 12; i++) assert.ok(guides.some((p) => p.trip.months.includes(i)))
})
test('canonical configuration accepts only web origins', () => {
  assert.equal(siteOrigin(origin + '/'), origin)
  for (const invalid of [
    'https://travel.example/a',
    'ftp://travel.example',
    'https://name:pass@travel.example',
    'not a URL',
  ])
    assert.throws(() => siteOrigin(invalid))
})
