// Talks to our own server. Every call resolves to plain data, or throws an
// error whose `code` the screens know how to explain.
import {orderKey} from './keep.mjs'

export class Trouble extends Error {
  constructor(code,status=0,data=null) { super(code); this.code=code; this.status=status; this.data=data }
}
export function createServer({base='/api/',wait=30000}={}) {
  async function post(route,body={},{key=false,timeout=wait}={}) {
    const stop=AbortSignal.timeout(timeout)
    let res,data
    try {
      res=await fetch(base+route,{method:'POST',signal:stop,headers:{'Content-Type':'application/json',...(key&&{Authorization:'Bearer '+orderKey.get()})},body:JSON.stringify(body)})
      data=await res.json()
    } catch(e) { throw new Trouble(e?.name==='TimeoutError'?'slow':'offline') }
    if(!res.ok) throw new Trouble(data?.error??'unavailable',res.status,data)
    return data
  }
  return {
    shop:()=>post('shop',{},{timeout:9000}),
    sketch:ask=>post('sketch',ask,{timeout:9000}),
    order:ask=>post('order',ask,{key:true}),
    orders:()=>post('orders',{},{key:true,timeout:12000}),
    status:order=>post('status',{order},{key:true,timeout:20000}),
    compose:ask=>post('compose',ask,{key:true,timeout:90000}),
    withdraw:order=>post('withdraw',{order},{key:true}),
    song:id=>post('song',{id},{timeout:12000}),
    health:()=>post('health',{},{timeout:9000}),
    talk:ask=>post('talk',ask,{key:true,timeout:9000})
  }
}
