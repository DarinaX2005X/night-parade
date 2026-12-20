import {createBridge} from './bridge.mjs'
import {districts,districtAt} from './districts.mjs'
import { zoneAt, members } from './map.mjs'
import { createCrowd } from './crowd.mjs'

export const gigs = {
  full:{ title:'Full House', required:12, limit:28 },
  brass:{ title:'Brass at Midnight', required:3, brass:true, limit:26 },
  knocks:{title:'Two Knocks',letter:'brass',required:0,limit:32},
  tide:{title:'Home Tide',letter:'keys',required:0,limit:32},
  tour:{title:'The borrowed hour',required:0,limit:Infinity},
  chapter:{title:'Last Ferry, One Promise',required:0,limit:Infinity},
  roam:{ title:'Free walk', required:0, limit:Infinity }
}
export const beatLength = 60/112
export const grace = 8*beatLength
export const instruments = {drum:'Drum',bass:'Bass',brass:'Trumpet',keys:'Accordion'}
export const names = {drum:'Mara',...Object.fromEntries(members.map(p=>[p.kind,p.name]))}

export function booking(mode,{damaged=false,lesson=false,company=null}={}) {
 const gig = gigs[mode], roam = !Number.isFinite(gig.limit), city=roam
 const fragile=damaged && mode==='full'
 const bridge=fragile?createBridge():null
 const locals=city?districts.slice(1).flatMap(d=>[[-88,70],[70,80],[-40,150],[88,188],[17,224]].map(([x,y])=>({x:d.x+x,y:d.y+y}))):[]
 const sim = createCrowd({roam,city,fragile,locals,canJoin:k=>!company||company.canJoin(k)})
 const {lead,actors} = sim
 const followers = actors.filter(a=>a.kind==='fan')
 const players = actors.filter(a=>a.kind!=='fan')
 const game = {strike:0,mode,gig,city,company,bridge,lesson,lead,actors,followers,players,t:0,phase:'play',remaining:gig.limit,
               zone:'lane',route:'',arrived:0,count:0,queued:0,events:[],clock:false}
 const emit = (kind,data) => game.events.push({kind,data,time:game.t})
 const joined = new Set()
 const guest=players.find(a=>a.kind===gig.letter)
 game.hold=0
 game.answered=false
 let shut = lesson?Infinity:gig.limit
 game.advance = (ix,iy) => {
  if (game.phase==='finale'||game.phase==='lost') return
  if (ix || iy) game.clock=true
  if (!game.clock) return
  const dt=1/60
  game.t += dt
  if(bridge?.state!=='breaking')sim.step(dt,ix,iy)
  if(bridge){
    bridge.step(dt,lead,actors)
    if(bridge.state==='breaking'||bridge.state==='lost'){
      game.phase=bridge.state
      game.success=false
      if(bridge.state==='lost')emit('crash')
      return
    }
  }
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
  game.district=city?districtAt(lead.x,lead.y):districts[0]
  game.zone = city&&(Math.abs(lead.x)>690||lead.y<50||lead.y>1830)?'market':zoneAt(lead)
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
  if(game.lesson && !lead.arrived)return
  if(!game.lesson&&!Number.isFinite(shut))shut=game.t+gig.limit
  game.remaining=Math.max(0,shut-game.t)
  if (game.remaining<1e-6) {
    game.phase='finale'
    game.success=!!lead.arrived && game.arrived>=gig.required && (!guest||game.answered&&guest.arrived) && (!gig.brass || players.some(a=>a.kind==='brass' && a.arrived))
    emit('end')
  }
 }
 game.mix = () => {
  const end = game.phase==='finale'
  const m={zone:game.zone,district:game.district?.id||'moon',danger:bridge?.load||0,broken:game.phase==='breaking'||game.phase==='lost',crowd:end?(lead.arrived?game.arrived:0):game.count-game.queued,previews:{}}
  for(const p of players) {
    const d=Math.hypot(p.x-lead.x,p.y-lead.y)
    m[p.kind]=end ? p.arrived : p.joined && d<555
    m.previews[p.kind]=(end||p.joined)?0:Math.max(0,Math.min(1,(610-d)/455))**1.65
  }
  if(game.exchange){
    m.exchange=game.exchange
    m.strike=game.strike
  }
  for(const p of players)if(!p.joined&&game.beat<p.silentUntil&&game.exchange?.kind!==p.kind)m.previews[p.kind]=0
  if(guest && (end ? game.answered&&guest.arrived : game.answered||!guest.joined)) m.letter=guest.kind
  return m
 }
 return game
}
