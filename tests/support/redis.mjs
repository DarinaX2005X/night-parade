// The four Redis commands the store sends, in memory, over the same REST envelope.
export function fakeRedis() {
  const docs = new Map()
  const run = ([name,...args]) => {
    if (name === 'HMGET') { const d = docs.get(args[0]); return d ? [String(d.v),d.d] : [null,null] }
    if (name === 'DEL') return docs.delete(args[0]) ? 1 : 0
    if (name === 'SCAN') return ['0',[...docs.keys()].filter(k => k.startsWith(args[2].slice(0,-1)))]
    if (name === 'EVAL') {
      const [,,key,version,value] = args
      if (String(docs.get(key)?.v ?? 0) !== version) return 0
      docs.set(key,{v:Number(version)+1,d:value})
      return 1
    }
    throw new Error('Unexpected command '+name)
  }
  const request = async (url,options) => Response.json({result:run(JSON.parse(options.body))})
  return {docs,settings:{url:'https://store.test',token:'fixture',request}}
}
