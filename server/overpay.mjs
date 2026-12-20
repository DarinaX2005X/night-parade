// Server only. Places one metered order with Overpay, waits for it and reads the exact charge.
// It knows nothing about characters, songs or players.
import {randomUUID} from 'node:crypto'
import {setTimeout as sleep} from 'node:timers/promises'

const orders = 'https://overpay.com/api/v1/orders'
const listing = '7d695e95-6c9c-5a26-a685-57fec7f8bfad'
const terminal = ['delivered','failed','cancelled','rejected']
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x)
export const isId = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(id)

// Model and authorization travel together. Neither ever comes from a player.
// authorization is the most one order may cost, in cents. One cent is 10,000 microdollars.
export const tiers = Object.freeze({
  luna:{model:'~openai/gpt-luna-latest',authorization:2},
  terra:{model:'~openai/gpt-terra-latest',authorization:9},
  sonnet:{model:'~anthropic/claude-sonnet-latest',authorization:9}
})
export const ceiling = tier => tier.authorization * 10_000

export class InferenceError extends Error {
  // cost null means the charge is unknown. The caller must keep its reservation.
  // reason is the service's own code, or ours when no answer came. service.mjs decides which of
  // them concern everyone. A player can influence this value, so it proves nothing by itself.
  constructor(code, cost = null, orderId = null, reason) {
    super(code)
    Object.assign(this, {code,cost,orderId,reason})
  }
}
const plain = code => typeof code === 'string' && /^[a-z0-9_]{1,48}$/.test(code) ? code : null

function micros(cents,authorization) {
  // Overpay's monetary fields have at most four decimal places in cents.
  if (typeof cents !== 'number' || cents < 0 || cents > authorization) return null
  const scaled = Math.round(cents * 10_000)
  return scaled / 10_000 === cents ? scaled : null
}

// The model's text, or null. Never fetch a delivery URL, run a tool or forward raw output.
function delivered(content) {
  try {
    const delivery = JSON.parse(content)
    if (!record(delivery) || delivery.error || delivery.reason_code === 'authorization_too_low' ||
        delivery.tool_calls?.length || typeof delivery.description !== 'string') return null
    return delivery.description
  } catch { return null }
}

// Why an order was not delivered, in the service's own code. Without one it is simply declined.
function refusal(order) {
  let code = order.rejection?.reason_code
  try { code ??= JSON.parse(order.delivered_content)?.reason_code } catch {}
  return plain(code) ?? 'declined'
}

function settlement(order, id, key, {model,authorization}) {
  if (order?.id !== id || (key && order.client_session_id !== key) ||
      (order.listing && order.listing.id !== listing) ||
      (order.variant_key && order.variant_key !== model)) throw new InferenceError('order_mismatch')
  const status = order.fulfillment_status
  if (['expired','cancelled'].includes(order.payment_status) && order.settled_amount_cents === 0)
    return {orderId:id,cost:0,status:order.payment_status}
  if (order.payment_status !== 'paid' || !terminal.includes(status)) return null
  if (order.authorized_cents !== authorization) throw new InferenceError('authorization_mismatch')
  const cost = micros(order.captured_cents,authorization)
  if (cost === null) {
    if (order.captured_cents == null && order.refund_status === 'refunded' &&
        order.settled_amount_cents === 0) return {orderId:id,cost:0,status}
    return null
  }
  if (micros(order.settled_amount_cents,authorization) !== cost) throw new InferenceError('settlement_mismatch')
  return {orderId:id,cost,status}
}

