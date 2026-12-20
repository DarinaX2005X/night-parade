// The same shop as server.mjs, for a host that runs functions instead of a process.
// Orders live in Redis here, payments are watched by server/watch.mjs on another machine.
import {answer,once} from '../server/http.mjs'

const open = once(async () => (await import('../server/api.mjs')).createApi({background:false}))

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
