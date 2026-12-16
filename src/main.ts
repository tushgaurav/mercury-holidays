import { $, all } from './dom'
if (document.querySelector('.finder')) import('./finder')
let updatePlayback = () => {}
if (document.querySelector('.hero')) {
  import('./films').then((films) => {
    updatePlayback = films.updatePlayback
  })
}
const dialog = $('#quote') as HTMLDialogElement
const form = $('form') as HTMLFormElement

const diagonal = '<svg aria-hidden="true"><use href="#diagonal"/></svg>'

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

// The same native modal handles the quote and confirmation, keeping focus inside it.
const openPanel = (selector: string) => {
  all('.panel > section').forEach((el) => {
    el.hidden = true
  })
  $('#panel-title')?.removeAttribute('id')
  $(selector).hidden = false
  $(selector + ' h2').id = 'panel-title'
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  $('#quote .close').focus({ preventScroll: true })
  updatePlayback()
}
$('#quote .close').onclick = $('[data-close]').onclick = () => dialog.close()
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close()
}
dialog.onclose = () => updatePlayback()

// WebKit doesn't always focus a clicked button. Set the return point for native dialogs.
all('[data-plan]').forEach((el) => {
  el.onclick = () => {
    el.focus({ preventScroll: true })
    openPanel('#planning')
  }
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

if (document.querySelector('.cover')) import('./guide')
if (document.querySelector('.cover, .finder')) {
  const player = document.createElement('dialog')
  player.className = 'cinema'
  player.innerHTML =
    '<button class="close round" aria-label="Close film" autofocus><svg><use href="#close"/></svg></button><video muted controls playsinline></video>'
  document.body.append(player)
  const film = player.querySelector('video')!
  film.muted = true
  document.addEventListener('click', (event) => {
    const watch = (event.target as Element).closest<HTMLElement>('[data-film]')
    if (!watch) return
    player.setAttribute('aria-label', (watch.dataset.place || $('h1').textContent) + ' travel film')
    const path = matchMedia('(max-aspect-ratio: 3/4) and (max-width: 900px)').matches ? 'mobile/' : ''
    film.src = '/films/' + path + watch.dataset.film + '.mp4'
    watch.focus({ preventScroll: true })
    player.showModal()
    film.play().catch(() => {
      /* Native controls remain available. */
    })
  })
  player.onclick = (e) => {
    if (e.target === player || (e.target as Element).closest('.close')) player.close()
  }
  player.onclose = () => {
    film.pause()
    film.removeAttribute('src')
    film.load()
  }
}

const month = document.querySelector<HTMLSelectElement>('#month')
if (month) {
  const filter = () => {
    let count = 0
    for (const trip of all('.directory .trip')) {
      trip.hidden = !!month.value && !trip.dataset.months?.split(',').includes(month.value)
      if (!trip.hidden) count++
    }
    $('.filter [role=status]').textContent = count + (count === 1 ? ' destination' : ' destinations')
  }
  $('.filter').hidden = false
  month.onchange = filter
  window.addEventListener('pageshow', filter)
  filter()
}

const share = document.querySelector<HTMLButtonElement>('.share')
if (share) {
  const original = $('.share span').textContent
  let timer: number
  share.onclick = async () => {
    const url =
      location.origin + location.pathname + (location.hash.startsWith('#picks=') ? location.hash : '')
    try {
      if (navigator.share) return await navigator.share({ url, title: document.title })
      await navigator.clipboard.writeText(url)
      $('.share span').textContent = 'Link copied'
      clearTimeout(timer)
      timer = window.setTimeout(() => {
        $('.share span').textContent = original
      }, 2100)
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return
      window.prompt('Copy this link', url)
    }
  }
}

// Leave the cinematic opening and footer controls unobstructed.
const hiddenBy = new Set<Element>()
const chat = $('.chat')
const chatVisibility = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (entry.isIntersecting) hiddenBy.add(entry.target)
    else hiddenBy.delete(entry.target)
  }
  chat.classList.toggle('visible', hiddenBy.size === 0)
})
all('.hero, .contact-info, .reach, .footer-links, .next-trip').forEach((el) =>
  chatVisibility.observe(el),
)

// Only display chat in empty space near the lower right corner.
const protectedControls = all(
  '.watch, .guide-overview button, .map-caption, .gallery [data-photo], .filter, .estimate, .finder, .route-actions',
)
let pending = false
function positionChat() {
  if (pending) return
  pending = true
  requestAnimationFrame(() => {
    pending = false
    const covered = Array.from(protectedControls).some((el) => {
      const rect = el.getBoundingClientRect()
      return rect.right > innerWidth - 105 && rect.bottom > innerHeight - 96 && rect.top < innerHeight
    })
    chat.classList.toggle('covered', covered)
  })
}
if (protectedControls.length) {
  window.addEventListener('scroll', positionChat, { passive: true })
  window.addEventListener('resize', positionChat)
  positionChat()
}
