// What a player keeps. Every reward passes through `claim`, so nothing can be
// handed over twice, and every loaded save is rebuilt field by field.
import {districts} from '../districts.mjs'
import {
  achievements, bondLevels, defaults, itemById, items, placeOf, ranks, starsAt
} from './catalog.mjs'

export const KEY = 'parade.game.v2'
export const kinds = ['bass', 'brass', 'keys']
const districtIds = districts.map(d => d.id)
const counters = [
  'woken', 'lamps', 'hits', 'perfect', 'good', 'bestCombo', 'roars', 'roarBars', 'sets', 'chalkSets',
  'sealedSets', 'slipped', 'clerkWaltz', 'caught', 'copperCrowd', 'bridgeFalls', 'bestCrowd', 'nights',
  'powers', 'trams', 'gifts', 'joined', 'walked', 'bestGrade', 'grooveTop', 'favours'
]
const count = (v, max = 1e7) => Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0
const record = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const strings = (v, max = 400) => Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && x.length < 60))].slice(0, max) : []
const word = (v, fallback = null) => typeof v === 'string' && v.length < 60 ? v : fallback

function blank() {
  return {
    xp: 0, marks: 0, seals: 0, night: 1, setsTonight: 0, intro: true,
    members: [], bonds: {bass: 0, brass: 0, keys: 0}, stories: [], promise: false, trust: {brass: 0},
    achievements: [], items: items.filter(i => i.how === 'free').map(i => i.id), equipped: {...defaults},
    claimed: [], counts: Object.fromEntries(counters.map(k => [k, 0])),
    stars: Object.fromEntries(districtIds.map(k => [k, 0])),
    played: Object.fromEntries(districtIds.map(k => [k, 0])),
    scenes: {}, flags: {}, chains: {}, seen: [], sheet: null, known: '', track: null, amnesty: 0, patrons: []
  }
}

function unpack(text, n) {
  const bits = new Uint8Array(n)
  if (typeof text !== 'string') return bits
  const [size, body] = text.split(':')
  if (+size !== n || !/^[0-9a-f]*$/.test(body ?? '')) return bits
  for (let i = 0; i < n; i++) {
    const nibble = parseInt(body[i >> 2] ?? '0', 16)
    bits[i] = nibble >> (i & 3) & 1
  }
  return bits
}
function pack(bits) {
  let body = ''
  for (let i = 0; i < bits.length; i += 4)
    body += (bits[i] | (bits[i + 1] ?? 0) << 1 | (bits[i + 2] ?? 0) << 2 | (bits[i + 3] ?? 0) << 3).toString(16)
  return bits.length + ':' + body
}

