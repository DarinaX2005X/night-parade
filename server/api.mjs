import {randomBytes,randomUUID} from 'node:crypto'
import {coins,editionsForSale,settings} from './config.mjs'
import {digest,open,seal} from './envelope.mjs'
import {createComposer} from './compose.mjs'
import {createInference} from './inference.mjs'
import {createLedger} from './ledger.mjs'
import {cause,createService,everyone} from './service.mjs'
import {createPayments} from './payment.mjs'
import {openStore} from './store.mjs'
import {playable,readRequest,sketchSong} from './song.mjs'
import {readFileSync} from 'node:fs'

const err = (status,error,more) => ({status,data:{error,...more}})
const ok = data => ({status:200,data})
const isUuid = s => typeof s === 'string' && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(s)
const isSong = s => typeof s === 'string' && /^[A-Za-z0-9_-]{22}$/.test(s)
const dollars = micros => micros/1e6
const DAY = 86_400
let sample
try { sample = JSON.parse(readFileSync(new URL('./sample.json',import.meta.url),'utf8')) } catch { sample = null }

// A player key authorises everything that belongs to a buyer. We keep its digest only.
// An order number goes to the payment watcher, a separate random key goes to Overpay
// and a third random id opens the song. None of them can be worked out from another.
export async function createApi(options = {}) {
  // background: a long-lived server may finish a waiting song after answering. A function may not.
  const {env = process.env, now = Date.now, random, background = true, single = false, fetchImpl, wait} = options
  const boot = randomUUID()
  const line = {env,...(fetchImpl && {fetchImpl}),...(wait && {wait})}
  // Pretend providers and pretend payments write pretend orders. They get a throwaway database or nothing.
  if (['music','composer','payments','fetchImpl'].some(part => options[part]) && !options.store?.temporary)
    throw new Error('A stand-in needs an explicit temporary database.')
  const config = options.config ?? settings(env)
  const store = options.store ?? await openStore(env)
  const editions = options.editions ?? await editionsForSale()
  const music = options.music ?? createInference(line)
  const composer = options.composer ?? createComposer(line)
  const payments = options.payments ?? createPayments(env)
  const ledger = createLedger(store,config.spend,{now,lookup:{
    song:(remote,key,amount) => composer.recover(remote,key,amount),
    talk:(remote,key,amount) => music.reconcile(remote,key,amount)
  }})
  const songs = createService({name:'song',store,ledger,client:composer,now,random})
  const voices = createService({name:'talk',store,ledger,client:music,now,random})
  const day = () => new Date(now()).toISOString().slice(0,10)
  const orderKey = id => 'order:'+id
  const changeOrder = (id,change) => store.update(orderKey(id),change)

  // --- Limits ---------------------------------------------------------------
  // Connection addresses are hashed with a random salt that is thrown away after two days.
  async function count(what,who,limit) {
    if (!who) return true
    const salt = await store.update('salt:'+day(),v => v ? undefined : {s:randomBytes(16).toString('hex')},2*DAY)
    let fits = false
    await store.update(`count:${what}:${day()}:${digest('count',salt.s+who)}`,v => {
      fits = (v?.n ?? 0) < limit
      return fits ? {n:(v?.n ?? 0)+1} : undefined
    },2*DAY)
    return fits
  }

  // --- Is the shop open? ----------------------------------------------------
  let till = {at:-Infinity}
  async function checkout() {
    if (now()-till.at > 8000) till = {at:now(),...await payments.probe()}
    return till
  }

  const stamp = at => at ? new Date(at).toISOString() : null
  async function health() {
    const pay = await checkout()
    let game = 'ok', ai = {ok:false,reason:'not_checked'}, last = [0,0]
    try {
      // The shop works when its database takes a note and gives it back.
      const mark = randomUUID()
      await store.update('health',() => mark,DAY)
      if ((await store.get('health'))?.value === undefined) throw new Error('store')
      ai = await songs.state()
      last = await Promise.all([songs.lastDelivered(),voices.lastDelivered()])
    } catch { game = 'away' }
    return {
      game,
      payments:{state:pay.ok ? 'ok' : 'away',reason:pay.reason ?? null,checked:stamp(pay.at),height:pay.height ?? null},
      inference:{service:'Overpay',state:ai.ok ? 'ok' : 'away',reason:ai.reason ?? null,cause:cause(ai.reason),
        checked:stamp(ai.checked),lastDelivered:stamp(Math.max(...last.map(at => at ?? 0)))}
    }
  }

  // --- Orders ---------------------------------------------------------------
  // Brings an order up to date with the chain. An unreachable watcher never changes a state.
  async function refresh(order) {
    if (order.final) return {order,live:true}
    let found
    try {
      found = await payments.inspect(order.id,{
        amount:order.price,since:Math.floor(order.created/1000),need:config.confirmations
      })
    } catch { return {order,live:false} }
    if (found.status === 'syncing') return {order,live:true}
    if (found.status === 'paid') {
      const claim = 'note:'+found.reference
      if (!await store.add(claim,{order:order.id}) && (await store.get(claim))?.value.order !== order.id)
        found = {status:'review',why:'claimed'}
    }
    const next = await changeOrder(order.id,o => {
      const same = o.state === found.status && o.confirmations === (found.confirmations ?? 0) &&
        (o.extra ?? 0) === (found.extra ?? 0) && o.why === found.why
      if (same || o.final) return
      o.state = found.status
      o.confirmations = found.confirmations ?? 0
      o.extra = found.extra || undefined
      o.why = found.why
      if (found.status === 'paid') {
        o.proof = found.reference
        o.final = found.confirmations >= config.final || undefined
      }
      return o
    })
    return {order:next,live:true}
  }
  const view = (order,live = true) => ({
    order:order.id, kind:order.kind, ...(order.item && {item:order.item}),
    state:order.state, confirmations:order.confirmations, need:config.confirmations, live,
    price:coins(order.price), ...(order.extra && {extra:order.extra}), ...(order.why && {why:order.why}),
    ...(order.kind === 'serenade' && {made:!!order.gift,takesLeft:Math.max(0,config.takes-order.takes),
      // saved: the line is kept, locked, and will be composed by itself once the service answers.
      saved:!!order.pending,composing:!!order.work,...(order.refused && {refused:order.refused})}),
    ...(order.kind === 'edition' && order.state === 'paid' && {receipt:receipt(order)})
  })
  const receipt = order => 'NP-'+digest('receipt',order.id).slice(0,12).toUpperCase().match(/.{4}/g).join('-')
  const mine = async owner => {
    const ids = (await store.get('owner:'+owner))?.value.orders ?? []
    return (await Promise.all(ids.map(id => store.get(orderKey(id))))).filter(Boolean).map(d => d.value)
  }

  async function order(owner,auth,{kind,item},peer) {
    if (!['serenade','edition'].includes(kind) || (kind === 'edition') !== (item !== undefined)) return err(400,'order')
    const all = await mine(owner)
    // Pressing the button twice, or coming back tomorrow, finds the same order.
    let current = all.find(o => o.kind === kind && o.item === item &&
      (kind === 'edition' || !o.gift) && o.state !== 'review')
    if (!current) {
      if (kind === 'edition' && !editions.includes(item)) return err(400,'order')
      if (!(await checkout()).ok) return err(503,'checkout_closed')
      if (kind === 'serenade' && !(await songs.state()).ok) return err(503,'composer_away')
      if (all.filter(o => o.state === 'waiting').length >= config.openOrders ||
          !await count('order',peer,config.ordersPerConnection)) return err(429,'limit')
      current = {id:randomUUID(),owner,kind,item,price:config.price[kind],created:now(),
        state:'waiting',confirmations:0,takes:0,attempts:0,spent:0}
      await store.add(orderKey(current.id),current)
      await store.update('owner:'+owner,v => ({orders:[...(v?.orders ?? []),current.id]}))
    }
    return status(current,auth)
  }
  async function status(found,auth) {
    let {order,live} = await refresh(found)
    if (order.state === 'paid' && order.pending && !order.gift) {
      const work = finishWaiting(order,auth).catch(() => {})
      if (!background) { await work; order = (await store.get(orderKey(order.id))).value }
    }
    const answer = view(order,live)
    if (order.state === 'waiting' && live) {
      try { answer.invoice = await payments.invoice(order.id,order.price) }
      catch { answer.live = false }
    }
    return ok(answer)
  }

  // --- Serenades ------------------------------------------------------------
  const songKey = id => 'song:'+digest('song',id)
  async function readSong(id) {
    const box = isSong(id) && (await store.get(songKey(id)))?.value.box
    const song = box && open(id,'song',box)
    return song && playable(song) ? song : null
  }
  const sealedLink = (order,auth) => order.gift && open(auth,'link/'+order.id,order.gift)?.id
  async function delivered(order,auth) {
    const id = sealedLink(order,auth), song = id && await readSong(id)
    return song ? ok({song,id,made:'ai',cost:dollars(order.spent),price:coins(order.price),
      takesLeft:Math.max(0,config.takes-order.takes)}) : err(410,'withdrawn')
  }
  async function keep(order,auth,song,spent) {
    const id = randomBytes(16).toString('base64url'), old = sealedLink(order,auth)
    await store.add(songKey(id),{box:seal(id,'song',song)})
    const next = await changeOrder(order.id,o => {
      for (const part of ['work','pending','refused','waits','notBefore']) delete o[part]
      return {...o,gift:seal(auth,'link/'+o.id,{id}),takes:o.takes+1,spent:o.spent+spent}
    })
    // A new version replaces the old one. The old link stops working.
    if (old) await store.remove(songKey(old))
    return delivered(next,auth)
  }
  // The sender's line waits under the sender's own key. We can only read it while they are here,
  // so a waiting song is composed on their next visit or poll, never from the database alone.
  const waiting = (order,auth) => order.pending ? open(auth,'line/'+order.id,order.pending) : null
  const lock = (order,auth,{masked,...said}) => order.gift ? {} : {pending:seal(auth,'line/'+order.id,said)}
  async function finishWaiting(order,auth) {
    const said = now() >= (order.notBefore ?? 0) && waiting(order,auth)
    if (said && (await songs.state()).ok) await compose(order,auth,{...said,consent:true})
  }
  const release = (id,cost) => changeOrder(id,o => {
    if (!o.work) return
    delete o.work
    o.spent += cost
    // An attempt that cost nothing, like a provider outage, is not held against the buyer.
    if (!cost) o.attempts = Math.max(0,o.attempts-1)
    return o
  })

  async function compose(found,auth,body) {
    // Asking again without again:true is a reload, a replay or a returning buyer. Same song, no charge.
    if (found.gift && body.again !== true) return delivered(found,auth)
    if (body.consent !== true) return err(400,'consent')
    const {request,error} = readRequest(body.line === undefined ? waiting(found,auth) ?? body : body)
    if (error) return err(422,error)
    let {order,live} = await refresh(found)
    if (order.state !== 'paid') return err(402,'unpaid',view(order,live))
    if (order.takes >= config.takes) return err(409,'takes')
    // The order stays paid and the line is kept for later. Meanwhile the sender hears their own
    // words in a handmade tune.
    const resting = async () => {
      const {pending} = await changeOrder(order.id,o => ({...o,...lock(o,auth,request)}))
      return err(503,'composer_away',{state:'paid',saved:!!pending,made:'hand',song:sketchSong(request)})
    }
    const unpark = refused => changeOrder(order.id,o => {
      if (!o.pending && !refused) return
      delete o.pending
      return {...o,...(refused && {refused})}
    })
    // Everyone else is served, only this song did not come back. Try it a few more times with
    // growing pauses, then leave it to the sender.
    const alone = async () => {
      const {waits} = await changeOrder(order.id,o => {
        const waits = (o.waits ?? 0)+1
        return {...o,waits,notBefore:now()+60_000*2**(waits-1)}
      })
      return waits < 5 ? resting() : stuck()
    }
    const stuck = async () => {
      await unpark()
      return err(503,'composer_stuck',{state:'paid',made:'hand',song:sketchSong(request)})
    }
    const print = digest('request',auth+JSON.stringify(request))

    if (order.work) {
      // An earlier attempt was cut off. Read it back before buying anything new.
      const {key,remote,held,at,print:earlier} = order.work, age = now()-at
      const over = single && order.work.boot !== boot // the process that started it is gone
      const past = (over || age > 50_000) && await composer.recover(remote ?? null,key,held,earlier === print ? request : null).catch(() => null)
      if (past) {
        await ledger.settle(key,past.cost)
        if (past.song) return keep(order,auth,past.song,past.cost)
        order = await release(order.id,past.cost)
      } else if (age < 180_000) return err(409,'in_progress')
    }
    if (!(await songs.state()).ok) return resting()

    // Refused lines cost nothing, so the number of tries needs its own limit.
    if (!await count('tries',order.id,config.triesPerOrder)) return err(429,'limit')
    let why
    for (let tries = 0; tries < 2; tries++) {
      const key = randomUUID(), held = composer.ceiling
      const claimed = await changeOrder(order.id,o => {
        // Somebody else may have finished this very song since we read the order.
        if (o.takes !== order.takes || (o.work && now()-o.work.at < 180_000) || o.attempts >= config.attempts) return
        // Kept before the order is placed, so even a crash right now ends in a finished song.
        return {...o,...lock(o,auth,request),attempts:o.attempts+1,work:{key,held,at:now(),print,boot}}
      })
      if (claimed.takes !== order.takes) return delivered(claimed,auth)
      if (claimed.work?.key !== key) return claimed.work ? err(409,'in_progress') : err(409,'attempts')
      if (!await ledger.reserve('song',key,held)) { await release(order.id,0); return resting() }
      let result
      try {
        result = await composer.compose(request,async remote => {
          await ledger.note(key,remote)
          await changeOrder(order.id,o => o.work?.key === key ? {...o,work:{...o.work,remote}} : undefined)
        },key,why)
      } catch (e) {
        // A known charge is settled. An unknown one stays held and is looked up later.
        if (await ledger.settle(key,e.cost)) await release(order.id,e.cost)
        // A code we do not know belongs to this line only. The sender can change it and try again.
        if (e.reason && !everyone(e.reason)) { await unpark('declined'); return err(422,'declined',{state:'paid'}) }
        return (await songs.doubt()).ok ? alone() : resting()
      }
      await ledger.settle(key,result.cost)
      await songs.worked(!!result.song)
      if (result.song) return keep(order,auth,result.song,result.cost)
      await release(order.id,result.cost)
      if (result.refused) { await unpark(result.refused); return err(422,result.refused) }
      why = result.why
    }
    // The service works but twice wrote something we would not play. That is for the sender to
    // decide, so nothing keeps trying on its own.
    return stuck()
  }

  // --- Street talk ----------------------------------------------------------
  const talkOpen = async () => music.ready && env.NP_TALK !== '0' && config.talkPerPlayer > 0 && ledger.room('talk',music.ceiling)
  async function talk(owner,body,peer) {
    if (!isUuid(body.id) || body.consent !== true) return err(400,'consent')
    if (!await talkOpen()) return err(503,'offline')
    // While the service is away the street answers at once from its written lines.
    if (await voices.away() && !(await voices.state()).ok) return err(503,'unavailable')
    if (!await store.add(`turn:${owner}:${body.id}`,1,DAY)) return err(409,'repeated')
    const busy = 'busy:'+owner
    if (!await store.add(busy,1,30)) return err(409,'in_progress')
    try {
      if (!await count('talk',owner,config.talkPerPlayer) || !await count('peer',peer,config.talkPerConnection))
        return err(429,'limit')
      const key = randomUUID()
      if (!await ledger.reserve('talk',key,music.ceiling)) return err(503,'budget')
      const {kind,text,context,allowed,event} = body
      try {
        const answer = await music.run({kind,text,context,allowed,...(event ? {event} : {})},id => ledger.note(key,id),key)
        await ledger.settle(key,answer.cost)
        await voices.worked(true)
        return ok({line:answer.line,action:answer.action})
      } catch (e) {
        await ledger.settle(key,e.cost)
        if (e.code === 'invalid_turn') return err(400,'turn')
        if (e.reason && !everyone(e.reason)) return err(422,'declined')
        if (e.reason) await voices.doubt()
        return err(503,'unavailable')
      }
    } finally { await store.remove(busy) }
  }

  // --- Routes ---------------------------------------------------------------
  async function handle(route,body,auth,{peer} = {}) {
    if (route === 'shop') {
      const [pay,ai,talking] = await Promise.all([checkout(),songs.state(),talkOpen().then(async open => open && !await voices.away())])
      return ok({network:'testnet',ready:pay.ok,ai:ai.ok,talk:talking,need:config.confirmations,editions,
        price:{serenade:coins(config.price.serenade),editions:coins(config.price.edition)},...(sample && {sample})})
    }
    if (route === 'health') return ok(await health())
    if (route === 'song') {
      const song = await readSong(body.id)
      return song ? ok({song}) : err(404,'no_song')
    }
    if (route === 'sketch') {
      const {request,error} = readRequest(body)
      return error ? err(422,error) : ok({made:'hand',song:sketchSong(request)})
    }
    if (!['order','orders','status','compose','withdraw','talk'].includes(route)) return err(404,'route')
    if (typeof auth !== 'string' || !/^Bearer [0-9a-f]{64}$/.test(auth)) return err(401,'credential')
    const owner = digest('owner',auth)
    await ledger.sweep()
    if (route === 'talk') return talk(owner,body,peer)
    if (route === 'order') return order(owner,auth,body,peer)
    if (route === 'orders') {
      // Looks at the chain too, so something paid for after the page was closed still arrives.
      const all = await Promise.all((await mine(owner)).map(refresh))
      return ok({orders:all.map(({order,live}) => view(order,live))})
    }
    // Someone else's order looks exactly like one that does not exist.
    const found = isUuid(body.order) && (await store.get(orderKey(body.order)))?.value
    if (!found || found.owner !== owner) return err(404,'no_order')
    if (route === 'status') return status(found,auth)
    if (found.kind !== 'serenade') return err(400,'order')
    if (route === 'compose') return compose(found,auth,body)
    const id = sealedLink(found,auth)
    if (id) await store.remove(songKey(id))
    return ok({withdrawn:!!id})
  }
  const tick = async () => { await songs.tick(); if (await voices.away()) await voices.state() }
  return {handle,tick,close:() => store.close()}
}
