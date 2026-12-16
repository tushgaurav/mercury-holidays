import { readFileSync } from 'node:fs'
import { escape } from './metadata.mjs'
import trips from '../src/trips.json' with { type: 'json' }

const questions = [
  {
    title: 'Who’s coming along?',
    hint: 'Answer five questions to find three holidays that could suit you.',
    options: [
      ['solo', 'Just me', 'backpack'],
      ['couple', 'My partner and me', 'heart'],
      ['family', 'Family', 'users-round'],
      ['friends', 'Friends', 'users'],
    ],
  },
  {
    title: 'What draws you in?',
    hint: 'Pick the one thing you’d most like to make time for.',
    options: [
      ['beach', 'Island beaches', 'tree-palm'],
      ['hills', 'Mountains & lakes', 'mountain-snow'],
      ['heritage', 'History & culture', 'landmark'],
      ['city', 'City lights', 'building-2'],
      ['food', 'Local food', 'utensils'],
      ['explore', 'A bit of everything', 'compass'],
    ],
  },
  {
    title: 'When would you go?',
    hint: 'We’ll compare your dates with each destination’s recommended months.',
    options: [
      ...Array.from({ length: 12 }, (_, i) => [
        String(i + 1),
        new Date(2026, i, 1).toLocaleString('en-GB', { month: 'short' }),
      ]),
      ['any', 'My dates are flexible'],
    ],
  },
  {
    title: 'How long can you stay?',
    hint: 'We’ll match your plans to the trip lengths we offer.',
    options: [
      ['5', '4–5 days'],
      ['7', '6–7 days'],
      ['9', '8–9 days'],
      ['12', '10+ days'],
      ['any', 'I’m flexible'],
    ],
  },
  {
    title: 'What’s your budget?',
    hint: 'Choose a limit in US dollars per traveller. We’ll compare it with starting prices before extras.',
    options: [
      ['800', 'Up to $800'],
      ['900', 'Up to $900'],
      ['1000', 'Up to $1,000'],
      ['2000', 'Up to $2,000'],
      ['any', 'Show all budgets'],
    ],
  },
]
function icon(name) {
  return name
    ? readFileSync('node_modules/lucide-static/icons/' + name + '.svg', 'utf8').replace(
        '<svg',
        '<svg aria-hidden="true"',
      )
    : ''
}
export function finder() {
  return `<!--header--><div class="finder"><h1 class="sr-only">Find my holiday</h1>
 <div class="quiz-layout">
 <div class="finder-photo"><img src="/optimized/vietnam-1200.webp" alt="" fetchpriority="high">
 <div><span><svg><use href="#pin"/></svg><span class="location-text">Hạ Long Bay, Vietnam</span></span><div class="finder-title">Find my holiday</div></div></div>
 <noscript>Enable JavaScript for the five-question holiday finder or <a href="/destinations/">browse all six destinations</a>.</noscript>
 <div class="quiz" hidden>
 <div class="progress-label">Question <span>1</span> of 5</div>
 <div class="step-track" aria-hidden="true"><span></span></div>
 ${questions
   .map(
     (
       { title, hint, options },
       step,
     ) => `<section class="question" role="group" aria-labelledby="question-${step}" ${step ? 'hidden' : ''}>
  <h2 id="question-${step}" tabindex="-1">${escape(title)}</h2>
  <p>${escape(hint)}</p>
  <div class="answers ${step === 2 ? 'months' : ''}">${options
    .map(
      ([key, label, pic]) => `<label>
  <input type="radio" name="question-${step}" value="${key}">${icon(pic)}<span>${escape(label)}</span>
  </label>`,
    )
    .join('')}</div>
 </section>`,
   )
   .join('')}
 <div class="quiz-buttons"><button class="previous-step" hidden><svg><use href="#arrow"/></svg> Back</button>
 <button class="next-step pill green" disabled><span>Continue</span><svg><use href="#arrow"/></svg></button></div>
 </div></div>
 <div class="matches" hidden>
  <div class="section-head"><div><span>Holiday finder</span><h2 tabindex="-1">Your shortlist</h2></div>
  <div class="match-actions"><button class="share text-link" aria-live="polite"><span>Share shortlist</span></button><button class="edit text-link">Edit answers</button><button class="restart text-link">Start again</button></div></div>
  <p class="summary-text"></p>
  <div class="trips"></div>
  <a class="text-link" href="/destinations/">Explore all destinations <svg><use href="#arrow"/></svg></a>
 </div>
 <template id="match-templates">${trips
   .map(
     (t) => `<div class="match-card" data-id="${t.id}"><a class="trip" href="/destinations/${t.id}/">
 <div class="photo"><img src="/optimized/${t.id}-800.webp" alt=""></div>
 <div class="trip-name"><h3>${escape(t.name)}</h3><svg><use href="#diagonal"/></svg></div>
 <span class="facts">${t.days} days <i></i> From US$${t.price}</span>
 <p class="reason"></p><p class="tradeoff"></p></a>
 <button class="clip round" data-film="${t.id}" data-place="${escape(t.name)}" aria-label="Watch ${escape(t.name)} film"><svg viewBox="0 0 24 24"><path d="M7 4 21 12 7 20Z" fill="currentColor" stroke="none"/></svg></button></div>`,
   )
   .join('')}</template>
 </div>`
}
