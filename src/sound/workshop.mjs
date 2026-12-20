// Worker: build what is asked for and hand the memory over.
import {catalogue, build} from './bank.mjs'
const byId = new Map(catalogue.map(item => [item.id, item]))
onmessage = ({data}) => {
  for (const id of data) {
    const item = byId.get(id)
    const channels = build(item)
    postMessage({id, rate: item.rate, channels}, channels.map(c => c.buffer))
  }
  postMessage({done: true})
}
