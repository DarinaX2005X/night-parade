import {makeDrum} from './drum3d.mjs'
import {makeBass} from './bass3d.mjs'
import {makeBrass} from './brass3d.mjs'
import {makeKeys} from './keys3d.mjs'

export function makeInstrument(kind,stage=false){
  switch(kind){
    case 'drum': return makeDrum(stage)
    case 'bass': return makeBass()
    case 'brass': return makeBrass()
    case 'keys': return makeKeys()
    default: throw new RangeError('Unknown instrument')
  }
}