// Accepts anything and returns a playable profile. A damaged field falls back
// alone, so one bad number never costs a player the rest of their city.
export function restore(raw) {
  const p = blank()
  if (!record(raw)) return p
  p.xp = count(raw.xp, 1e6)
  p.marks = count(raw.marks, 1e5)
  p.seals = count(raw.seals, 1e4)
  p.night = Math.max(1, count(raw.night, 1e5))
  p.setsTonight = count(raw.setsTonight, 2)
  p.amnesty = count(raw.amnesty, 9)
  p.intro = raw.intro !== false
  p.promise = raw.promise === true
  p.members = kinds.filter(k => Array.isArray(raw.members) && raw.members.includes(k))
  for (const k of kinds) p.bonds[k] = count(raw.bonds?.[k], 1e4)
  p.trust.brass = Math.max(-1, Math.min(1, Math.trunc(Number(raw.trust?.brass)) || 0))
  p.stories = strings(raw.stories)
  p.claimed = strings(raw.claimed, 4000)
  p.seen = strings(raw.seen)
  for (const k of counters) p.counts[k] = count(raw.counts?.[k])
  for (const k of districtIds) {
    p.stars[k] = count(raw.stars?.[k], starsAt.length)
    p.played[k] = count(raw.played?.[k], 1e5)
  }
  if (record(raw.scenes)) for (const [id, r] of Object.entries(raw.scenes).slice(0, 80)) {
    if (!/^[a-z]{2,20}$/.test(id) || !record(r)) continue
    p.scenes[id] = {outcomes: strings(r.outcomes, 8), last: word(r.last), night: count(r.night, 1e5), visits: count(r.visits, 1e5)}
  }
  if (record(raw.flags)) for (const [k, v] of Object.entries(raw.flags).slice(0, 80))
    if (/^[a-z-]{2,24}$/.test(k) && (v === true || typeof v === 'number' && Number.isFinite(v) || word(v))) p.flags[k] = v
  if (record(raw.chains)) for (const [k, v] of Object.entries(raw.chains).slice(0, 40))
    if (/^[a-z]{2,20}$/.test(k)) p.chains[k] = count(v, 20)
  if (record(raw.sheet) && word(raw.sheet.date) && Array.isArray(raw.sheet.tasks)) p.sheet = {
    date: raw.sheet.date,
    tasks: raw.sheet.tasks.filter(record).slice(0, 3).map(t => ({
      id: word(t.id, ''), have: count(t.have), done: t.done === true, where: word(t.where)
    }))
  }
  p.known = word(raw.known) ?? (typeof raw.known === 'string' ? raw.known.slice(0, 4000) : '')
  p.track = word(raw.track)
  p.patrons = strings(raw.patrons).filter(id => districtIds.includes(id) && p.stars[id] > 0)
  // Owned things are derived where they can be, and trusted only when the id is real.
  const rank = rankAt(p.xp)
  p.achievements = strings(raw.achievements).filter(id => achievements.some(a => a.id === id))
  const owned = new Set(p.items)
  for (const id of strings(raw.items)) {
    const item = itemById.get(id)
    if (!item) continue
    if (item.how === 'rank' && item.need > rank) continue
    if (item.how === 'achievement' && !p.achievements.includes(item.need)) continue
    if (item.how === 'bond' && !bondEarned(p, item.need)) continue
    owned.add(id)
  }
  for (const item of items) {
    if (item.how === 'rank' && item.need <= rank) owned.add(item.id)
    if (item.how === 'achievement' && p.achievements.includes(item.need)) owned.add(item.id)
    if (item.how === 'bond' && bondEarned(p, item.need)) owned.add(item.id)
  }
  p.items = [...owned]
  for (const place of Object.keys(defaults)) {
    const item = itemById.get(raw.equipped?.[place])
    if (item && owned.has(item.id) && placeOf(item) === place) p.equipped[place] = item.id
  }
  return p
}

const bondEarned = (p, need) => {
  const [kind, level] = need.split(':')
  return p.members.includes(kind) && bondAt(p.bonds[kind]) >= +level
}
export const rankAt = xp => ranks.findLast(r => xp >= r.xp).rank
export const bondAt = xp => bondLevels.filter(n => xp >= n).length

// The first game kept a small purse, stamps from its tour, and the band's trust.
export function migrate(storage) {
  const read = key => { try { return JSON.parse(storage?.getItem(key)) } catch { return null } }
  const tour = read('parade.v1.tour.1'), company = read('parade.company.v1.tour')
  if (!record(tour) && !record(company)) return null
  const p = blank()
  const stamps = Array.isArray(tour?.stamps) ? districtIds.filter(id => tour.stamps.includes(id)) : []
  p.marks = Math.min(60, count(tour?.marks))
  for (const id of stamps) p.played[id] = 1
  p.counts.sets = stamps.length
  if (tour?.skin === 'stage') p.seals = 1
  for (const k of kinds) {
    const trust = Math.trunc(Number(company?.trust?.[k])) || 0
    if (trust > 0) p.bonds[k] = Math.min(40, trust * 12)
  }
  p.flags.veteran = true
  return p
}

