// The payment watcher can live on another machine than the shop. The shop asks two questions,
// "where should this order pay" and "did it arrive". Nothing else crosses, no wallet RPC
// is reachable from outside, and no message, name or song is ever sent here.
//   NP_WATCH_SECRET=<64 hex> node server/watch.mjs        (loopback, put a TLS tunnel in front)
import {createHash,timingSafeEqual} from 'node:crypto'
import {createServer} from 'node:http'
import {pathToFileURL} from 'node:url'
import {createPayments} from './payment.mjs'

const isSecret = s => typeof s === 'string' && /^[0-9a-f]{64}$/.test(s)
const hash = s => createHash('sha256').update(String(s)).digest()

export function choosePayments(env = process.env,request = fetch) {
  return env.NP_WATCH_URL ? createRemotePayments(env,request) : createPayments(env)
}

export function createRemotePayments(env = process.env,request = fetch) {
  let base = null
  try {
    const url = new URL(env.NP_WATCH_URL)
    // Plain HTTP is only for a watcher on this machine.
    if (url.protocol === 'https:' || ['127.0.0.1','localhost'].includes(url.hostname)) base = url
  } catch {}
  const ready = !!base && isSecret(env.NP_WATCH_SECRET)
  async function ask(path,body) {
    if (!ready) throw new Error('Testnet checkout unavailable')
    try {
      const res = await request(new URL(path,base),{
        method:'POST',redirect:'error',signal:AbortSignal.timeout(9000),
        headers:{Authorization:'Bearer '+env.NP_WATCH_SECRET,'Content-Type':'application/json'},
        body:JSON.stringify(body)
      })
      if (!res.ok) throw 0
      return await res.json()
    } catch { throw new Error('Testnet checkout unavailable') }
  }
  return {
    ready,
    invoice:(order,amount) => ask('/invoice',{order,amount}),
    inspect:(order,{amount,since,need}) => ask('/inspect',{order,amount,since,need}),
    async probe() {
      if (!ready) return {ok:false,reason:'not_configured',height:null}
      try { return await ask('/probe',{}) } catch { return {ok:false,reason:'unreachable',height:null} }
    }
  }
}

export function createWatcher({payments = createPayments(),secret = process.env.NP_WATCH_SECRET} = {}) {
  if (!isSecret(secret)) throw new Error('NP_WATCH_SECRET must be 64 hexadecimal characters.')
  return createServer(async (req,res) => {
    const reply = (status,data) => { res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'}); res.end(JSON.stringify(data)) }
    try {
      if (req.method !== 'POST' || !timingSafeEqual(hash(req.headers.authorization),hash('Bearer '+secret))) return reply(404,{})
      let text = ''
      for await (const chunk of req.setEncoding('utf8')) if ((text += chunk).length > 1024) return reply(413,{})
      const {order,amount,since,need} = JSON.parse(text)
      if (req.url === '/probe') return reply(200,await payments.probe())
      if (req.url === '/invoice') return reply(200,await payments.invoice(order,amount))
      if (req.url === '/inspect') return reply(200,await payments.inspect(order,{amount,since,need}))
      reply(404,{})
    } catch { reply(503,{}) }
  })
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const port = Number(process.env.NP_WATCH_PORT || 4230)
  createWatcher().listen(port,'127.0.0.1',() => console.log('Payment watcher on 127.0.0.1:'+port))
}
