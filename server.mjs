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
  const bundler = await vite({ server: { middlewareMode: true, hmr: { server } } })
  app.use(bundler.middlewares)
} else app.use(express.static('dist'))
server.listen(port, host, () => console.log('Mercury Holidays at http://' + host + ':' + port))
