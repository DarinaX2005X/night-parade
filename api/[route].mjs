// The same shop as server.mjs, for a host that runs functions instead of a process.
// Orders live in Redis here, payments are watched by server/watch.mjs on another machine.
import {answer,once} from '../server/http.mjs'

// Without an order database nothing may be sold here and no AI may be bought. The sample song and
// the free try-out still work, from memory that is gone when the function stops.
const stored = env => !!(env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL)
const unsold = env => Object.fromEntries(Object.entries(env).filter(([name]) => !/^(?:NP_|OVERPAY_)/.test(name)))

const open = once(async () => {
  const {createApi} = await import('../server/api.mjs')
  if (stored(process.env)) return createApi({background:false})
  const {sqliteStore} = await import('../server/store.mjs')
  return createApi({background:false,env:unsold(process.env),store:await sqliteStore(':memory:')})
})

export async function POST(request) {
  let result
  try {
    const url = new URL(request.url)
    result = await answer(open,{
      method:'POST',headers:request.headers,origin:'https://'+request.headers.get('host'),
      route:url.pathname.split('/').at(-1),chunks:request.body,peer:request.headers.get('x-real-ip')
    })
  } catch { result = {status:503,data:{error:'unavailable'}} }
  return Response.json(result.data,{status:result.status,headers:{'Cache-Control':'no-store'}})
}
