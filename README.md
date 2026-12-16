# Mercury Holidays

Run with Node 22.13 or newer. Install dependencies with `npm ci`, then run `npm run dev`. For a production build, run `npm run build` followed by `npm start`. Run `npm test` to check enquiry storage.

## Enquiries

The Node server stores submissions outside the website in `~/.mercury-holidays/enquiries.jsonl`. Run `npm run enquiries` on the server as the same user to read them. Set `MERCURY_DATA_DIR` to an external persistent private directory if needed. Keep it outside the project and the published directory. The server does not send email. Use HTTPS and persistent storage for a public Node deployment.

For Netlify, use the build command `npm run build` and publish directory `dist`. The HTML form is marked for Netlify Forms. Enable form detection, redeploy, then test a submission in the Netlify Forms dashboard and configure notification recipients there. The local Node storage is separate. A plain static file host without form handling cannot accept submissions.

## Content

The six featured routes and prices live in [src/trips.ts](src/trips.ts). They use the supplied services screenshot and the [temporary site](https://lively-queijadas-b49461.netlify.app/). The suggested stops are editable examples. Phone, WhatsApp, hours and email links are in [index.html](index.html). Confirm the example-looking numbers, inboxes and offers before launch. The temporary site's placeholder office addresses were omitted.

## Media

The [source list](SOURCES.md) identifies the footage, photographs and fonts. The Andaman clip and its stills need clearance or replacement before publication. Each destination has a full-width film and poster in `public/films`, a shorter-width portrait encode in `public/films/mobile` and a card photograph in `public/images`. Use the same destination id across all three directories.
