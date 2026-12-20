// Follows one real testnet payment from invoice to receipt and prints what the buyer waited.
// It creates the order and never sends money. The order's private key stays in the file you name.
//   node tools/testpay.mjs <key file outside the repository> [http://127.0.0.1:4212]
import {randomBytes} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {isAbsolute,relative,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const [file,base = 'http://127.0.0.1:4212'] = process.argv.slice(2)
const root = fileURLToPath(new URL('..',import.meta.url))
const away = file ? relative(root,resolve(file)) : ''
if (!away.startsWith('..') && !isAbsolute(away)) {
  console.error('Name a key file outside the repository.'); process.exit(1)
}
if (!existsSync(file)) writeFileSync(file,JSON.stringify({key:randomBytes(32).toString('hex')}),{mode:0o600,flag:'wx'})
const saved = JSON.parse(readFileSync(file,'utf8'))
const ask = async (route,body = {}) => {
  const res = await fetch(base+'/api/'+route,{method:'POST',signal:AbortSignal.timeout(20_000),
    headers:{Origin:base,'Content-Type':'application/json',Authorization:'Bearer '+saved.key},body:JSON.stringify(body)})
  const data = await res.json()
  if (!res.ok) throw new Error(data.error)
  return data
}
const shop = await ask('shop')
const order = saved.order ? await ask('status',{order:saved.order}) :
  await ask('order',shop.ai ? {kind:'serenade'} : {kind:'edition',item:shop.editions[0]})
writeFileSync(file,JSON.stringify({...saved,order:order.order}),{mode:0o600})
console.log(`Order for ${order.kind}${order.item ? ' '+order.item : ''}, ${order.price} TAZ, state ${order.state}`)
if (order.invoice) console.log('\nPay this request from a testnet wallet, once:\n\n'+order.invoice.uri+'\n')

let last = '', first
const started = Date.now()
while (Date.now()-started < 3*3600e3) {
  const now = await ask('status',{order:order.order}).catch(() => null)
  const line = now && [now.state,now.confirmations+'/'+now.need,now.why,now.extra && 'extra '+now.extra,now.receipt].filter(Boolean).join(' ')
  if (line && line !== last) {
    if (now.state !== 'waiting') first ??= Date.now()
    console.log(new Date().toISOString().slice(11,19),line,first ? `${Math.round((Date.now()-first)/1000)} s after it was first seen` : '')
    last = line
  }
  if (now && ['paid','review'].includes(now.state)) process.exit(now.state === 'paid' ? 0 : 1)
  await new Promise(r => setTimeout(r,3000))
}
