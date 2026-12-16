import contact from '../src/contact.json' with { type: 'json' }
import trips from '../src/trips.json' with { type: 'json' }

export const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
export const guidePath = (t) => '/destinations/' + t.id + '/'
export const localOrigin = 'http://localhost:4173'

export function siteOrigin(value = process.env.SITE_URL || process.env.URL || localOrigin) {
  const url = new URL(value)
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.pathname !== '/' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  )
    throw new Error('Set SITE_URL to a public HTTP(S) origin with no path')
  return url.origin
}

export function requestOrigin(req) {
  // With a configured production origin, incoming hosts never change canonical links.
  if (process.env.SITE_URL || process.env.URL) return siteOrigin()
  const host = req.get('host')
  if (!host || !/^[a-z0-9.-]+(:\d{1,5})?$/i.test(host)) return localOrigin
  const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(host)
  try {
    return siteOrigin((local ? 'http://' : 'https://') + host)
  } catch {
    return localOrigin
  }
}

export const socialId = (page) => page.trip?.id || page.path.split('/')[1] || 'home'
const pageTypes = {
  '/about/': 'AboutPage',
  '/contact/': 'ContactPage',
  '/destinations/': 'CollectionPage',
}

function schema(page, origin, photo) {
  const url = origin + page.path
  const agency = {
    '@type': 'TravelAgency',
    '@id': origin + '/#agency',
    name: 'Mercury Holidays',
    url: origin + '/',
    logo: origin + '/social/logo.png',
    slogan: 'You pack, we plan.',
    email: contact.planningEmail,
  }
  const site = {
    '@type': 'WebSite',
    '@id': origin + '/#site',
    url: origin + '/',
    name: agency.name,
    publisher: { '@id': agency['@id'] },
    inLanguage: 'en',
  }
  const document = {
    '@type': pageTypes[page.path] || 'WebPage',
    '@id': url + '#page',
    url,
    name: page.title,
    description: page.description,
    image: photo,
    isPartOf: { '@id': site['@id'] },
    inLanguage: 'en',
  }
  if (page.path !== '/') {
    const crumbs = [['Home', '/']]
    if (page.trip) crumbs.push(['Destinations', '/destinations/'])
    crumbs.push([page.trip?.name || page.title, page.path])
    document.breadcrumb = {
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map(([name, path], i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name,
        item: origin + path,
      })),
    }
  }
  if (page.trip) {
    const t = page.trip
    document.mainEntity = {
      '@type': 'TouristTrip',
      name: t.name + ' holiday',
      url,
      description: page.description,
      image: origin + '/images/' + t.id + '.jpg',
      provider: { '@id': agency['@id'] },
      itinerary: {
        '@type': 'ItemList',
        itemListElement: t.route.map(([name, description], i) => ({
          '@type': 'ListItem',
          position: i + 1,
          item: { '@type': 'Place', name, description },
        })),
      },
    }
  } else if (page.path === '/destinations/') {
    document.mainEntity = {
      '@type': 'ItemList',
      itemListElement: trips.map((t, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: t.name,
        url: origin + guidePath(t),
      })),
    }
  }
  return JSON.stringify({
    '@context': 'https://schema.org',
    '@graph': [agency, site, document],
  }).replaceAll('<', '\\u003c')
}

export function metadata(page, origin) {
  const title = escape(page.title) + ' | Mercury Holidays'
  if (page.path === '/404.html')
    return `<title>${title}</title><meta name="robots" content="noindex,follow">`
  const description = escape(page.description)
  const url = origin + page.path
  const photo = origin + '/social/' + socialId(page) + '.jpg'
  const alt = page.trip
    ? escape(page.trip.name) + ' · ' + page.trip.days + ' days with Mercury Holidays'
    : title
  return `<title>${title}</title>
    <meta name="description" content="${description}">
    <meta name="robots" content="max-image-preview:large">
    <link rel="canonical" href="${url}">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Mercury Holidays">
    <meta property="og:locale" content="en_GB">
    <meta property="og:title" content="${title}">
    <meta property="og:description" content="${description}">
    <meta property="og:url" content="${url}">
    <meta property="og:image" content="${photo}">
    <meta property="og:image:type" content="image/jpeg">
    <meta property="og:image:width" content="1200">
    <meta property="og:image:height" content="630">
    <meta property="og:image:alt" content="${alt}">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title}">
    <meta name="twitter:description" content="${description}">
    <meta name="twitter:image" content="${photo}">
    <meta name="twitter:image:alt" content="${alt}">
    <script type="application/ld+json">${schema(page, origin, photo)}</script>`
}

export function crawlFiles(routes, origin) {
  const links = routes
    .filter((page) => page.path !== '/404.html')
    .map((page) => '  <url><loc>' + origin + page.path + '</loc></url>')
  return {
    '/sitemap.xml':
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      links.join('\n') +
      '\n</urlset>\n',
    '/robots.txt': 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n',
  }
}
