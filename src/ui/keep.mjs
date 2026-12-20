// What this browser remembers about the interface, and the private key that
// proves an order is yours. The key is made here and only ever sent to our own
// server in a header.
const PREFS='parade.ui.v1', KEY='parade.orders.v1'
const read=(k,fallback)=>{ try { return JSON.parse(localStorage.getItem(k))??fallback } catch { return fallback } }
const write=(k,v)=>{ try { localStorage.setItem(k,JSON.stringify(v)); return true } catch { return false } }
const limit=(v,a,b,d)=>Number.isFinite(v)?Math.min(b,Math.max(a,Math.round(v))):d

export function createSettings() {
  const raw=read(PREFS,{}), calm=matchMedia('(prefers-reduced-motion:reduce)')
  const v={
    music:limit(raw.music,0,100,85), street:limit(raw.street,0,100,80), nudge:limit(raw.nudge,-200,200,0),
    still:typeof raw.still==='boolean'?raw.still:null, buzz:raw.buzz!==false, large:raw.large===true,
    taught:{walk:raw.taught?.walk===true,drum:raw.taught?.drum===true,look:raw.taught?.look===true}, read:Array.isArray(raw.read)?raw.read.slice(0,400):[]
  }
  const watchers=new Set()
  const changed=()=>{ write(PREFS,v); for(const f of watchers) f(self) }
  calm.addEventListener('change',()=>{ for(const f of watchers) f(self) })
  const self={
    get still() { return v.still??calm.matches }, get taught() { return v.taught },
    set(name,value) { v[name]=value; changed() },
    learn(name) { v.taught[name]=true; changed() },
    again() { v.taught={walk:false,drum:false,look:false}; changed() },
    // Things the player has already looked at in the wardrobe and journal.
    seen:id=>v.read.includes(id), see(id) { if(!v.read.includes(id)) { v.read.push(id); write(PREFS,v) } },
    watch(f) { watchers.add(f); f(self); return ()=>watchers.delete(f) }
  }
  for(const name of ['music','street','nudge','buzz','large']) Object.defineProperty(self,name,{get:()=>v[name]})
  return self
}

const good=k=>typeof k==='string'&&/^[0-9a-f]{64}$/.test(k)
export const orderKey={
  get() {
    let k=read(KEY,null)
    if(!good(k)) { k=[...crypto.getRandomValues(new Uint8Array(32))].map(b=>b.toString(16).padStart(2,'0')).join(''); write(KEY,k) }
    return k
  },
  // Brings an order over from another device.
  use(text) { const k=String(text).trim().toLowerCase(); return good(k)&&write(KEY,k) },
  get kept() { return good(read(KEY,null)) }
}
