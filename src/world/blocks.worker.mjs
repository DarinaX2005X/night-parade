import {listBlocks,modelBlock} from './blocks.mjs'
const cells=listBlocks()
onmessage=({data:k})=>{
  const made=modelBlock(cells.get(k)), hand=[]
  for(const part of [made.solid,made.glass]) if(part) for(const a of Object.values(part.at)) hand.push(a.buffer)
  postMessage({k,made},hand)
}
