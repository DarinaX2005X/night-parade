// Operator-only diagnostic. Never triggered by game startup or tests.
import {createInference} from '../server/inference.mjs'
import {randomUUID} from 'node:crypto'
import {mkdirSync,writeFileSync,renameSync} from 'node:fs'
const service=createInference()
if(process.argv[2]!=='--one-order'||!service.ready||service.ceiling>20000){
  console.error('A single test order must be explicitly enabled. No request made.')
  process.exit(1)
}
const dir=new URL('../.data/',import.meta.url)
mkdirSync(dir,{recursive:true,mode:0o700})
const reservation=new URL('probe-pending.json',dir)
const nonce=randomUUID()
try{
  writeFileSync(reservation,JSON.stringify({nonce}),{flag:'wx',mode:0o600})
}catch{
  console.error('Check the earlier diagnostic order before making another one.')
  process.exit(1)
}
let orderId
const record=cost=>{
  writeFileSync(reservation,JSON.stringify({nonce,orderId,cost}))
  if(Number.isSafeInteger(cost))renameSync(reservation,new URL('probe-'+nonce+'.json',dir))
}
try{
  const result=await service.run({
    kind:'brass', text:'Inez, can you open tonight if I find Sol?',
    context:{trust:0,memory:'missed',promise:false,requestedSol:false,joined:[],rehearsed:[],route:''},
    allowed:['promise','invite','story','pass']
  },id=>{orderId=id;record(null)},nonce)
  record(result.cost)
  console.log('Inez:',result.line)
  console.log('Proposed choice:',result.action,'Settled cost USD:',(result.cost/1e6).toFixed(6))
}catch(error){
  record(error.cost??null)
  console.error('Diagnostic incomplete.',error.code||'unavailable',Number.isSafeInteger(error.cost)?'Settled microdollars '+error.cost:'Cost pending')
  process.exitCode=1
}
