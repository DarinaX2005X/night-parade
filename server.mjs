import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {join, extname} from 'node:path'
import {answer, once} from './server/http.mjs'

const dir = fileURLToPath(new URL('.',import.meta.url))
const port = Number(process.env.PORT || 4212)
const script = 'text/javascript; charset=utf-8'
const types = {'.html':'text/html; charset=utf-8','.mjs':script,'.js':script,'.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp'}
// Every path segment is spelled out, so a dot file, a parent folder or a server file never matches.
const allowed = /^(?:index\.html|[\w-]+\.css|src\/(?:[\w-]+\/){0,4}[\w-]+(?:\.[\w-]+)*\.(?:css|mjs|js|json|png|webp|svg)|art\/(?:[\w-]+\/){0,2}[\w-]+\.(?:svg|woff2|png|webp|json))$/
const shop = once(async () => (await import('./server/api.mjs')).createApi())
const reply = (res,status,data) => { res.writeHead(status,{'Content-Type':'application/json'}); res.end(JSON.stringify(data)) }

createServer(async (req,res) => {
  res.setHeader('Cache-Control','no-store')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'")
  res.setHeader('Referrer-Policy','no-referrer')
  try {
    if (!['127.0.0.1:'+port,'localhost:'+port].includes(req.headers.host)) return reply(res,403,{error:'host'})
    const path = new URL(req.url,'http://localhost').pathname
    if (path.startsWith('/api/')) {
      const {status,data} = await answer(shop,{
        method:req.method,headers:new Headers(Object.entries(req.headers).filter(([,v]) => typeof v === 'string')),
        origin:'http://'+req.headers.host,route:path.slice(5),chunks:req,peer:req.socket.remoteAddress
      })
      return reply(res,status,data)
    }
    if (!['GET','HEAD'].includes(req.method)) return reply(res,405,{error:'method'})
    const asset = path === '/' ? 'index.html' : path.slice(1)
    if (!allowed.test(asset)) return reply(res,404,{error:'not-found'})
    const bytes = await readFile(join(dir,asset))
    res.writeHead(200,{'Content-Type':types[extname(asset)],'Content-Length':bytes.length})
    res.end(req.method === 'HEAD' ? undefined : bytes)
  } catch (e) {
    if (!res.headersSent) reply(res,e.code === 'ENOENT' ? 404 : 503,{error:'unavailable'})
    else res.end()
  }
}).listen(port,'127.0.0.1',() => console.log('Night Parade at http://127.0.0.1:'+port))
