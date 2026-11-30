import { createServer } from 'node:http'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'

const PORT = Number(process.env.PORT || 3000)
const HOST = process.env.HOST || '0.0.0.0'
const ROOT = resolve(process.cwd(), 'dist')

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

function sendFile(response, filePath, statusCode = 200) {
  const type = MIME[extname(filePath).toLowerCase()] ?? 'application/octet-stream'
  const isHashedAsset = filePath.includes(`${ROOT}/assets/`)
  response.writeHead(statusCode, {
    'Content-Type': type,
    'Cache-Control': isHashedAsset ? 'public, max-age=31536000, immutable' : 'no-cache',
    'X-Content-Type-Options': 'nosniff',
  })
  createReadStream(filePath).pipe(response)
}

const server = createServer((request, response) => {
  const method = request.method ?? 'GET'
  if (method !== 'GET' && method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' })
    response.end('Method Not Allowed')
    return
  }

  const rawPath = decodeURIComponent((request.url ?? '/').split('?')[0])
  const safePath = normalize(rawPath).replace(/^(\.\.[/\\])+/, '')
  const candidate = join(ROOT, safePath)

  let filePath = null
  if (rawPath !== '/' && existsSync(candidate) && statSync(candidate).isFile()) {
    filePath = candidate
  } else if (existsSync(join(ROOT, 'index.html'))) {
    filePath = join(ROOT, 'index.html')
  }

  if (!filePath) {
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('Build output not found. Run "npm run build" first.')
    return
  }

  try {
    sendFile(response, filePath)
  } catch {
    response.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
    response.end('Could not serve the application.')
  }
})

server.listen(PORT, HOST, () => {
  console.log(`DukaanVoice is running at http://${HOST}:${PORT}`)
})
