import { trips } from './trips'
import logo from '../public/mercury.svg?raw'

import { $, all } from './dom'
import { currentTrip, updatePlayback } from './films'
const dialog = $('dialog') as HTMLDialogElement
const form = $('form') as HTMLFormElement
const destination = $<HTMLSelectElement>('select')
const diagonal = '<svg aria-hidden="true"><use href="#diagonal"/></svg>'

all('.brand').forEach((link, i) => {
  link.innerHTML =
    logo
      .replace('#154d40', 'currentColor')
      .replaceAll('orbit', 'orbit' + i)
      .replaceAll('sun', 'sun' + i) + '<span>Mercury Holidays</span>'
})
document.addEventListener('keydown', (event) => {
  document.body.classList.add('keyboard')
  if (event.key === 'Escape' && isMenuOpen()) {
    menuOpen(false)
    $('.menu').focus()
  }
})
document.addEventListener('pointerdown', () => document.body.classList.remove('keyboard'))

const isMenuOpen = () => $('header').classList.contains('open')
function menuOpen(open: boolean) {
  $('header').classList.toggle('open', open)
  $('.menu').setAttribute('aria-expanded', String(open))
  $('.menu').setAttribute('aria-label', open ? 'Close menu' : 'Open menu')
  updatePlayback()
}
$('.menu').onclick = () => {
  menuOpen(!isMenuOpen())
  if (isMenuOpen() && document.body.classList.contains('keyboard')) $('nav a').focus()
}
document.addEventListener('click', (e) => {
  if (isMenuOpen() && !(e.target as Element).closest('.menu')) menuOpen(false)
})
$('header').addEventListener('focusout', (e) => {
  if (isMenuOpen() && !$('header').contains(e.relatedTarget as Node)) menuOpen(false)
})

// The same native modal handles the itinerary, quote and confirmation, keeping focus inside it.
const openPanel = (selector: string) => {
  all('.panel > section').forEach((el) => {
    el.hidden = true
  })
  $('#panel-title')?.removeAttribute('id')
  $(selector).hidden = false
  $(selector + ' h2').id = 'panel-title'
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  $('.close').focus({ preventScroll: true })
  updatePlayback()
}
$('.close').onclick = $('[data-close]').onclick = () => dialog.close()
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
dialog.onclose = updatePlayback

function plan(i?: number) {
  if (i !== undefined) destination.value = trips[i].name
  openPanel('#planning')
}
all('[data-plan]').forEach((el) => (el.onclick = () => plan()))
function itinerary(i: number) {
  const t = trips[i]
  $('#itinerary').innerHTML = `
    <img src="/images/${t.id}.jpg" alt="">
    <div class="details">
      <h2>${t.name}</h2>
      <span class="facts">${t.days} days <i></i> From $${t.price}</span>
      <p>${t.intro}</p>
      <p><strong>Best time to go</strong><br>${t.season}</p>
      <h3>Suggested itinerary</h3>
      <ol>${t.route.map(([title, text]) => `<li><strong>${title}</strong><p>${text}</p></li>`).join('')}</ol>
      <button class="pill green">Get a custom quote ${diagonal}</button>
    </div>`
  $('#itinerary button').onclick = () => plan(i)
  openPanel('#itinerary')
}
$('#explore').onclick = () => itinerary(currentTrip())
trips.forEach((t, i) => {
  destination.add(new Option(t.name))
  const tile = document.createElement('button')
  tile.className = 'trip'
  tile.innerHTML = `<div class="photo"><img src="/images/${t.id}.jpg" loading="lazy" alt=""></div>
    <div class="trip-name"><h3>${t.name}</h3>${diagonal}</div>
    <span class="facts">${t.days} days <i></i> From $${t.price}</span>`
  tile.onclick = () => itinerary(i)
  $('.trips').append(tile)
})

form.onsubmit = async (e) => {
  e.preventDefault()
  const submit = $<HTMLButtonElement>('form button')
  if (submit.disabled) return
  const alert = $('form [role=alert]')
  alert.hidden = true
  submit.disabled = true
  submit.textContent = 'Sending…'
  const body = new URLSearchParams()
  new FormData(form).forEach((v, k) => body.append(k, String(v)))
  try {
    const response = await fetch('/', { method: 'POST', body, signal: AbortSignal.timeout(15000) })
    if (!response.ok) throw new Error()
    form.reset()
    if (dialog.open && !$('#planning').hidden) openPanel('#thanks')
  } catch {
    alert.hidden = false
  } finally {
    submit.disabled = false
    submit.innerHTML = 'Request a quote ' + diagonal
  }
}
