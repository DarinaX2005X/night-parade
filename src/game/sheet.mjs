// Tonight's call sheet: three small jobs, the same for everyone on the same date.
import {districts} from '../districts.mjs'
import {hash, random} from './geo.mjs'

// `most` keeps the best single try. Everything else adds up.
const jobs = [
  {id: 'wake', metric: 'wake', goal: 30, text: w => 'Wake 30 homes in ' + w, where: true},
  {id: 'homes', metric: 'wake', goal: 60, text: () => 'Wake 60 homes anywhere'},
  {id: 'perfect', metric: 'perfect', goal: 60, text: () => 'Land 60 perfect hits'},
  {id: 'combo', metric: 'combo', goal: 24, most: true, text: () => 'Keep time for 24 hits in a row'},
  {id: 'crowd', metric: 'crowd', goal: 30, most: true, text: () => 'Lead 30 people at once'},
  {id: 'lamps', metric: 'lamp', goal: 25, text: () => 'Light 25 street lamps'},
  {id: 'roar', metric: 'roar', goal: 2, text: () => 'Reach Roar twice'},
  {id: 'scenes', metric: 'scene', goal: 2, text: () => 'See two street scenes through'},
  {id: 'sealed', metric: 'sealed', goal: 1, text: () => 'Play a set nobody can trace'},
  {id: 'chalk', metric: 'chalk', goal: 1, text: () => 'Play a set with your name on the board'},
  {id: 'house', metric: 'listeners', goal: 25, most: true, text: () => 'Play to 25 people'},
  {id: 'three', metric: 'three', goal: 1, text: () => 'Make them call you back for a bow'},
  {id: 'powers', metric: 'power', goal: 8, text: () => 'Let the band loose 8 times', band: true},
  {id: 'away', metric: 'set', goal: 1, text: w => 'Play a set in ' + w, where: true, band: true}
]
const byId = new Map(jobs.map(j => [j.id, j]))
export const dateOf = ms => {
  const d = new Date(ms)
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
}

export function createSheet(game, today) {
  const {p, profile, emit} = game
  let date = ''
  function fresh() {
    const now = today()
    date = dateOf(Number.isFinite(+now) ? +now : 0)
    if (p.sheet?.date === date && p.sheet.tasks.length === 3 && p.sheet.tasks.every(t => byId.has(t.id))) return
    // Days are never owed. A missed sheet is simply yesterday's paper.
    const rnd = random(hash('night parade ' + date))
    const pool = jobs.filter(j => !j.band || p.members.length)
    const tasks = []
    while (tasks.length < 3) {
      const job = pool.splice(rnd.int(pool.length), 1)[0]
      const reach = p.members.length ? districts : districts.slice(0, 1)
      tasks.push({id: job.id, have: 0, done: false, where: job.where ? reach[rnd.int(reach.length)].id : null})
    }
    p.sheet = {date, tasks}
    profile.touch()
  }
  function note(metric, n = 1, where = null) {
    if (!p.sheet) return
    for (const t of p.sheet.tasks) {
      const job = byId.get(t.id)
      if (!job || t.done || job.metric !== metric || t.where && t.where !== where) continue
      t.have = Math.min(job.goal, job.most ? Math.max(t.have, n) : t.have + n)
      if (t.have < job.goal) continue
      t.done = true
      profile.claim('sheet:' + p.sheet.date + ':' + t.id, {xp: 40, marks: 8}, 'Call sheet')
      emit('sheet', {id: t.id, text: text(t), all: p.sheet.tasks.every(x => x.done)})
      if (p.sheet.tasks.every(x => x.done)) profile.claim('sheet:' + p.sheet.date, {xp: 60, seal: 1}, 'Call sheet complete')
    }
  }
  const text = t => byId.get(t.id).text(districts.find(d => d.id === t.where)?.name)
  fresh()
  return {
    note, fresh,
    view: () => ({date: p.sheet.date, tasks: p.sheet.tasks.map(t => ({
      id: t.id, text: text(t), have: Math.floor(t.have), goal: byId.get(t.id).goal, done: t.done
    }))})
  }
}