export function createProfile({save, storage, total, emit}) {
  let p
  if (save !== undefined && save !== null) p = restore(save)
  else {
    let raw = null
    try { raw = JSON.parse(storage?.getItem(KEY)) } catch {}
    p = record(raw) ? restore(raw) : restore(migrate(storage))
  }
  const known = unpack(p.known, total)
  const claimed = new Set(p.claimed)
  let dirty = false

  function snapshot() {
    return structuredClone({v: 2, ...p, claimed: [...claimed], known: pack(known)})
  }
  function persist() {
    if (!dirty || !storage) { dirty = false; return true }
    dirty = false
    try { storage.setItem(KEY, JSON.stringify(snapshot())); return true } catch { return false }
  }
  const touch = () => { dirty = true }

  function own(id) {
    if (!itemById.has(id) || p.items.includes(id)) return false
    p.items.push(id)
    return true
  }
  function reward({xp = 0, marks = 0, seal = 0, item = null} = {}, why = '') {
    const fresh = item && own(item) ? item : null
    if (!xp && !marks && !seal && !fresh) return
    p.marks += marks
    p.seals += seal
    touch()
    emit('reward', {xp, marks, seal, item: fresh, why})
    if (xp) gain(xp)
  }
  function gain(xp) {
    const before = rankAt(p.xp)
    p.xp += xp
    const after = rankAt(p.xp)
    for (let r = before + 1; r <= after; r++) {
      const {reward: gift, name, gives} = ranks[r - 1]
      if (!once('rank:' + r)) continue
      if (gift.item) own(gift.item)
      p.marks += gift.marks ?? 0
      p.seals += gift.seal ?? 0
      emit('rank', {rank: r, name, gives, item: gift.item ?? null})
    }
  }
  // True exactly once for a given id, across saves.
  function once(id) {
    if (claimed.has(id)) return false
    claimed.add(id)
    touch()
    return true
  }
  function claim(id, gift, why) {
    if (!once(id)) return false
    reward(gift, why)
    return true
  }

  const metric = name => {
    if (name === 'members') return p.members.length
    if (name === 'venues') return districtIds.filter(id => p.played[id]).length
    if (name === 'starred') return districtIds.filter(id => p.stars[id]).length
    if (name === 'scenes') return Object.values(p.scenes).filter(s => s.outcomes.length).length
    if (name === 'secondEndings') return Object.values(p.scenes).filter(s => s.outcomes.length > 1).length
    if (name === 'topBond') return Math.max(...kinds.map(k => p.members.includes(k) ? bondAt(p.bonds[k]) : 0))
    const [group, id] = name.split(':')
    if (group === 'chain') return claimed.has('chain:' + id) ? 1 : 0
    if (group === 'scene') return p.scenes[id]?.outcomes.length ? 1 : 0
    if (group === 'star') return p.stars[id] ?? 0
    return p.counts[name] ?? 0
  }
  function review() {
    for (const a of achievements) {
      if (p.achievements.includes(a.id) || metric(a.metric) < a.goal) continue
      p.achievements.push(a.id)
      touch()
      emit('achievement', {id: a.id, name: a.name, blurb: a.blurb, item: a.item ?? null})
      claim('ach:' + a.id, {xp: 25, marks: a.marks ?? 0, seal: a.seal ?? 0, item: a.item ?? null}, a.name)
    }
  }
  function bump(name, n = 1) { p.counts[name] += n; touch() }
  function best(name, v) { if (v > p.counts[name]) { p.counts[name] = v; touch() } }

  function befriend(kind, n) {
    if (!p.members.includes(kind)) return
    const before = bondAt(p.bonds[kind])
    p.bonds[kind] = Math.min(1e4, p.bonds[kind] + n)
    touch()
    const level = bondAt(p.bonds[kind])
    if (level <= before) return
    emit('bond', {kind, level})
    for (const i of items) if (i.how === 'bond' && bondEarned(p, i.need)) claim('item:' + i.id, {item: i.id}, 'bond')
  }

  return {
    data: p, known, snapshot, persist, touch, reward, claim, once, own, metric, review, bump, best, befriend,
    has: id => claimed.has(id),
    bond: kind => p.members.includes(kind) ? bondAt(p.bonds[kind]) : 0,
    get rank() { return rankAt(p.xp) },
    get limit() {
      const r = rankAt(p.xp)
      return Math.min(90, 42 + ranks.reduce((n, x) => n + (x.rank <= r ? x.reward.crowd ?? 0 : 0), 0))
    }
  }
}
