import {model} from './build.mjs'
onmessage = ({data: {id, who, item, detail, o}}) => {
  try {
    const made = model(who, item, detail, o)
    postMessage({id, made}, Object.values(made.mesh).map(a => a.buffer))
  } catch (error) { postMessage({id, error: String(error?.stack || error)}) }
}
