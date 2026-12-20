// The operator's money, in microdollars. Every possible charge is held before it is risked,
// and a charge we cannot confirm stays held. There is one document, so the caps are exact.
const today = at => new Date(at).toISOString().slice(0,10)
const blank = () => ({pots:{},holds:{}})
const pot = (book,name,day) => {
  const p = book.pots[name] ??= {day,spentToday:0,spent:0}
  if (p.day !== day) Object.assign(p,{day,spentToday:0})
  return p
}

export function createLedger(store,caps,{now = Date.now, lookup = {}} = {}) {
  const key = 'ledger'
  const held = (book,name) => Object.values(book.holds).filter(h => h.pot === name).reduce((n,h) => n+h.amount,0)
  const fits = (book,name,amount) => {
    const p = pot(book,name,today(now())), waiting = held(book,name)
    return p.spentToday+waiting+amount <= caps[name].day && p.spent+waiting+amount <= caps[name].total
  }
  async function reserve(name,id,amount) {
    let took = false
    await store.update(key,book => {
      book ??= blank()
      took = fits(book,name,amount)
      if (!took) return
      book.holds[id] = {pot:name,amount,at:now()}
      return book
    })
    return took
  }
  const note = (id,remote) => store.update(key,book => {
    if (!book?.holds[id]) return
    book.holds[id].remote = remote
    return book
  })
  // Settling twice changes nothing: the hold is gone after the first time.
  async function settle(id,cost) {
    let done = false
    await store.update(key,book => {
      const hold = book?.holds[id]
      done = !!hold && Number.isSafeInteger(cost) && cost >= 0 && cost <= hold.amount
      if (!done) return
      const p = pot(book,hold.pot,today(now()))
      p.spent += cost; p.spentToday += cost
      delete book.holds[id]
      return book
    })
    return done
  }
  // Reads old unknown charges back from the provider. It can only ever release money, never spend it.
  async function sweep(limit = 2) {
    const book = (await store.get(key))?.value
    const old = Object.entries(book?.holds ?? {}).filter(([,h]) => now()-h.at > 60_000 && lookup[h.pot])
    for (const [id,h] of old.sort((a,b) => a[1].at-b[1].at).slice(0,limit)) {
      const found = await lookup[h.pot](h.remote ?? null,id,h.amount).catch(() => null)
      if (found) await settle(id,found.cost)
    }
  }
  const room = async (name,amount) => fits((await store.get(key))?.value ?? blank(),name,amount)
  return {reserve,note,settle,sweep,room,read:async () => (await store.get(key))?.value ?? blank()}
}
