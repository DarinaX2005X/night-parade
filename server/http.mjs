// One request guard for both hosts, the local server and the serverless function.
const LIMIT = 8192
const refuse = (status,error) => ({status,data:{error}})

// chunks is any async iterable of bytes. origin is the only site allowed to call.
export async function answer(open,{method,headers,origin,route,chunks,peer}) {
  if (method !== 'POST' || headers.get('origin') !== origin ||
      headers.get('content-type') !== 'application/json') return refuse(403,'origin')
  const parts = []
  let size = 0
  for await (const chunk of chunks ?? []) {
    size += chunk.length
    if (size > LIMIT) return refuse(413,'size')
    parts.push(chunk)
  }
  let body
  try { body = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(parts))) } catch { return refuse(400,'json') }
  if (!body || Array.isArray(body) || typeof body !== 'object') return refuse(400,'object')
  const result = await (await open()).handle(route,body,headers.get('authorization') ?? undefined,{peer})
  return {status:result.status ?? 200,data:result.data}
}

// Opens the shop once. A failed start is tried again on the next request.
export function once(start) {
  let running
  return () => running ??= start().catch(e => { running = undefined; throw e })
}
