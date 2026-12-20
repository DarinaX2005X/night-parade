import test from 'node:test'
import assert from 'node:assert/strict'
import {booking} from '../src/booking.mjs'
import {createLesson} from '../src/lesson.mjs'

// Small presentation doubles keep these checks independent of a DOM package.
function enter(t, touch=false) {
  const classes = new Set()
  const walk = {
    classList: {add:key=>classes.add(key), remove:key=>classes.delete(key)},
    append:el=>{ walk.strip=el }
  }
  const fields = [{},{},{}], button = new EventTarget()
  const strip = {
    firstElementChild:{children:fields}, lastElementChild:button,
    dataset:{}, remove:()=>{walk.strip=null}
  }
  globalThis.document = {getElementById:id=>id==='walk' && walk,createElement:()=>strip}
  globalThis.window = {matchMedia:()=>({matches:touch})}
  let skipped=0
  const lesson=createLesson(()=>skipped++)
  t.after(()=>{
    lesson.destroy()
    delete globalThis.window
    delete globalThis.document
  })
  const game=booking('full')
  game.lesson=true
  const update=(dt=1/60)=>lesson.update(game,dt,game.t*112/60)
  const signs=()=>{
    const names=[]
    const ctx = new Proxy({
      fillText:name=>names.push(name), measureText:name=>({width:6*name.length})
    },{get:(obj,key)=>obj[key] || (()=>{})})
    lesson.paint(ctx,{w:390,h:844,sx:x=>149+x*.48,sy:y=>495+(y-game.lead.y)*.48,beat:0,reduced:true})
    return names
  }
  update()
  return {game,update,signs,classes,walk,strip,lesson,button,skips:()=>skipped,
    voice:fields[0], words:fields[1], move:fields[2]}
}

test('Full House rehearsal through Kai, fork, Lantern Quay and stage',t=>{
  const {game,voice,words,move,update,signs,strip}=enter(t)
  assert.equal(voice.textContent,'Mara')
  assert.match(move.textContent,/Hold .*W.*drag up/)
  const {lead}=game
  const go=(ix,iy,until)=>{
    for(let i=0; i<475 && !until(); i++){
      game.advance(ix,iy)
      update()
    }
    assert.ok(until(), JSON.stringify({x:lead.x,y:lead.y,phase:game.phase}))
  }
  go(0,-1,()=>game.mix().bass)
  assert.equal(voice.textContent,'Kai')
  assert.match(words.textContent,/bass.*12 on stage/)
  assert.match(move.textContent,/listeners/)
  go(0,-1,()=>lead.y<=1035)
  assert.ok(game.count>=12)
  assert.match(move.textContent,/right/)
  assert.deepEqual(signs(),['Copper · risk','Quay · safe'])
  go(1,0,()=>lead.x>=390)
  assert.match(move.textContent,/up Lantern Quay/)
  go(0,-1,()=>lead.y<=665)
  assert.match(move.textContent,/cross the quay/i)
  go(0,-1,()=>lead.y<=455)
  assert.match(move.textContent,/left/)
  go(-1,0,()=>lead.x<=135)
  assert.match(move.textContent,/gold outline/)
  go(0,-1,()=>lead.arrived)
  assert.match(move.textContent,/crowd/)
  game.phase='finale'
  update()
  assert.ok(strip.hidden)
  assert.deepEqual(signs(),[])
})

test('touch controls, missed musician, listener shortage and collapse',t=>{
  const {game,voice,words,move,update,strip,signs}=enter(t,true)
  assert.match(move.textContent,/Drag up and hold/)
  game.clock=true
  Object.assign(game.lead,{x:-425,y:1350})
  update()
  assert.equal(voice.textContent,'Mara')
  assert.match(move.textContent,/down/)
  Object.assign(game.lead,{x:-130,y:1370})
  update()
  assert.match(move.textContent,/right to Kai/)
  Object.assign(game.lead,{x:0,y:925})
  update()
  assert.match(words.textContent,/12 listeners/)
  assert.match(move.textContent,/marked listener/)
  Object.assign(game.lead,{x:-235,y:715})
  game.bridge={state:'strain',load:.85}
  update()
  assert.match(move.textContent,/off the bridge/)
  game.bridge.state='breaking'
  update()
  assert.ok(strip.hidden)
  assert.deepEqual(signs(),[])
})

test('skip only once and tear down all guidance when leaving',t=>{
  const {lesson,button,classes,walk,skips,update,signs}=enter(t)
  assert.ok(classes.has('learning'))
  button.dispatchEvent(new Event('click'))
  button.dispatchEvent(new Event('click'))
  assert.equal(skips(),1)
  lesson.destroy()
  lesson.destroy()
  update()
  assert.equal(walk.strip,null)
  assert.ok(!classes.has('learning'))
  assert.deepEqual(signs(),[])
})
