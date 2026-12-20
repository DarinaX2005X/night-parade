// Fills dist/ with exactly the files a visitor may download. The host publishes that folder only.
//   node tools/publish.mjs
import {copyFileSync,existsSync,mkdirSync,readdirSync,rmSync} from 'node:fs'
import {basename,dirname,join} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {isPublic} from '../server/assets.mjs'

export function publish(from,to) {
  // The folder is emptied first, so this refuses to touch anything that is not a build folder.
  if (basename(to) !== 'dist') throw new Error('The output folder must be called dist.')
  if (existsSync(to)) rmSync(to,{recursive:true})
  const files = []
  // Only regular files count. A link could point anywhere.
  const walk = folder => {
    for (const entry of readdirSync(join(from,folder),{withFileTypes:true})) {
      const path = folder ? folder+'/'+entry.name : entry.name
      if (entry.isDirectory() && /^(?:src|art)(?:\/|$)/.test(path)) walk(path)
      else if (entry.isFile() && isPublic(path)) files.push(path)
    }
  }
  walk('')
  if (!files.includes('index.html')) throw new Error('There is no index.html to publish.')
  for (const path of files) {
    mkdirSync(dirname(join(to,path)),{recursive:true})
    copyFileSync(join(from,path),join(to,path))
  }
  return files
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const root = fileURLToPath(new URL('..',import.meta.url))
  console.log(publish(root,join(root,'dist')).length+' files ready in dist')
}
