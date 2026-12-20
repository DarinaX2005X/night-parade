// A small page for the input tests: events, pointers and a clock, no browser.
class Target {
  constructor() { this.heard = new Map() }
  addEventListener(n, f) { if (!this.heard.has(n)) this.heard.set(n, new Set()); this.heard.get(n).add(f) }
  removeEventListener(n, f) { this.heard.get(n)?.delete(f) }
  send(type, e = {}) {
    const event = {type, defaultPrevented: false, preventDefault() { this.defaultPrevented = true }, target: this, ...e}
    for (const f of [...this.heard.get(type) ?? []]) f(event)
    return event
  }
  get listeners() { let n = 0; for (const s of this.heard.values()) n += s.size; return n }
}
export function createPage({width = 1280, height = 800} = {}) {
  const win = new Target(), doc = new Target(), element = new Target()
  let time = 1000
  win.document = doc; win.performance = {now: () => time}; win.window = win
  doc.hidden = false; doc.body = {}; doc.activeElement = doc.body
  element.style = {touchAction: ''}
  element.closest = () => null
  element.matches = () => false
  element.getBoundingClientRect = () => ({left: 0, top: 0, right: width, bottom: height, width, height})
  element.setPointerCapture = element.releasePointerCapture = () => {}
  element.hasPointerCapture = () => true
  const key = type => (code, more) => win.send(type, {code, key: code.replace(/^Key/, '').toLowerCase(), target: element, timeStamp: time, repeat: false, shiftKey: false, ...more})
  const point = type => (x, y, more) => element.send(type, {pointerId: 1, pointerType: 'mouse', button: 0, clientX: x, clientY: y, timeStamp: time, ...more})
  return {win, doc, element, down: key('keydown'), up: key('keyup'), press: point('pointerdown'), move: point('pointermove'), lift: point('pointerup'), cancel: point('pointercancel'),
    get time() { return time }, pass(ms) { time += ms }}
}
export const memory = () => { const m = new Map(); return {getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v))} }
