import { $, all } from './dom'
import trips from './trips.json'

const quiz = $('.quiz')
const questions = Array.from(all('.question'))
const next = $<HTMLButtonElement>('.next-step')
const previous = $<HTMLButtonElement>('.previous-step')
const results = $('.matches')
const layout = $('.quiz-layout')
const panels = [
  ['vietnam', 'Hạ Long Bay, Vietnam'],
  ['japan', 'Kyoto, Japan'],
  ['bali', 'Lake Beratan, Bali'],
  ['kashmir', 'Srinagar, Kashmir'],
  ['singapore', 'Marina Bay, Singapore'],
]
let step = 0
function selection(question: HTMLElement) {
  return question.querySelector<HTMLInputElement>('input:checked')
}
function showStep(index: number, focus = true) {
  step = index
  questions.forEach((el, i) => (el.hidden = i !== index))
  results.hidden = true
  quiz.hidden = false
  layout.hidden = false
  previous.hidden = !step
  $('.progress-label span').textContent = String(index + 1)
  $('.step-track span').style.transform = 'scaleX(' + (index + 1) / questions.length + ')'
  next.disabled = !selection(questions[step])
  $('.next-step span').textContent = step === questions.length - 1 ? 'See my trips' : 'Continue'
  $<HTMLImageElement>('.finder-photo img').src = '/optimized/' + panels[step][0] + '-1200.webp'
  $('.location-text').textContent = panels[step][1]
  if (focus) {
    questions[step].querySelector('h2')!.focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
}

// Treat the selected budget as the strongest constraint. If fewer than three trips fit,
// keep the alternatives visible and describe each mismatch beside its starting price.
const fits: Record<string, string[]> = {
  beach: ['andaman', 'bali', 'vietnam'],
  hills: ['kashmir', 'japan', 'bali'],
  heritage: ['japan', 'vietnam', 'bali'],
  city: ['singapore', 'japan', 'vietnam'],
  food: ['vietnam', 'singapore', 'japan'],
  explore: ['vietnam', 'japan', 'bali'],
  solo: ['singapore', 'japan', 'vietnam'],
  couple: ['bali', 'andaman', 'kashmir'],
  friends: ['vietnam', 'bali', 'andaman'],
  family: ['singapore', 'kashmir', 'japan'],
}
function shortlist(focus = true) {
  const answers = questions.map((q) => selection(q)!)
  const [party, interest, month, duration, budget] = answers.map((input) => input.value)
  const ranked = trips
    .map((t) => {
      const [lo, hi] = t.days.split('–').map(Number)
      const issues = []
      let score = 0
      if (budget === 'any' || Number(t.price.replaceAll(',', '')) <= +budget) score += 30
      else issues.push('Above your budget')
      if (month === 'any' || t.months.includes(+month)) score += 10
      else issues.push('Best in ' + t.season)
      if (duration === 'any' || (lo <= +duration && hi >= (+duration === 12 ? 10 : +duration - 1)))
        score += 6
      else issues.push('Different trip length')
      const affinity = (key: string) => {
        const rank = fits[key].indexOf(t.id)
        return rank === -1 ? 0 : 3 - rank
      }
      score += affinity(interest) * 3 + affinity(party)
      return { t, score, issues }
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
  const template = $<HTMLTemplateElement>('#match-templates')
  const cards = ranked.map(({ t, issues }) => {
    const card = template.content
      .querySelector('[data-id="' + t.id + '"]')!
      .cloneNode(true) as HTMLElement
    card.querySelector('.reason')!.textContent = t.intro
    card.querySelector('.tradeoff')!.textContent = issues.join(' · ')
    return card
  })
  $('.matches .trips').replaceChildren(...cards)
  $('.summary-text').textContent = answers
    .map((input) => input.closest('label')!.querySelector('span')!.textContent)
    .join('  ·  ')
  layout.hidden = true
  results.hidden = false
  const fragment = '#picks=' + answers.map((input) => input.value).join(',')
  $('.share').dataset.fragment = fragment
  history.replaceState(null, '', fragment)
  if (focus) {
    $('.matches h2').focus({ preventScroll: true })
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
}

quiz.onchange = () => {
  next.disabled = !selection(questions[step])
}
next.onclick = () => {
  if (!selection(questions[step])) return
  if (step === questions.length - 1) shortlist()
  else showStep(step + 1)
}
previous.onclick = () => showStep(step - 1)
function reset(clear: boolean) {
  delete $('.share').dataset.fragment
  history.replaceState(null, '', location.pathname + location.search)
  if (clear) quiz.querySelectorAll('input').forEach((input) => (input.checked = false))
  showStep(0)
}
$('.restart').onclick = () => reset(true)
$('.edit').onclick = () => reset(false)
// Skip links should move focus without losing a shortlist from the address bar.
all('a[href="#top"], a[href="#content"]').forEach((link) => {
  link.onclick = (event) => {
    if (results.hidden) return
    event.preventDefault()
    const target = link.getAttribute('href') === '#top' ? $('.brand') : $('.matches h2')
    target.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }
})
const saved = location.hash.match(/^#picks=([a-z0-9,]+)$/)?.[1].split(',')
const choices = questions.map((q, i) =>
  Array.from(q.querySelectorAll('input')).find((el) => el.value === saved?.[i]),
)
if (saved?.length === questions.length && choices.every(Boolean)) {
  choices.forEach((choice) => (choice!.checked = true))
  shortlist(false)
} else showStep(0, false)
