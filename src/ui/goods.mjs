// How things that can be worn are drawn on a tag, and how each is earned.
import {svg} from './dom.mjs'
import {icon} from './icons.mjs'
import {achievements,items,itemById,placeOf} from '../game/catalog.mjs'
import {nameOf} from './speech.mjs'

export {items,itemById,placeOf}
// Body cloth, second cloth, trim.
const cloth={
  'mara-ferry':['#f4523f','#304068','#ffb43f'],'mara-pyjama':['#a9d3f2','#f6c9c4','#fff3d6'],'mara-oilskin':['#ffc23a','#c98a1c','#16777b'],
  'mara-baker':['#fff3d6','#d9b98a','#f4523f'],'mara-tram':['#1f6f5c','#123f3a','#ffb43f'],'mara-lamplighter':['#3b3560','#241f44','#ffc25e'],
  'mara-rigger':['#c98a3c','#34405a','#f3d79a'],'mara-tails':['#182542','#7c1f3c','#fff3d6'],'mara-skylight':['#8bcfae','#2f8f7d','#f2ffe4'],
  'mara-copper-moon':['#e8744a','#8c2443','#ffd08a'],'mara-admiral':['#2d4fa0','#16245a','#ffd873'],'mara-firebird':['#f4523f','#ffb43f','#7c1f3c'],'mara-deep-water':['#1f9b94','#0f4854','#b8f5e4'],
  'kai-crane':['#16777b','#182542','#72e0c0'],'kai-gala':['#f3d79a','#b5563c','#fff3d6'],'kai-velvet':['#5a3fa0','#2b1a52','#c9a5f0'],'kai-pilot':['#24407e','#101629','#ffd27a'],
  'inez-bell':['#ffb43f','#d9663a','#ffe9b1'],'inez-storm':['#3f62b4','#1b2f6a','#bfe6f5'],'inez-sunburst':['#ff8a50','#c9486a','#ffd873'],'inez-flight':['#8c2443','#4a1230','#ff8f8a'],
  'sol-pleats':['#9360bf','#5a3fa0','#ffe9b1'],'sol-loft':['#ffe9b1','#c9a36a','#f4523f'],'sol-waltz':['#304068','#101629','#d9d4e8'],'sol-cardigan':['#2fb6b0','#e83f86','#ffb43f'],
  'drum-moon':['#16777b','#101629','#ffe9b1'],'drum-windows':['#304068','#ffb43f','#ffe9b1'],'drum-barrel':['#a8623a','#5a2f20','#e7c07a'],'drum-field':['#f4523f','#fff3d6','#ffb43f'],
  'drum-clock':['#fff3d6','#101629','#f4523f'],'drum-tub':['#e8744a','#a84a2c','#ffd9b0'],'drum-lantern':['#ffc25e','#f4523f','#fff3d6'],'drum-tide':['#ff8fa0','#6fd8cc','#fff6ea'],
  'ring-gold':['#ffc23a','#fff3d6'],'ring-tide':['#36d6b4','#16777b'],'ring-petal':['#ff8fa0','#fff3d6'],'ring-coral':['#f4523f','#7c1f3c'],'ring-steam':['#e9ecff','#7c86e0'],'ring-wax':['#b02a35','#ffb43f'],'ring-thunder':['#b58bff','#ffd873'],'ring-dawn':['#ff8a50','#ffd873'],
  'lantern-paper':['#ffd873','#f4523f'],'lantern-tin':['#9fb0c9','#ffd873'],'lantern-moon':['#ffe9b1','#e8744a'],'lantern-boat':['#fff3d6','#3f74c8'],'lantern-fish':['#6fb8d8','#ffb43f']
}
const wearing={
  drum:([a,b,c])=>`<path fill="${b}" d="M33 74 67 74 70 98 54 98 50 84 46 98 30 98Z"/><path fill="${a}" d="M34 22 44 18H56L66 22 84 34 92 66 78 71 70 50 70 78 30 78 30 50 22 71 8 66 16 34Z"/><path fill="${b}" opacity=".55" d="M56 18 66 22 84 34 92 66 78 71 70 50 70 78 52 78Z"/><path fill="${c}" d="M44 18H56L50 34ZM30 70H70V78H30ZM10 60 22 64 21 69 9 65ZM90 60 78 64 79 69 91 65Z"/><path fill="${c}" d="M16 34 34 24 34 31 18 40ZM84 34 66 24 66 31 82 40ZM40 40 46 42V46L40 45ZM60 40 54 42V46L60 45ZM41 53 46 55V59L41 58ZM59 53 54 55V59L59 58Z"/>`,
  bass:([a,b,c])=>`<path fill="${b}" d="M38 78H62L60 99H52L50 88 48 99H40Z"/><path fill="${a}" d="M34 16 44 12H56L66 16 80 28 84 66 73 68 69 44 74 92 26 92 31 44 27 68 16 66 20 28Z"/><path fill="${b}" opacity=".5" d="M56 12 66 16 80 28 84 66 73 68 69 44 74 92 50 92Z"/><path fill="${c}" d="M44 12 50 48 56 12 64 16 52 64H48L36 16Z"/><path fill="${b}" d="M45 12H55L50 40Z"/>`,
  brass:([a,b,c])=>`<path fill="${b}" d="M34 70H66L74 98H26Z"/><path fill="${a}" d="M36 18 46 15H54L64 18 80 30 98 72 74 78 66 48 66 74 34 74 34 48 26 78 2 72 20 30Z"/><path fill="${b}" opacity=".5" d="M54 15 64 18 80 30 98 72 74 78 66 48 66 74 50 74Z"/><path fill="${c}" d="M2 72 26 78 28 70 6 64ZM98 72 74 78 72 70 94 64ZM46 15H54L50 30Z"/>`,
  keys:([a,b,c])=>`<path fill="${b}" d="M36 76H64L62 99H52L50 88 48 99H38Z"/><path fill="${a}" d="M36 18 45 14H55L64 18 82 30 88 66 76 70 69 48 72 84 28 84 31 48 24 70 12 66 18 30Z"/><path fill="${b}" d="M36 34 41 33 40 84H33ZM46 33H51V84H46ZM57 33 62 34 66 84H58Z"/><path fill="${c}" d="M45 14H55L52 28H48ZM38 24 50 30 62 24 60 36 50 31 40 36Z"/>`
}
export function tagArt(item) {
  const c=cloth[item.id]??['#f4523f','#304068','#ffb43f']
  if(item.slot==='mara'||item.slot==='band') return svg(wearing[item.kind??'drum'](c),'0 0 100 100','tagart')
  const el=icon({drum:'drum',ring:'ring',lantern:item.id.endsWith('boat')?'boat':item.id.endsWith('fish')?'fish':item.id.endsWith('moon')?'moon':'lantern'}[item.slot],'tagart')
  if(item.slot==='drum') { el.style.color=c[2]; el.style.setProperty('--i2',c[0]); el.style.setProperty('--i3',c[1]) }
  else { el.style.color=c[0]; el.style.setProperty('--i2',c[1]) }
  return el
}
export const colours=item=>cloth[item.id]??cloth['mara-ferry']
export function howTo(item,profile) {
  if(item.how==='free') return 'Yours from the start'
  if(item.how==='rank') return 'Reach rank '+item.need
  if(item.how==='sealed') return 'A sealed edition'
  if(item.how==='bond') { const [k,n]=item.need.split(':'); return profile?.bonds?.[k]?.level?`Reach bond ${n} with ${nameOf[k]}`:`Win over ${nameOf[k]}, then reach bond ${n}` }
  const a=achievements.find(x=>x.id===item.need)
  return a?a.blurb.replace(/\.$/,''):'Earn it on the street'
}
export const places=[['mara','Mara'],['bass','Kai'],['brass','Inez'],['keys','Sol'],['drum','Drums'],['ring','Rings'],['lantern','Lanterns']]
const stampArt={
  'first-light':'window','full-street':'window','half-city':'crowd','in-the-pocket':'drum','metronome':'clock','thunder':'horn','long-roar':'horn','hundred-perfect':'star','thousand-perfect':'drum',
  'the-trio':'keys','first-set':'note','open-book':'chalk','nobodys-business':'seal','clean-getaway':'shoe','dance-with-the-law':'keys','frequent-offender':'beam','copper-march':'shoe','wet-feet':'umbrella',
  'thirty-behind':'crowd','sixty-behind':'crowd','seven-stages':'flag','street-reader':'list','both-ways':'map','every-corner':'map','old-friends':'heart','lamp-count':'lantern','warm-rolls':'bread',
  'moon-as-promised':'moon','nobodys-licence':'seal','clean-sheets':'flag','nine-stops-late':'tram','same-boat':'ferry','paper-fleet':'boat','hill-star':'star','true-colours':'jacket','whole-city':'lantern'
}
export const stampIcon=id=>stampArt[id]??'star'
