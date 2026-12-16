# Mercury Holidays

A cinematic travel site with six itinerary guides, a month filter and a quote request form. The build writes HTML for all 13 public pages and a custom 404. The guides, prices, contact details and search metadata are available before JavaScript runs.

## Run locally

Use Node 22.13 or newer and run `npm ci`, then `npm run dev`. For a production preview, run `npm run build` followed by `npm start`. The Node server listens on localhost by default. Pass `-- --port 4189` to either start command to choose a different port.

## Check a change

- `npm test` checks enquiry storage, page metadata, links, contact details and itinerary dates.
- Run `npx playwright install chromium webkit` once to install the test browsers.
- Run `npm run build` and then `npm run test:browser` for Chromium or `npm run test:browser -- --webkit` for WebKit. Both run accessibility checks, test common screen sizes and exercise the enquiry form with an isolated temporary directory. To use an existing Chrome installation, set `CHROME_PATH` to its executable.

## Publishing

Set `SITE_URL` to the permanent HTTPS origin, with no path, before building. This sets canonical links, sharing image URLs, structured data, the sitemap and robots.txt. Netlify supplies its own `URL` when `SITE_URL` is unset. With neither configured, the Node server supplies the request origin for local previews. An unconfigured static build contains localhost links. Development, temporary ngrok links and Netlify preview builds request no indexing.

The [Netlify configuration](netlify.toml) builds with `npm run build` and publishes `dist`. Enable form detection, redeploy, configure recipients and verify a test submission in the Netlify Forms dashboard. A plain static host needs a form handler.

On Node, run `npm start` with HTTPS at the host or reverse proxy and a persistent private volume. The server stores requests in `~/.mercury-holidays/enquiries.jsonl`. Set `MERCURY_DATA_DIR` to change the directory. Keep it outside the project and published files. Run `npm run enquiries` on the same server under the same account to read submissions. Node storage is separate from Netlify Forms and does not send email notifications.

## Content and launch checks

- [Contact details](src/contact.json) come from the [temporary site](https://lively-queijadas-b49461.netlify.app/). Check ownership of both numbers and inboxes, office hours and round-the-clock support before launch. The primary phone also supplies the WhatsApp link. Use international numbers with spaces and a leading plus sign.
- [Trips](src/trips.json) holds prices in US dollars, routes, trip lengths and recommended months. [Editorial copy](src/editorial.json) holds the About page, travel notes and day ranges. Confirm these examples against the offers you sell.
- Review the [privacy and website terms](site/information.mjs) against your actual providers, retention practices, enquiry workflow and booking conditions.
- The [media sources](SOURCES.md) include an Andaman preview film. Clear or replace it and its stills, including the share image, before public launch.

## Images and sharing

Use the same trip ID for each film and poster under `public/films`, portrait film under `public/films/mobile` and original photograph under `public/images`. The development and production builds generate responsive WebP files under `public/optimized`.

Run `npm run cards` after changing photography, trip names, lengths, prices or [card layouts](site/cards.mjs). Commit the updated 1200 × 630 JPEGs in `public/social` and rebuild. Each public page uses its own image for Open Graph and Twitter cards.
