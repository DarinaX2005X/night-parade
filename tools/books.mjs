// The operator's view: what was sold, what it cost and what is left of the spending caps.
// Reads the shop's own database. Prints no order number, address, message or song.
//   node tools/books.mjs          NP_ZEC_USD=<a ZEC price you looked up> adds a margin in dollars
import {coins,settings} from '../server/config.mjs'
import {openStore} from '../server/store.mjs'

const store = await openStore(), caps = settings().spend, rate = Number(process.env.NP_ZEC_USD)
const read = async key => (await store.get(key))?.value
const orders = (await Promise.all((await store.keys('order:')).map(read))).filter(Boolean)
const usd = micros => '$'+(micros/1e6).toFixed(6)
const total = (list,field) => list.reduce((sum,o) => sum+o[field],0)

for (const kind of ['serenade','edition']) {
  const mine = orders.filter(o => o.kind === kind), paid = mine.filter(o => o.proof)
  const income = total(paid,'price'), cost = total(paid,'spent')
  const each = paid.length && kind === 'serenade' ? `, ${usd(cost/paid.length)} per song` : ''
  console.log(`${kind}: ${mine.length} invoices, ${paid.length} paid, ${coins(income)} TAZ in, ${usd(cost)} of inference${each}`)
  if (rate > 0 && paid.length) {
    const dollars = income/1e8*rate
    console.log(`  At $${rate} per ZEC the same sales would bring $${dollars.toFixed(2)} and leave $${(dollars-cost/1e6).toFixed(2)}. TAZ itself has no value.`)
  }
}
const review = orders.filter(o => o.state === 'review').length, extra = orders.filter(o => o.extra).length
if (review || extra) console.log(`Needs a person: ${review} in review, ${extra} paid more than once`)

const book = await read('ledger') ?? {pots:{},holds:{}}
for (const name of ['song','talk']) {
  const {spent} = book.pots[name] ?? {spent:0}
  const held = total(Object.values(book.holds).filter(h => h.pot === name),'amount')
  console.log(`${name}: spent ${usd(spent)} of ${usd(caps[name].total)}, at most ${usd(caps[name].day)} a day, ${usd(held)} held for charges not confirmed yet`)
}
store.close()
