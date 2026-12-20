// Asks Overpay through the same code the shop uses, with your own developer key.
//   OVERPAY_TOKEN=<key> node tools/check.mjs          one word, a tiny fraction of a cent
//   OVERPAY_TOKEN=<key> node tools/check.mjs --song   one whole serenade for an invented person, 9 cents at most
// In PowerShell:  $env:OVERPAY_TOKEN='<key>'; node tools/check.mjs
// The key is read from the environment, sent to overpay.com only and never written anywhere.
import {randomUUID} from 'node:crypto'
import {createComposer} from '../server/compose.mjs'
import {cause} from '../server/service.mjs'
import {readRequest} from '../server/song.mjs'

const composer = createComposer({env:{...process.env,OVERPAY_ENABLED:'1'}})
if (!composer.ready) { console.error('Set OVERPAY_TOKEN to an Overpay developer key first.'); process.exit(1) }
const usd = cost => Number.isSafeInteger(cost) ? '$'+(cost/1e6).toFixed(6) : 'not known yet, check your Overpay account'
const who = {ours:'the key, its limits or its balance',unclear:'no answer arrived, which could be either side',service:'a code Overpay returned'}

const started = Date.now()
const answer = await composer.check(() => {},randomUUID())
console.log(answer.ok ? `Overpay answered in ${Date.now()-started} ms.` : `Not available: ${answer.reason} (${who[cause(answer.reason)]}).`)
console.log('Charged: '+usd(answer.cost))
if (!answer.ok) process.exit(2)

if (process.argv.includes('--song')) {
  const {request} = readRequest({for:'Dana',line:'You left your umbrella at mine and I hope it rains all week',mood:'tender',lead:'keys'})
  const result = await composer.compose(request,() => {},randomUUID()).catch(e => ({why:e.reason ?? e.code,cost:e.cost}))
  console.log(result.song ? JSON.stringify(result.song,null,2) : 'No song: '+(result.why ?? result.refused))
  console.log('Charged: '+usd(result.cost))
}