async function readJson(response) {
  const chunks = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.length
    if (size > 128 * 1024) throw new InferenceError('response_limit')
    chunks.push(chunk)
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

export function createOverpay({env=process.env, fetchImpl=globalThis.fetch, wait=sleep}={}) {
  const token = env.OVERPAY_TOKEN
  const ready = env.OVERPAY_ENABLED === '1' && typeof token === 'string' && /^[\x21-\x7e]+$/.test(token)

  async function request(path,signal,body,key) {
    try {
      const headers = {Authorization:'Bearer '+token,Accept:'application/json'}
      if (body) Object.assign(headers,{'Idempotency-Key':key,'Content-Type':'application/json'})
      const res = await fetchImpl(orders+path, {
        method:body ? 'POST' : 'GET', redirect:'error', headers, signal, body
      })
      const payload = await readJson(res)
      if (!res.ok) {
        // Only explicit rejection of this POST can clear a hold before an order exists.
        const refused = body && ([401,402,404].includes(res.status) ||
          (res.status === 422 && ['authorization_out_of_bounds','unknown_variant','invalid_authorization',
            'validation_failed','authorization_not_supported','invalid_client_session_id'].includes(payload?.code)))
        throw new InferenceError('order_refused',refused ? 0 : null,null,
          [401,403].includes(res.status) ? 'key_refused' : plain(payload?.code) ?? (res.status >= 500 ? 'server_error' : 'declined'))
      }
      return payload
    } catch (error) {
      if (error instanceof InferenceError) throw error
      throw signal.aborted ? new InferenceError('order_timeout',null,null,'timeout') :
        new InferenceError('order_unavailable',null,null,'unreachable')
    }
  }

  // note is the serialized {model,messages,max_tokens}. onOrder stores the provider's order
  // number before anything else happens, so a crash can never lead to a second purchase.
  async function buy({tier,note,key=randomUUID(),onOrder,deadline=18_000,polls=20}) {
    if (!ready) throw new InferenceError('inference_disabled',0,null,'no_key')
    if (!isId(key) || typeof onOrder !== 'function') throw new InferenceError('invalid_turn',0)
    const body = JSON.stringify({
      listing_id:listing, buyer_note:note, authorization_cents:tier.authorization,
      pay:'merchant_credits', client_session_id:key
    })
    const signal = AbortSignal.timeout(deadline)
    const created = await request('',signal,body,key)
    const id = created?.data?.id
    if (!isId(id)) throw new InferenceError('order_unknown')
    try { await onOrder(id) } catch { throw new InferenceError('order_storage',null,id) }
    try {
      for (let attempt=0; attempt<polls; attempt++) {
        if (attempt) await wait(Math.min(attempt*250,1000),undefined,{signal})
        const order = (await request('/'+id,signal))?.data
        const settled = settlement(order,id,key,tier)
        if (!settled) continue
        const text = settled.status === 'delivered' ? delivered(order.delivered_content) : null
        return {...settled,text,reason:text === null ? refusal(order) : null}
      }
      throw new InferenceError('order_pending',null,id,'timeout')
    } catch (error) {
      if (error instanceof InferenceError) throw new InferenceError(error.code,error.cost,id,error.reason)
      throw new InferenceError('order_timeout',null,id,'timeout')
    }
  }

  // Does the model answer at all? Always the same words, so nothing a player writes can change it.
  async function check(tier,onOrder,key) {
    const note = JSON.stringify({model:tier.model,max_tokens:16,messages:[{role:'user',content:'Reply with the word ready.'}]})
    try {
      const {text,reason,cost} = await buy({tier,note,key,onOrder,deadline:6000})
      return {ok:text !== null,reason,cost}
    } catch (e) { return {ok:false,reason:e.reason ?? e.code,cost:e.cost} }
  }

  // Read-only recovery. held is the original reservation, so an order is always checked
  // against the model and limit it was placed with. Returns null while the charge is unknown.
  async function lookup(orderId,key,held,model) {
    if (!ready) throw new InferenceError('inference_disabled')
    const original = Object.values(tiers).filter(t => ceiling(t) === held && (!model || t.model === model))
    if (!original.length) throw new InferenceError('authorization_mismatch')
    if ((orderId != null && !isId(orderId)) || (key != null && !isId(key)) ||
        (!orderId && !key)) throw new InferenceError('invalid_reference')
    const signal = AbortSignal.timeout(6000)
    if (!orderId) {
      const page = await request('?client_session_id='+key,signal)
      if (!Array.isArray(page?.data) || page.next_cursor || page.data.length !== 1) return null
      orderId = page.data[0]?.id
      if (!isId(orderId)) return null
    }
    const order = (await request('/'+orderId,signal))?.data
    const tier = original.find(t => t.model === order?.variant_key) || original[0]
    const settled = settlement(order,orderId,key,tier)
    return settled && {...settled,text:settled.status === 'delivered' ? delivered(order.delivered_content) : null}
  }
  return {ready,buy,check,lookup}
}
