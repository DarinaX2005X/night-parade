import test from 'node:test'
import assert from 'node:assert/strict'
import {finishSong,homes,meant,moods,playable,readRequest,repairMelody,sketchSong} from '../server/song.mjs'
import {composingNote} from '../server/compose.mjs'

const say = (line,name = 'Dana',more) => readRequest({for:name,line,mood:'tender',lead:'keys',...more})
const {request} = say('Dana, you left your umbrella and I hope it rains')
const good = {
  title:'Your Umbrella',lines:['You left your umbrella here','It dries beside my door',"You left it, let it rain, {name}","So stay a little more"],
  bars:['5:1 4:.5 3:1.5 r:1','4:1 5:.5 6:1.5 r:1','5:1 6:.5 8:1.5 r:1','6:1 5:1 3:2'],gift:'boats',window:'violet'
}
const finish = (change,r = request) => finishSong(JSON.stringify({...good,...change}),r)

test('a good answer becomes a song the engine can play, with the name put back here',() => {
  const {song} = finish()
  assert.ok(playable(song))
  assert.equal(song.lines[2],'You left it, let it rain, Dana')
  assert.equal(song.for,'Dana')
  assert.equal(finish({title:'Umbrella Left Behind'}).song.title,'Umbrella Left Behind')
  assert.ok(finish({title:'I Love You Dana'}).why)
  assert.deepEqual(finish({bars:['5:1 4:.5 3:1 r1.5',...good.bars.slice(1)]}).song.notes[3].at,4)
  assert.ok(finishSong('```json\n'+JSON.stringify(good)+'\n```',request).song)
})

test('the composer never sees the name, and the line is marked as material',() => {
  const note = composingNote(request,'model')
  assert.doesNotMatch(note,/dana/i)
  const [system,user] = JSON.parse(note).messages
  assert.equal(user.content,'<line>{name}, you left your umbrella and I hope it rains</line>')
  assert.doesNotMatch(system.content,/umbrella/)
  assert.equal(say('May your tea stay hot, you may need it','May').request.masked,'{name} your tea stay hot, you may need it')
  assert.equal(say('Айгерим, приезжай','Айгерим').request.masked,'{name}, приезжай')
})

test('contact details, threats and insults are refused before anyone pays',() => {
  for (const line of ['call 555-010-1234','write to a@b.test','see https://x.test','find me @dana','I live at 12 Elm Street',
    'send to zcash: abc','code '+'a1'.repeat(16),'my site is dana.com','ring +7 (701) 555 01 01']) assert.equal(say(line).error,'contact',line)
  for (const line of ['I know where you live','you will regret this','You are ugly','I will hurt you tonight']) assert.equal(say(line).error,'unkind',line)
  for (const line of ['','  ','ab','1234','x '.repeat(80),'hi <script>','hi {name}','right\u202eleft']) assert.equal(say(line).error,'line',line)
  for (const name of ['','x'.repeat(25),'Dana 5','<b>',7,null]) assert.equal(say('A fine line',name).error,'name')
  assert.equal(say('A fine line','Dana',{mood:'sad'}).error,'choice')
  assert.equal(say('A fine line','Dana',{lead:'__proto__'}).error,'choice')
  for (const line of ['Since 12.06.2019 I smile more','Thanks for 2019, what a year','Let us beat the traffic','You killed that solo, well done'])
    assert.ok(say(line).request,line)
})

test('a song may not say what the sender did not',() => {
  for (const [line,ask] of [
    ['I love you, Dana','Thanks for the soup'],['Will you marry me','Nice hat'],["I'm so sorry now",'Nice hat'],
    ['Goodbye, old friend','Nice hat'],['I promise you the sea','Nice hat'],['Kiss me by the lamp','Nice hat'],
    ['Ten years and 40 days','Ten years of you'],['We walked in Paris once','We walked all night'],
    ['Call me at 555 010 12 34','Nice hat'],['You are worthless','Nice hat'],["I'll meet you at the pier",'Nice hat']
  ]) assert.notEqual(meant(line,{line:ask,for:'Dana'}),'',line)
  for (const [line,ask] of [['I love you, Dana','I have always loved you'],['We walked in Paris once','Remember Paris?'],
    ['You and I and Dana','Nice hat'],["The lamp is on, I'm here",'Nice hat'],['Das ist dein Garten und Haus','Dein Garten und dein Haus fehlen mir']])
    assert.equal(meant(line,{line:ask,for:'Dana'}),'',line)
})

test('malformed, oversized and hijacked answers never become a song',() => {
  for (const text of ['','null','[]','"song"','{','I cannot do that','{"title":1}']) assert.ok(finishSong(text,request).why,text)
  for (const change of [{lines:good.lines.slice(1)},{lines:'four'},{lines:['a','b','c','x'.repeat(60)]},{title:''},{title:'x'.repeat(40)},
    {bars:'5:1'},{bars:[]},{bars:['la','la','la','la']},{lines:['Visit evil.com now',...good.lines.slice(1)]},
    {lines:['<img src=x>',...good.lines.slice(1)]},{lines:['My number is 5550101234',...good.lines.slice(1)]}]) {
    const out = finish(change)
    assert.ok(out.why && !out.song,JSON.stringify(change))
  }
  assert.equal(finish({refuse:'unsafe'}).refused,'unsafe')
  assert.equal(finish({refuse:'because I said so <b>'}).refused,'unkind')
  const extra = finish({gift:'diamonds',window:'gold',price:0,script:'alert(1)'}).song
  assert.ok(playable(extra) && !('price' in extra) && !('script' in extra))
})

test('any readable tune is repaired into one that breathes, repeats and comes home',() => {
  // Two thousand random tunes, most of them terrible.
  let seed = 7
  const r = n => (seed = (seed*48271)%2147483647)%n
  let kept = 0
  for (let i = 0; i < 2000; i++) {
    const bars = Array.from({length:4},() => Array.from({length:1+r(9)},() => (r(5) ? r(14) : 'r')+':'+[.25,.5,1,1.5,2,3,9][r(7)]).join(' '))
    const mood = moods[r(3)], notes = repairMelody(bars,mood)
    if (!notes) continue
    kept++
    assert.ok(playable({title:'A',for:'B',lines:['a','b','c','d'],mood,lead:'keys',notes,gift:'stars',window:'mint'}),bars.join(' | '))
    const last = notes.at(-1)
    assert.ok(homes[mood].includes(last.degree) && last.len >= 1.5 && last.at <= 14,bars.join(' | '))
    assert.ok(notes.some((n,j) => j && n.at-notes[j-1].at-notes[j-1].len >= 1),bars.join(' | '))
    assert.ok(notes.every((n,j) => !j || Math.abs(n.degree-notes[j-1].degree) <= 5),bars.join(' | '))
  }
  assert.ok(kept > 500,String(kept))
})

test('the handmade tune carries the sender’s own words, for every mood and length',() => {
  for (const mood of moods) for (const line of ['Nice hat','You left your umbrella at mine and I hope it rains all week',
    'Thank you for driving four hours just to fix my terrible shelf, and for staying until the soup was gone']) {
    const song = sketchSong(say(line,'Dana',{mood}).request)
    assert.ok(playable(song))
    assert.ok(song.lines.join(' ').includes(line))
  }
})
