// Public information about this enquiry site. Booking conditions belong with individual quotes.
const privacy = [
  [
    'What you share',
    'When you request a quote we ask for your name, email address, destination preference and group size. You can also share dates, a phone number and a note. We record when the enquiry arrives. Please leave out passport numbers, payment details and sensitive information about yourself or other travellers.',
  ],
  [
    'How we use it',
    'We use your enquiry to suggest routes, prepare a quote, answer questions and follow up about your travel plans. If you provide a phone number we may call or message you about the trip. This form does not sign you up for marketing.',
  ],
  [
    'Holiday finder and estimates',
    'The holiday finder and cost estimator run in your browser. Your shortlist link includes your five answers, including your budget range. Anyone with the link can see them. When you request a quote from the estimator, you can edit or remove the budget details in the form before sending it.',
  ],
  [
    'Storage and access',
    'Our planners use the information you send. The hosting and communication services that deliver the website, store requests and carry our replies may process your information. Enquiries stay in our records until removed. If you would like us to delete a request, contact us using the email address you supplied.',
  ],
  [
    'When you browse',
    'Our web host receives technical details such as your IP address, browser type and the page you request. The site serves its own fonts, images and films. We don’t use advertising pixels or analytics cookies.',
  ],
  [
    'Calls, email and WhatsApp',
    'Telephone and email links open your chosen app. WhatsApp links take you to an external service. Once you open it, the <a href="https://www.whatsapp.com/legal/privacy-policy">WhatsApp privacy policy</a> applies to your use of that service.',
  ],
  [
    'Your choices',
    'To ask what we have on file, correct it, request deletion or stop follow-up, write to <a href="mailto:{{contact.infoEmail}}">{{contact.infoEmail}}</a>. Include the approximate date and destination so we can locate your request. We may ask you to verify your identity before sharing or changing details.',
  ],
]
const terms = [
  [
    'Planning and enquiries',
    'The routes on this site are examples. You can change the stops, hotels and trip length with your planner. Sending an enquiry starts a conversation. It does not reserve a room, confirm a ticket or take payment.',
  ],
  [
    'Prices and availability',
    'We show starting prices in US dollars to help you compare trips. Dates, group size, availability and room choices affect your quote. Check the inclusions, exclusions, taxes and currency in your written quote before agreeing to a booking.',
  ],
  [
    'Booking conditions',
    'Ask your planner for the payment schedule and change, cancellation and refund conditions for your specific trip before you pay. Individual hotels, carriers and activity providers may have different terms.',
  ],
  [
    'Changing conditions',
    'Seasonal notes are a guide. Weather, transport schedules, site closures and local events can affect a route. Check current entry requirements with the relevant authorities before travel.',
  ],
  [
    'Using this site',
    'You’re welcome to send a friend a link to any of our itineraries. Photographs, films, writing and logos belong to their respective owners. Please contact us before using them elsewhere.',
  ],
  [
    'Questions',
    'For help with a quote, email <a href="mailto:{{contact.planningEmail}}">{{contact.planningEmail}}</a>. Our <a href="/privacy/">privacy policy</a> explains how we handle your enquiry.',
  ],
]
function article(title, intro, sections) {
  return `<!--header--><article class="reading space">
    <h1>${title}</h1><p class="lead">${intro}</p>
    <div class="reading-layout"><aside aria-label="On this page">
      ${sections.map(([label], i) => `<a href="#section-${i + 1}">${label}</a>`).join('')}
    </aside>
    <div>${sections.map(([label, body], i) => `<section id="section-${i + 1}"><h2>${label}</h2><p>${body}</p></section>`).join('')}</div>
    </div></article>`
}
export const information = [
  {
    path: '/privacy/',
    title: 'Privacy policy',
    description:
      'Find out what Mercury Holidays collects when you request a trip, how your enquiry is handled and how to correct or delete your details.',
    content: article(
      'Privacy policy',
      'How Mercury Holidays handles your details when you visit this website or ask us to plan a trip.',
      privacy,
    ),
  },
  {
    path: '/terms/',
    title: 'Website terms',
    description:
      'Read how Mercury Holidays presents trip ideas, starting prices and availability, and what to check before confirming a booking.',
    content: article(
      'Website terms',
      'What the prices and suggested routes on our website mean when you’re planning a holiday.',
      terms,
    ),
  },
]
