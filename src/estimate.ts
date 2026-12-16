import { $, all } from './dom'

const fields = all('.amounts input') as NodeListOf<HTMLInputElement>
const [people, days, flights, spend] = fields
const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})
const usd = (cents: number) => 'US' + money.format(cents / 100)
const price = Number($('.guide-overview .starting-price').dataset.price) * 100
const amounts = all('.bill dd')
const request = $<HTMLButtonElement>('.estimate [data-plan]')
const error = $('.estimate-error')
const estimate = $('.estimate')
let breakdown = ''
function refresh() {
  const invalid = Array.from(fields).find((field) => !field.validity.valid)
  request.disabled = !!invalid
  error.hidden = !invalid
  if (invalid) {
    error.textContent =
      invalid === people
        ? 'Choose 1 to 100 travellers.'
        : invalid === days
          ? 'Choose ' + days.min + ' to ' + days.max + ' days.'
          : 'Enter a value from US$0 to US$100,000 with up to two decimal places.'
    $('.bill .amount').textContent = '—'
    $('.bill .group').textContent = '—'
    amounts.forEach((el) => (el.textContent = '—'))
    return
  }
  const n = people.valueAsNumber
  const air = Math.round(Number(flights.value) * 100)
  const daily = Math.round(Number(spend.value) * 100) * days.valueAsNumber
  const each = price + air + daily
  const total = usd(n * each)
  $('.bill .amount').textContent = total
  $('.bill .group').textContent = String(n)
  amounts.forEach((el, i) => (el.textContent = usd([n * price, n * air, n * daily, each][i])))
  breakdown =
    days.value +
    ' days for ' +
    n +
    ' · ' +
    total +
    ' estimated group budget including ' +
    usd(n * air) +
    ' for flights and ' +
    usd(n * daily) +
    ' for daily spending.'
}
fields.forEach((field) => (field.oninput = refresh))
window.addEventListener('pageshow', refresh)
estimate.hidden = false
$('.estimate-link').hidden = false
refresh()
if (location.hash === '#estimate') estimate.scrollIntoView({ behavior: 'instant' })
let previous = ''
request.addEventListener(
  'click',
  () => {
    const form = $<HTMLFormElement>('#quote form')
    form.querySelector<HTMLInputElement>('[name=travellers]')!.value = people.value
    const destination = form.querySelector('select')!
    destination.value = $('.guide-heading h1').textContent!
    const notes = form.querySelector('textarea')!
    const rest =
      previous && notes.value.startsWith(previous)
        ? notes.value.slice(previous.length).trimStart()
        : notes.value
    const combined = breakdown + (rest ? '\n' + rest : '')
    if (combined.length <= notes.maxLength) {
      notes.value = combined
      previous = breakdown
    }
  },
  { capture: true },
)
