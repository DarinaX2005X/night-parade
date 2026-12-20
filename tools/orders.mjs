// Moves the shop's orders and songs to another machine without losing or exposing any.
//   node tools/orders.mjs copy <new file>    a complete copy, also while the shop is running
//   node tools/orders.mjs check <file>       what is in a copy, without order numbers or contents
// The copy holds locked songs, orders and the spending count, never the keys that open them.
import {existsSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {dataFile} from '../server/store.mjs'

const [what,file] = process.argv.slice(2)
function check(path) {
  const db = new DatabaseSync(path,{readOnly:true})
  const sound = db.prepare('PRAGMA integrity_check').get().integrity_check === 'ok'
  const docs = db.prepare('SELECT key,value FROM docs').all()
  db.close()
  const orders = docs.filter(d => d.key.startsWith('order:')).map(d => JSON.parse(d.value))
  const count = prefix => docs.filter(d => d.key.startsWith(prefix)).length
  const {pots = {}} = JSON.parse(docs.find(d => d.key === 'ledger')?.value ?? '{}')
  return {sound,orders:orders.length,paid:orders.filter(o => o.proof).length,songs:count('song:'),notes:count('note:'),
    spentUsd:Object.values(pots).reduce((n,p) => n+p.spent,0)/1e6}
}
if (what === 'check' && file) console.log(check(file))
else if (what === 'copy' && file && !existsSync(file)) {
  const db = new DatabaseSync(dataFile(),{readOnly:true})
  db.prepare('VACUUM INTO ?').run(file)
  db.close()
  // What only describes this moment on this machine stays behind.
  const copy = new DatabaseSync(file)
  copy.exec("DELETE FROM docs WHERE expires IS NOT NULL OR key LIKE 'service:%' OR key='health'")
  copy.exec('VACUUM; PRAGMA journal_mode=DELETE')
  copy.close()
  const before = check(dataFile()), after = check(file)
  console.log('here:',before); console.log('copy:',after)
  if (!after.sound || ['orders','paid','songs','notes','spentUsd'].some(k => before[k] !== after[k])) { console.error('The copy does not match. Do not use it.'); process.exit(1) }
} else { console.error('node tools/orders.mjs copy|check <file>   (copy never overwrites)'); process.exit(1) }
