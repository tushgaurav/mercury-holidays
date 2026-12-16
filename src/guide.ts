import './estimate'
import { $, all } from './dom'

const stops = all('.map .stop')
const legs = all('.route li')
let selected = 0
function selectStop(index: number) {
  selected = (index + stops.length) % stops.length
  stops.forEach((stop, i) => {
    stop.setAttribute('aria-pressed', String(i === selected))
    legs[i].classList.toggle('highlight', i === selected)
  })
  $('.map-caption span').textContent = legs[selected].querySelector('span')!.textContent
  $('.map-caption strong').textContent = legs[selected].querySelector('h3')!.textContent
}
stops.forEach((stop, i) => {
  stop.onclick = () => selectStop(i)
})
all('.map-caption button').forEach(
  (button, i) => (button.onclick = () => selectStop(selected + (i ? 1 : -1))),
)
selectStop(0)

const viewer = $<HTMLDialogElement>('.lightbox')
const photo = $<HTMLImageElement>('.full-photo')
const items = all('[data-photo]')
let current = 0
function show(index: number) {
  current = (index + items.length) % items.length
  const button = items[current]
  const credit = button.nextElementSibling!
  $('.light-head span').textContent = current + 1 + ' / ' + items.length
  $('.light-foot .credit').replaceChildren(...Array.from(credit.children, (el) => el.cloneNode(true)))
  photo.alt = credit.querySelector('strong')!.textContent!
  photo.src = button.dataset.file!
}
items.forEach((button, i) => {
  button.onclick = () => {
    button.focus({ preventScroll: true })
    show(i)
    viewer.showModal()
  }
})
$('.light-head button').onclick = () => viewer.close()
viewer.onclick = (e) => {
  if (e.target === viewer) viewer.close()
}
viewer.onkeydown = (e) => {
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault()
    show(current + (e.key === 'ArrowRight' ? 1 : -1))
  }
}
all('.light-foot button').forEach((button, i) => (button.onclick = () => show(current + (i ? 1 : -1))))
let start: Touch | undefined
photo.addEventListener(
  'touchstart',
  (e) => {
    start = e.touches.length === 1 ? e.touches[0] : undefined
  },
  { passive: true },
)
photo.addEventListener('touchend', (e) => {
  if (!start) return
  const dx = e.changedTouches[0].clientX - start.clientX
  const dy = e.changedTouches[0].clientY - start.clientY
  if (Math.abs(dx) > Math.max(48, Math.abs(dy) * 1.5)) show(current + (dx > 0 ? -1 : 1))
  start = undefined
})
