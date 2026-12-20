// Every price, depth and limit in one place. Amounts are zatoshis or microdollars.
import {items} from '../src/game/catalog.mjs'

const usd = dollars => Math.round(dollars * 1e6)
const setting = (value,fallback) => {
  const n = Number(value)
  return value !== undefined && value !== '' && Number.isFinite(n) && n >= 0 ? n : fallback
}

// The catalogue says which outfits are sealed, and the cast says which ones it can draw.
// An outfit the buyer would not see is not for sale, and neither is anything when the cast
// cannot be read.
export async function editionsForSale(load = () => import('../src/cast/mara.mjs')) {
  const {looks} = await load().catch(() => ({looks:{}}))
  return items.filter(item => item.how === 'sealed' && Object.hasOwn(looks ?? {},item.id)).map(item => item.id)
}

export function settings(env = process.env) {
  return {
    price:{serenade:1_000_000, edition:1_000_000},
    // Three blocks before we spend or hand over anything. Ten before we stop looking back.
    // docs/PAYMENT.md has the measurements behind both numbers.
    confirmations:3, final:10,
    takes:3,        // versions of one paid song the sender may ask for
    attempts:8,     // composing orders one payment can ever cause, failures included
    triesPerOrder:40, // a day, counting lines the provider would not take
    openOrders:12,  // unpaid invoices one player key can hold
    ordersPerConnection:60,
    spend:{
      song:{day:usd(setting(env.NP_SONG_USD_DAY,2)), total:usd(setting(env.NP_SONG_USD_TOTAL,10))},
      talk:{day:usd(setting(env.NP_TALK_USD_DAY,0.5)), total:usd(setting(env.NP_TALK_USD_TOTAL,5))}
    },
    talkPerPlayer:setting(env.NP_TALK_PER_PLAYER,40),
    talkPerConnection:setting(env.NP_TALK_PER_CONNECTION,120)
  }
}

export const coins = zatoshis => (zatoshis / 1e8).toFixed(8)
