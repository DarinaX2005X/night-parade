import { zoneAt, members } from './map.mjs'
import { createCrowd } from './crowd.mjs'

export const gigs = {
  full:{ title:'Full House', required:12, limit:28 },
  brass:{ title:'Brass at Midnight', required:3, brass:true, limit:26 },
  knocks:{title:'Two Knocks',letter:'brass',required:0,limit:32},
  tide:{title:'Home Tide',letter:'keys',required:0,limit:32},
  roam:{ title:'Free walk', required:0, limit:Infinity }
}
export const beatLength = 60/112
export const grace = 8*beatLength
export const instruments = {drum:'Drum',bass:'Bass',brass:'Trumpet',keys:'Accordion'}
export const names = {drum:'Mara',...Object.fromEntries(members.map(p=>[p.kind,p.name]))}

export function booking(mode) {
 const gig = gigs[mode], roam = mode==='roam'
 const sim = createCrowd({roam})
 const {lead,actors} = sim
 const followers = actors.filter(a=>a.kind==='fan')
 const players = actors.filter(a=>a.kind!=='fan')
 const game = {mode,gig,lead,actors,followers,players,t:0,phase:'play',remaining:gig.limit,
               zone:'lane',route:'',arrived:0,count:0,queued:0,events:[],clock:false}
 const emit = (kind,data) => game.events.push({kind,data,time:game.t})
 const joined = new Set()
 const guest=players.find(a=>a.kind===gig.letter)
 game.hold=0
 game.answered=false
 let shut = gig.limit
 game.advance = (ix,iy) => {
  if (game.phase==='finale') return
  if (ix || iy) game.clock=true
  if (!game.clock) return
  const dt=1/60
  game.t += dt
  sim.step(dt,ix,iy)
  for (const p of players) if (p.joined && !joined.has(p.kind)) {
    joined.add(p.kind)
    emit('join',p.kind)
  }
  if(guest && !game.answered && !lead.arrived){
    const nearby=guest.joined && Math.hypot(guest.x-lead.x,guest.y-lead.y)<165
    game.hold=nearby && lead.speed<6?game.hold+dt:0
    if(game.hold>=2*beatLength){
      game.answered=true
      emit('answer',guest.kind)
    }
  }
  game.zone = zoneAt(lead)
  if (['quay','copper'].includes(game.zone)) game.route=game.zone
  game.count = followers.filter(a=>a.joined).length
  game.arrived = followers.filter(a=>a.arrived).length
  const queued=followers.filter(a=>a.queued).length
  if (queued>=3 && game.queued<3) emit('split')
  game.queued=queued
  if (roam) return
  if (lead.arrived && game.phase==='play') {
    game.phase='grace'
    shut=Math.min(game.t+grace,shut)
    emit('stage')
  }
  game.remaining=Math.max(0,shut-game.t)
  if (game.remaining<1e-6) {
    game.phase='finale'
    game.success=!!lead.arrived && game.arrived>=gig.required && (!guest||game.answered&&guest.arrived) && (!gig.brass || players.some(a=>a.kind==='brass' && a.arrived))
    emit('end')
  }
 }
 game.mix = () => {
  const end = game.phase==='finale'
  const m={zone:game.zone,crowd:end?(lead.arrived?game.arrived:0):game.count-game.queued,previews:{}}
  for(const p of players) {
    const d=Math.hypot(p.x-lead.x,p.y-lead.y)
    m[p.kind]=end ? p.arrived : p.joined && d<555
    m.previews[p.kind]=(end||p.joined)?0:Math.max(0,Math.min(1,(610-d)/455))**1.65
  }
  if(guest && (end ? game.answered&&guest.arrived : game.answered||!guest.joined)) m.letter=guest.kind
  return m
 }
 return game
}
