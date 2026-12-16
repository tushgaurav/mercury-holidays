import { readFile } from 'node:fs/promises'
import express from 'express'
import { createServer } from 'node:http'
import { saveEnquiry } from './enquiries.mjs'

const app = express()
const server = createServer(app)
const dev = process.argv.includes('--dev')
const arg = (flag) => process.argv[process.argv.indexOf(flag) + 1]
const port = Number(
  process.argv.includes('--port') ? arg('--port') : process.env.PORT || (dev ? 5173 : 4173),
)
const host = process.argv.includes('--host')
  ? arg('--host') || '0.0.0.0'
  : process.env.HOST || '127.0.0.1'

app.disable('x-powered-by')
app.post('/', express.urlencoded({ extended: false, limit: '20kb', parameterLimit: 12 }), (req, res) => {
  if (req.headers['sec-fetch-site'] === 'cross-site') return res.sendStatus(403)
  try {
    res.sendStatus(saveEnquiry(req.body) ? 201 : 400)
  } catch {
    res.sendStatus(500)
  }
})

if (dev) {
  const { createServer: vite } = await import('vite')
  const bundler = await vite({ appType: 'custom', server: { middlewareMode: true, hmr: { server } } })
  app.use(bundler.middlewares)

  app.use(async (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next()
    const { render, pages } = await bundler.ssrLoadModule('/site/render.mjs')
    const routes = pages()
    const page = routes.find((p) => p.path === req.path)
    if (!page && routes.some((p) => p.path === req.path + '/')) return res.redirect(301, req.path + '/')
    const shell = await readFile('index.html', 'utf8')
    const html = render(shell, page || routes.find((p) => p.path === '/404.html'))
    res
      .status(page && req.path !== '/404.html' ? 200 : 404)
      .send(await bundler.transformIndexHtml(req.path, html))
  })
} else {
  app.use(express.static('dist'))
  app.use((_req, res) => res.status(404).sendFile('404.html', { root: 'dist' }))
}
server.listen(port, host, () => console.log('Mercury Holidays at http://' + host + ':' + port))
