import {mkdirSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {createHash,randomUUID} from 'node:crypto'
import {createInference} from './inference.mjs'
import {createPayments} from './payment.mjs'

const LIMIT=120000, TURNS=12
const err=(status,error)=>({status,data:{error}})
const ok=data=>({status:200,data})
const digest=s=>createHash('sha256').update(s).digest('hex')
const isNonce=s=>typeof s==='string'&&/^[a-f0-9-]{36}$/.test(s)
function localDatabase(){
 const dir=new URL('../.data/',import.meta.url)
 mkdirSync(dir,{recursive:true,mode:0o700})
 return new DatabaseSync(fileURLToPath(new URL('chapters.sqlite',dir)))
}

// A profile secret authorizes access. Its digest and a random invoice selector
// are distinct from the per-request nonce sent to the inference provider.
export function createApi({db=localDatabase(),music=createInference(),payments=createPayments()}={}){
 db.exec(`PRAGMA foreign_keys=ON;
 PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS books(
  id TEXT PRIMARY KEY, owner TEXT UNIQUE NOT NULL, proof TEXT UNIQUE, state TEXT NOT NULL
 );
 CREATE TABLE IF NOT EXISTS turns(
  nonce TEXT PRIMARY KEY, book TEXT NOT NULL REFERENCES books(id),
  client TEXT NOT NULL, remote TEXT UNIQUE, held INTEGER NOT NULL, cost INTEGER,
  UNIQUE(book,client)
 );`)
 const one=(sql,...args)=>db.prepare(sql).get(...args)
 const run=(sql,...args)=>db.prepare(sql).run(...args)
 function atomic(fn){
   db.exec('BEGIN IMMEDIATE')
   try{const result=fn();db.exec('COMMIT');return result}
   catch(e){db.exec('ROLLBACK');throw e}
 }
 const bookFor=owner=>one('SELECT * FROM books WHERE owner=?',owner)
 function budget(id){
   const {held,spent,used}=one('SELECT coalesce(sum(held),0) held,coalesce(sum(cost),0) spent,count(*) used FROM turns WHERE book=? AND (held>0 OR cost>0)',id)
   return {spent,held,remaining:LIMIT-held-spent,limit:LIMIT,turnsLeft:Math.max(0,TURNS-used),ceiling:music.ceiling}
 }
 function complete(key,cost,remote){
   if(!Number.isSafeInteger(cost)||cost<0||cost>(one('SELECT held FROM turns WHERE nonce=?',key)?.held||music.ceiling))return false
   const updated=run('UPDATE turns SET held=0,cost=?,remote=coalesce(remote,?) WHERE nonce=? AND cost IS NULL AND (remote IS NULL OR remote=?)',cost,remote||null,key,remote||null)
   if(updated.changes===1)return true
   // A status check may already have reconciled the same order.
   return !!remote && !!one('SELECT 1 FROM turns WHERE nonce=? AND remote=? AND cost=?',key,remote,cost)
 }
 async function recover(id){
   for(const old of db.prepare('SELECT nonce,remote,held FROM turns WHERE book=? AND held>0').all(id)){
     try{
       const status=await music.reconcile(old.remote,old.nonce,old.held)
       if(status)complete(old.nonce,status.cost,status.orderId)
     }catch{/* Unknown charge stays reserved. No repeat purchase. */}
   }
 }
 async function confirm(book){
   const found=await payments.inspect(book.id)
   return atomic(()=>{
     const current=bookFor(book.owner)
     const state=found.status
     if(state!=='confirmed'||!found.reference){
       const next=state==='review'||current.proof?'review':'pending'
       run('UPDATE books SET state=? WHERE id=?',next,current.id)
       return next
     }
     const existing=one('SELECT id FROM books WHERE proof=?',found.reference)
     if((existing&&existing.id!==current.id)||(current.proof&&current.proof!==found.reference)){
       run("UPDATE books SET state='review' WHERE id=?",current.id)
       return 'review'
     }
     run("UPDATE books SET proof=?,state='active' WHERE id=?",found.reference,current.id)
     return 'active'
   })
 }
 async function handle(route,body,auth){
   const enabled=!!(music.ready&&payments.ready)
   if(route==='availability')return ok({enabled,limit:LIMIT,turns:TURNS})
   if(!enabled)return err(503,'offline')
   if(typeof auth!=='string'||!/^Bearer [0-9a-f]{64}$/.test(auth))return err(401,'credential')
   const owner=digest(auth)
   let book=bookFor(owner)
   if(route==='invoice'){
     if(!book){
       run("INSERT INTO books (id,owner,state) VALUES (?,?,'pending')",randomUUID(),owner)
       book=bookFor(owner)
     }
     if(book.state!=='pending')return ok({state:book.state,...budget(book.id)})
     return ok({state:'pending',invoice:await payments.invoice(book.id),...budget(book.id)})
   }
   if(!book)return err(404,'no_chapter')
   if(route==='status'){
     const state=await confirm(book)
     if(budget(book.id).held)await recover(book.id)
     return ok({state,...budget(book.id)})
   }
   if(route!=='talk')return err(404,'route')
   if(!isNonce(body.id)||body.consent!==true)return err(400,'consent')
   if(book.state!=='active'||await confirm(book)!=='active')return err(403,'no_grant')
   const nonce=randomUUID()
   const reason=atomic(()=>{
     if(bookFor(owner).state!=='active')return 'no_grant'
     if(one('SELECT 1 FROM turns WHERE book=? AND client=?',book.id,body.id))return 'repeated'
     const b=budget(book.id)
     if(b.held)return 'in_progress'
     if(b.turnsLeft<=0||b.remaining<music.ceiling)return 'budget'
     run('INSERT INTO turns (nonce,book,client,held) VALUES (?,?,?,?)',nonce,book.id,body.id,music.ceiling)
   })
   if(reason)return err(409,reason)
   const {kind,text,context,allowed,event}=body
   try{
     const answer=await music.run({kind,text,context,allowed,...(event?{event}:{})},id=>{
       run('UPDATE turns SET remote=? WHERE nonce=?',id,nonce)
     },nonce)
     if(!complete(nonce,answer.cost,answer.orderId))return err(409,'unsettled')
     return ok({line:answer.line,action:answer.action,...budget(book.id)})
   }catch(e){
     complete(nonce,e.cost,e.orderId)
     return err(503,'unavailable')
   }
 }
 return {handle,close:()=>db.close()}
}
