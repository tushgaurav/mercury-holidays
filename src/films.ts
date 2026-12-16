import trips from './trips.json'
import { $, all } from './dom'

// Only the active film gets a video source. Posters keep each scene visible on slow connections.
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let paused =
  reduced.matches ||
  !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
const portrait = matchMedia('(max-aspect-ratio: 3/4) and (max-width: 900px)')
let visible = false
let index = 0
const videos = trips.map((trip, i) => {
  const video = i ? document.createElement('video') : $<HTMLVideoElement>('.films video')
  video.muted = true
  video.playsInline = true
  video.preload = 'none'
  if (!i) video.poster = '/films/' + trip.id + '.jpg'
  video.dataset.id = trip.id
  video.onended = () => {
    if (i === index && !paused) changeTrip(1)
  }
  video.onerror = () => {
    if (i === index) {
      paused = true
      updatePlayback()
    }
  }
  if (i) $('.films').append(video)
  return video
})
const progressBar = $('.progress span')
let frame = 0
function progress() {
  const v = videos[index]
  progressBar.style.transform = 'scaleX(' + (v.currentTime / v.duration || 0) + ')'
  if (!v.paused) frame = requestAnimationFrame(progress)
}
export function updatePlayback() {
  const v = videos[index]
  const play =
    !paused &&
    visible &&
    !$('dialog').hasAttribute('open') &&
    !document.hidden &&
    !$('header').classList.contains('open')
  cancelAnimationFrame(frame)
  $('.play').setAttribute('aria-label', paused ? 'Play films' : 'Pause films')
  $('.play').innerHTML = paused
    ? '<svg viewBox="0 0 20 20"><path fill="currentColor" stroke="none" d="M5 3l12 7-12 7z"/></svg>'
    : '<svg viewBox="0 0 20 20"><path d="M7 4v12m6-12v12"/></svg>'
  $('.feature').setAttribute('aria-live', paused ? 'polite' : 'off')
  if (!play) {
    v.pause()
    return
  }
  const src = (portrait.matches ? '/films/mobile/' : '/films/') + trips[index].id + '.mp4'
  if (v.getAttribute('src') !== src || v.error) v.src = src
  v.play()
    .then(() => {
      if (v !== videos[index] || v.paused) return
      cancelAnimationFrame(frame)
      progress()
      const next = (index + 1) % trips.length
      if (!videos[next].poster) videos[next].poster = '/films/' + trips[next].id + '.jpg'
    })
    .catch((err) => {
      if (err.name !== 'AbortError' && v === videos[index]) {
        paused = true
        updatePlayback()
      }
    })
}
function changeTrip(step: number, keyboard = false) {
  const old = videos[index]
  old.pause()
  old.classList.remove('current')
  index = (index + step + trips.length) % trips.length
  const v = videos[index]
  const trip = trips[index]
  if (!v.poster) v.poster = '/films/' + trip.id + '.jpg'
  if (v.readyState) v.currentTime = 0
  v.classList.add('current')
  window.setTimeout(() => {
    if (old !== videos[index] && old.hasAttribute('src')) {
      old.removeAttribute('src')
      old.load()
    }
  }, 800)
  $('#explore').setAttribute('href', '/destinations/' + trip.id + '/')
  $('.location span').textContent = trip.location
  $('.place-name').textContent = trip.name
  $('.place-name').dataset.id = trip.id
  $('.facts').innerHTML = trip.days + ' days <i></i> From $' + trip.price
  $('.count').textContent = String(index + 1).padStart(2, '0')
  progressBar.style.transform = 'scaleX(0)'
  if (!keyboard && !reduced.matches) {
    for (const el of all('.caption, .summary .facts')) {
      el.getAnimations().forEach((a) => a.cancel())
      el.animate(
        [
          { opacity: 0, transform: 'translateY(9px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 420, easing: 'cubic-bezier(.23,1,.32,1)' },
      )
    }
  }
  updatePlayback()
}
$('.prev').onclick = (e) => changeTrip(-1, e.detail === 0)
$('.next').onclick = (e) => changeTrip(1, e.detail === 0)
$('.play').onclick = () => {
  paused = !paused
  updatePlayback()
}
$('.hero').onkeydown = (e) => {
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') changeTrip(e.key === 'ArrowLeft' ? -1 : 1, true)
}
let touch: Touch | undefined
$('.hero').addEventListener(
  'touchstart',
  (e) => {
    touch = e.touches.length === 1 ? e.touches[0] : undefined
  },
  { passive: true },
)
$('.hero').addEventListener('touchend', (e) => {
  if (!touch || $('header').classList.contains('open')) return
  const dx = e.changedTouches[0].clientX - touch.clientX
  const dy = e.changedTouches[0].clientY - touch.clientY
  if (Math.abs(dx) > Math.max(45, Math.abs(dy) * 1.6)) changeTrip(dx > 0 ? -1 : 1)
  touch = undefined
})
document.addEventListener('visibilitychange', updatePlayback)
portrait.onchange = updatePlayback
reduced.onchange = () => {
  paused = reduced.matches
  updatePlayback()
}
new IntersectionObserver(
  ([entry]) => {
    visible = entry.isIntersecting
    updatePlayback()
  },
  { threshold: 0 },
).observe($('.hero'))
