import points from '../src/map-points.json' with { type: 'json' }
import gallery from '../src/gallery.json' with { type: 'json' }
import { escape } from './metadata.mjs'

// Separate nearby pins on small maps. Thin leader lines point back to their actual locations.
const labels = {
  vietnam: [
    [34, 17],
    [61, 18],
  ],
  japan: [
    [88, 30],
    [70, 51],
    [25, 46],
    [12, 73],
  ],
  andaman: [null, [72, 14], [47, 26]],
  singapore: [
    [63, 12],
    [83, 26],
    [42, 24],
  ],
}
export function routeMap(t, days) {
  const dots = points[t.id]
  const positions = dots.map((point, i) => labels[t.id]?.[i] || point)
  const route = dots.map((p) => p.join(',')).join(' ')
  return `<div class="map-wrap" role="group" aria-label="Explore the route">
  <div class="map">
    <img loading="lazy" src="/maps/${t.id}.webp" alt="" width="1440" height="1050">
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      <polyline points="${route}" stroke="white" stroke-width="5"/>
      <polyline points="${route}" stroke-dasharray="5 5" stroke-width="2.5"/>
      ${positions.map(([x, y], i) => `<line x1="${x}" y1="${y}" x2="${dots[i][0]}" y2="${dots[i][1]}" stroke-width="1.4"/><circle cx="${dots[i][0]}" cy="${dots[i][1]}" r="1" />`).join('')}
    </svg>
    ${positions.map(([x, y], i) => `<button class="stop" style="left:${x}%;top:${y}%" aria-pressed="${!i}" aria-label="Stop ${i + 1}, ${days[i]}, ${escape(t.route[i][0])}">${i + 1}</button>`).join('')}
    <small><a href="https://openfreemap.org/">OpenFreeMap</a> · <a href="https://openmaptiles.org/">© OpenMapTiles</a> · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap</a></small>
  </div>
  <div class="map-caption"><div aria-live="polite"><span>${days[0]}</span><strong>${escape(t.route[0][0])}</strong></div>
  <button class="round" aria-label="Previous stop"><svg><use href="#arrow"/></svg></button><button class="round" aria-label="Next stop"><svg><use href="#arrow"/></svg></button></div>
 </div>`
}
export function photos(t) {
  const items = gallery[t.id]
  return `<section class="gallery" aria-label="${escape(t.name)} photography">
  ${items
    .map(
      ({ caption, file, author, source, license, link }, i) => `<div ${i > 2 ? 'hidden' : ''}>
    <button data-photo="${i}" data-file="${file}" aria-label="${i === 2 ? 'All ' + items.length + ' photos, ' : ''}Open photo ${i + 1} of ${items.length}, ${escape(caption)}">
    ${i < 3 ? `<img src="${file.replace('.webp', '-small.webp')}" alt="${escape(caption)}" loading="lazy">` : ''}
    ${i === 2 ? '<span>All ' + items.length + ' photos <svg><use href="#diagonal"/></svg></span>' : ''}
    </button>
    <div class="credit" hidden><strong>${escape(caption)}</strong>${author ? `<small><a href="${source}" target="_blank" rel="noopener">${escape(author)}</a> · <a href="${link}" target="_blank" rel="noopener">${license}</a> · Resized</small>` : ''}</div>
  </div>`,
    )
    .join('')}
  <dialog class="lightbox" aria-label="${escape(t.name)} gallery">
    <div class="light-head"><span></span><button class="close round" aria-label="Close photos" autofocus><svg><use href="#close"/></svg></button></div>
    <img class="full-photo" src="/mercury.svg" alt="">
    <div class="light-foot"><button class="round" aria-label="Previous photo"><svg><use href="#arrow"/></svg></button>
      <div class="credit" aria-live="polite"></div>
      <button class="round" aria-label="Next photo"><svg><use href="#arrow"/></svg></button>
    </div>
  </dialog>
 </section>`
}
