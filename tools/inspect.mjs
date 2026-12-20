// Read the latest local diagnostic only. Never print credentials, order IDs, buyer notes or delivery text.
import {readdirSync,readFileSync,statSync} from 'node:fs'
const root=new URL('../.data/',import.meta.url)
const files=readdirSync(root).filter(name=>/^probe-[a-z0-9-]+\.json$/.test(name)).map(n=>new URL(n,root))
files.sort((a,b)=>statSync(b).mtimeMs-statSync(a).mtimeMs)
if(!files.length)throw Error('No local probe found.')
const {orderId,nonce}=JSON.parse(readFileSync(files[0],'utf8'))
if(!/^[a-zA-Z0-9_-]{1,128}$/.test(orderId||''))throw Error('No provider reference available.')
const res=await fetch('https://overpay.com/api/v1/orders/'+orderId,{redirect:'error',signal:AbortSignal.timeout(12000),headers:{Authorization:'Bearer '+process.env.OVERPAY_TOKEN}})
if(!res.ok)throw Error('Status unavailable.')
const {data}=await res.json()
if(data.id!==orderId||data.client_session_id!==nonce)throw Error('Unexpected reference.')
let d={}
try{d=JSON.parse(data.delivered_content)||{}}catch{}
const safe=v=>typeof v==='string'&&/^[a-z_-]{1,48}$/i.test(v)?v:undefined
const model=v=>typeof v==='string'&&/^~?openai\/[a-zA-Z0-9.-]{2,56}$/.test(v)?v:undefined
console.log({
  payment:safe(data.payment_status), fulfillment:safe(data.fulfillment_status),
  refund:safe(data.refund_status), settledCents:data.settled_amount_cents,
  errorCode:safe(data.rejection?.reason_code)||safe(d.reason_code)||safe(d.error?.code),
  listingVariant:model(data.variant_key), deliveredModel:model(d.model)
})
