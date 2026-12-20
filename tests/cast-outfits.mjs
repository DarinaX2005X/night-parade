// Everything in the wardrobe has to exist. An id that quietly drew somebody
// else's clothes would be sold or won and never seen.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {outfits, starters} from '../src/cast/outfits.mjs'
import {model} from '../src/cast/build.mjs'

const rough = .3
const draw = o => o.slot === 'drum' ? model('drum', starters.drum, rough, {shell: o.id})
  : o.slot === 'lantern' ? model('lantern', o.id, rough) : model(o.kind, o.id, rough, {shell: starters.shell})
const seen = new Map()

for (const o of outfits) test(o.id + ' has a model of its own', () => {
  const {mesh, light} = draw(o)
  assert.ok(light.start > 0 && light.count > 0, 'nothing was drawn')
  assert.ok(mesh.position.every(Number.isFinite) && mesh.normal.every(Number.isFinite), 'broken numbers in the mesh')
  // Within a slot: the first drum on the first jacket is, rightly, how she starts.
  const print = o.slot + createHash('sha1').update(mesh.position).update(mesh.color).digest('hex'), twin = seen.get(print)
  assert.equal(twin, undefined, 'it is the same model as ' + twin)
  seen.set(print, o.id)
})

test('an unknown id is an error, never somebody else’s clothes', () => {
  for (const [who, item, o] of [['drum', 'mara-nothing'], ['bass', 'kai-nothing'], ['brass', 'inez-nothing'], ['keys', 'sol-nothing'], ['lantern', 'lantern-nothing'], ['drum', starters.drum, {shell: 'drum-nothing'}]])
    assert.throws(() => model(who, item, rough, o), /nothing/i)
})
