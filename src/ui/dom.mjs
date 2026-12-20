// Small helpers for building the interface without a framework.

const SVG='http://www.w3.org/2000/svg'

// h('button.ticket',{onclick,'aria-label':'x'},'text',child)
export function h(tag,props,...children) {
  if(props==null || props instanceof Node || typeof props!=='object' || Array.isArray(props)) {
    children.unshift(props)
    props={}
  }
  const [name,...classes]=tag.split('.')
  const el=document.createElement(name||'div')
  if(classes.length) el.className=classes.join(' ')
  if(name==='button' && !props.type) el.type='button'
  for(const [key,value] of Object.entries(props)) {
    if(value==null || value===false) continue
    if(key==='style') for(const [k,v] of Object.entries(value)) el.style.setProperty(k,v)
    else if(key==='data') Object.assign(el.dataset,value)
    else if(key.startsWith('on')) el.addEventListener(key.slice(2),value)
    else if(key in el && typeof value!=='string') el[key]=value
    else el.setAttribute(key,value===true?'':value)
  }
  add(el,children)
  return el
}
function add(el,children) {
  for(const child of children) {
    if(child==null || child===false) continue
    if(Array.isArray(child)) add(el,child)
    else el.append(child)
  }
}
export function fill(el,...children) {
  el.replaceChildren()
  add(el,children)
  return el
}
// Trusted, constant SVG markup only. Nothing a person typed goes through here.
export function svg(markup,box='0 0 48 48',cls='') {
  const el=document.createElementNS(SVG,'svg')
  el.setAttribute('viewBox',box)
  el.setAttribute('aria-hidden','true')
  el.setAttribute('focusable','false')
  if(cls) el.setAttribute('class',cls)
  el.innerHTML=markup
  return el
}
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v
export const mix=(a,b,t)=>a+(b-a)*t
export function hash(text) {
  let n=2166136261
  for(const c of String(text)) n=Math.imul(n^c.codePointAt(0),16777619)
  return n>>>0
}
export function random(seed) {
  let n=seed>>>0||1
  return ()=>{ n=n+0x6D2B79F5|0; let t=Math.imul(n^n>>>15,1|n); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296 }
}
// Write to the page only when the value has changed. The HUD runs every frame.
const seen=new WeakMap()
export function put(el,key,value) {
  let last=seen.get(el)
  if(!last) seen.set(el,last={})
  if(last[key]===value) return false
  last[key]=value
  if(key==='text') el.textContent=value
  else if(key==='hidden') el.hidden=value
  else if(key.startsWith('--')) el.style.setProperty(key,value)
  else if(key==='transform') el.style.transform=value
  else if(key.startsWith('.')) el.classList.toggle(key.slice(1),value)
  else if(value==null||value===false) el.removeAttribute(key)
  else el.setAttribute(key,value)
  return true
}
export const number=n=>Math.round(n).toLocaleString('en')

// A torn edge, as a clip path that keeps its tooth size at any width.
export function torn({top=false,bottom=false,left=false,right=false,seed=1,step=18,depth=6}={}) {
  const r=random(seed), pts=[]
  const n=Math.round(1200/step)
  const bite=on=>on?(r()*depth).toFixed(1)+'px':'0px'
  const far=on=>on?`calc(100% - ${(r()*depth).toFixed(1)}px)`:'100%'
  const walk=(on,f)=>{ const k=on?n:1; for(let i=0;i<k;i++) pts.push(f(((i+(on&&i?r()*.6-.3:0))/k*100).toFixed(2)+'%')) }
  walk(top,p=>`${p} ${bite(top)}`)
  walk(right,p=>`${far(right)} ${p}`)
  walk(bottom,p=>`${(100-parseFloat(p)).toFixed(2)}% ${far(bottom)}`)
  walk(left,p=>`${bite(left)} ${(100-parseFloat(p)).toFixed(2)}%`)
  return `polygon(${pts.join(',')})`
}
