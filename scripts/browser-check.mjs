import { chromium, webkit } from 'playwright'
import AxeBuilder from '@axe-core/playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pages } from '../site/render.mjs'
import { socialId } from '../site/metadata.mjs'

// Use an isolated server and data directory. This script never contacts a live enquiry endpoint.
const store = await mkdtemp(join(tmpdir(), 'mercury-browser-'))
const child = spawn(process.execPath, ['server.mjs', '--port', '0', '--host', '127.0.0.1'], {
  env: { ...process.env, MERCURY_DATA_DIR: store },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const faults = []
let browser
try {
  const [line] = await once(child.stdout, 'data')
  const base = String(line).trim().split(' ').pop()
  assert.match(base, /^http:\/\/127\.0\.0\.1:\d+$/)
  browser = process.argv.includes('--webkit')
    ? await webkit.launch()
    : await chromium.launch({ executablePath: process.env.CHROME_PATH })
  const context = await browser.newContext({ baseURL: base, reducedMotion: 'reduce' })
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (url) => {
          window.copied = url
        },
      },
    })
  })
  const p = await context.newPage()
  p.setDefaultTimeout(5000)
  p.on('pageerror', (error) => faults.push(error.message))
  p.on('response', (r) => {
    if (r.status() >= 400 && r.status() !== 404 && r.status() !== 503) faults.push(r.url())
  })
  async function audit(name) {
    const report = await new AxeBuilder({ page: p }).analyze()
    for (const v of report.violations)
      faults.push([name, v.id, v.nodes[0].target, v.nodes[0].failureSummary])
  }
  for (const route of pages()) {
    const missing = route.path === '/404.html'
    const result = await p.goto(missing ? '/missing-page/' : route.path)
    assert.equal(result.status(), missing ? 404 : 200)
    await p.evaluate(async () => {
      document.querySelectorAll('img').forEach((i) => (i.loading = 'eager'))
      await document.fonts.ready
      await Promise.all([...document.images].map((i) => i.decode()))
    })
    if (!missing) {
      const dimensions = await p.evaluate(async (id) => {
        const img = new Image()
        img.src = '/social/' + id + '.jpg'
        await img.decode()
        return [img.naturalWidth, img.naturalHeight]
      }, socialId(route))
      assert.deepEqual(dimensions, [1200, 630])
    }
    await audit(route.path)
    for (const width of [1440, 1024, 821, 768, 681, 390, 320]) {
      await p.setViewportSize({ width, height: width < 800 ? 800 : 900 })
      const problems = await p.evaluate(() => {
        const r = (s) => document.querySelector(s)?.getBoundingClientRect()
        const issues = []
        if (document.documentElement.scrollWidth > innerWidth) issues.push('horizontal overflow')
        if (r('nav').width && r('nav').left < r('.brand').right + 4) issues.push('nav collision')
        if (r('.watch')) {
          const text = document.createRange()
          text.selectNodeContents(document.querySelector('.guide-heading h1'))
          const bounds = text.getBoundingClientRect()
          if (r('.watch').top < bounds.bottom && r('.watch').left < bounds.right + 12)
            issues.push('cover button collision')
        }
        return issues
      })
      if (problems.length) faults.push([route.path, width, problems])
    }
    if (route.trip) {
      await p.click('.watch')
      await p.waitForFunction(() => document.querySelector('.cinema video').currentTime > 0)
      await p.keyboard.press('Escape')
      await p.waitForSelector('.watch:focus')
      await p.click('.guide-overview button')
      assert.equal(await p.inputValue('form select'), route.trip.name)
      await p.keyboard.press('Escape')
      const pdf = await context.request.get(await p.getAttribute('a[download]', 'href'))
      assert.equal(pdf.headers()['content-type'], 'application/pdf')
      assert.ok((await pdf.body()).toString('ascii', 0, 5) === '%PDF-')
      if (route.trip.id === 'japan') {
        await p.click('.estimate-link')
        await p.fill('.people', '0')
        assert.equal(await p.isDisabled('.bill button'), true)
        await p.fill('.people', '3')
        await p.fill('.duration', '8')
        await p.fill('.air', '400')
        await p.fill('.daily', '25')
        assert.equal(await p.textContent('.bill .amount'), 'US$7,350')
        await p.click('.bill button')
        assert.equal(await p.inputValue('[name=travellers]'), '3')
        assert.match(await p.inputValue('[name=notes]'), /7,350/)
        await p.keyboard.press('Escape')
      }
      const whatsapp = new URL(await p.getAttribute('.chat', 'href'))
      assert.ok(whatsapp.searchParams.get('text').includes(route.trip.name))
      await p.click('.stop:nth-of-type(3)')
      assert.equal(await p.textContent('.map-caption strong'), route.trip.route[2][0])
      await p.click('[aria-label="Next stop"]')
      assert.equal(await p.textContent('.map-caption strong'), route.trip.route[3][0])
      await p.click('[data-photo="0"]')
      if (route.trip.id === 'japan') await audit('gallery')
      for (let i = 1; i <= 5; i++) {
        await p.locator('.full-photo').evaluate((img) => img.decode())
        assert.equal(await p.textContent('.light-head span'), i + ' / 5')
        await p.keyboard.press('ArrowRight')
      }
      await p.click('.light-head .close')
      await p.waitForSelector('[data-photo="0"]:focus')
      await p.click('.share')
      assert.equal(await p.evaluate(() => window.copied), base + route.path)
    }
    console.log('Checked', route.path)
  }
  await p.goto('/holiday-finder/')
  await p.waitForSelector('.quiz')
  assert.ok(await p.isDisabled('.next-step'))
  const answers = ['couple', 'beach', '1', '7', '800']
  for (const [i, value] of answers.entries()) {
    const choice = 'input[name="question-' + i + '"][value="' + value + '"]'
    await p.check(choice)
    await p.click('.next-step')
    if (!i) {
      await p.click('.previous-step')
      assert.ok(await p.isChecked(choice))
      await p.click('.next-step')
    }
  }
  await audit('shortlist')
  assert.equal(await p.locator('.match-card').count(), 3)
  assert.equal(await p.locator('.match-card').first().getAttribute('data-id'), 'andaman')
  assert.match(await p.locator('.tradeoff').last().textContent(), /Above your budget/)
  await p.click('a[href="#top"]')
  assert.ok(p.url().includes('#picks='))
  await p.click('.share')
  assert.equal(
    await p.evaluate(() => window.copied),
    base + '/holiday-finder/#picks=' + answers.join(','),
  )
  await p.reload()
  await p.locator('.clip').first().click()
  await p.waitForFunction(() => document.querySelector('.cinema video').currentTime > 0)
  await p.keyboard.press('Escape')
  await p.click('.edit')
  assert.ok(await p.isChecked('input[value=couple]'))
  for (let i = 0; i < 5; i++) await p.click('.next-step')
  await p.click('.restart')
  assert.equal(await p.locator('.quiz input:checked').count(), 0)
  await p.goto('/')
  await p.waitForSelector('[aria-label="Play films"]')
  assert.equal(await p.locator('.films [src]').count(), 0)
  await p.click('.menu')
  await p.click('nav a[href="/destinations/"]')
  await p.waitForURL('**/destinations/')
  await p.selectOption('#month', '1')
  assert.equal(await p.locator('.trip:visible').count(), 2)
  await p.selectOption('#month', '')
  assert.equal(await p.locator('.trip:visible').count(), 6)
  await p.setViewportSize({ width: 1280, height: 850 })
  await p.emulateMedia({ reducedMotion: 'no-preference' })
  await p.goto('/')
  await p.waitForFunction(() => document.querySelector('.current').currentTime > 0)
  const currentVideo = p.locator('.films .current')
  await p.click('header [data-plan]')
  assert.equal(await currentVideo.evaluate((video) => video.paused), true)
  await p.keyboard.press('Escape')
  await p.waitForFunction(() => !document.querySelector('.films .current').paused)
  await p.click('.play')
  await p.click('header [data-plan]')
  await p.keyboard.press('Escape')
  await p.waitForSelector('dialog', { state: 'hidden' })
  assert.equal(await currentVideo.evaluate((video) => video.paused), true)
  await p.click('.next')
  await p.click('#explore')
  await p.waitForURL('**/destinations/japan/')
  await p.click('.guide-overview button')
  // Measure contrast after the dialog has faded in.
  await p.locator('dialog[open]').evaluate(async (dialog) => {
    await Promise.all(dialog.getAnimations().map((animation) => animation.finished))
  })
  await audit('quote')
  await p.fill('form [name=name]', 'Website test')
  await p.fill('form [name=email]', 'test@example.org')
  await p.route(base + '/', (route) => route.fulfill({ status: 503 }), { times: 1 })
  await p.click('form button')
  await p.waitForSelector('form [role=alert]:visible')
  assert.equal(await p.inputValue('[name=name]'), 'Website test')
  await p.click('form button')
  await p.waitForSelector('#thanks:visible')
  assert.equal(JSON.parse(await readFile(join(store, 'enquiries.jsonl'), 'utf8')).destination, 'Japan')
  await p.keyboard.press('Escape')
  await p.waitForSelector('.guide-overview button:focus')
  assert.deepEqual(faults, [])
  console.log('Browser checks passed')
} finally {
  await browser?.close()
  child.kill()
  await rm(store, { recursive: true, force: true })
}
