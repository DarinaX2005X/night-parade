// Builds dist/, the only folder the host publishes. It starts from index.html and takes nothing
// that the page does not reach, so a forgotten file cannot become public.
//   npm ci && npm run build
// The game itself needs none of this: node server.mjs serves the same source files one by one.
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,readdirSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {basename,dirname,extname,join,relative,resolve} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {build as bundle} from 'esbuild'
import {isBuilt,isPublic} from '../server/assets.mjs'

const slashes = path => path.replaceAll('\\','/')

// What visitors get must be something that was committed, never a half-finished file.
const published = ['index.html','src','art','server/assets.mjs','tools/publish.mjs','vercel.json','package.json','package-lock.json']
export function uncommitted(from) {
  const run = (...args) => execFileSync('git',args,{cwd:from,encoding:'utf8',stdio:['ignore','pipe','ignore']})
  return run('status','--porcelain','--untracked-files=all','--',...published).split('\n').filter(Boolean).map(line => line.slice(3))
}

export async function publish(from,to) {
  // The folder is emptied first, so this refuses to touch anything that is not a build folder.
  if (basename(to) !== 'dist') throw new Error('The output folder must be called dist.')
  if (!existsSync(join(from,'index.html'))) throw new Error('There is no index.html to publish.')
  const files = new Map()
  // A file's name carries a hash of its content. It can be cached for good and never goes stale.
  const keep = (name,bytes) => {
    const ext = extname(name), path = `assets/${basename(name,ext)}-${createHash('sha256').update(bytes).digest('hex').slice(0,10)}${ext}`
    files.set(path,bytes)
    return '/'+path
  }
  // Whatever the code or a style sheet points to has to pass the same rule as on the local server.
  const source = file => {
    const path = slashes(relative(from,file))
    if (!isPublic(path) || !statSync(file,{throwIfNoEntry:false})?.isFile()) throw new Error('Not a public file: '+path)
    return file
  }
  const asset = file => keep(file,readFileSync(source(file)))
  // Everything that went into a bundle, however it was imported, has to be public too.
  const build = async options => {
    const made = await bundle(options)
    const hidden = Object.keys(made.metafile.inputs).filter(path => path !== '<stdin>' && !isPublic(path))
    if (hidden.length) throw new Error('Not a public file: '+hidden.join(', '))
    return made
  }
  const common = {bundle:true,minify:true,write:false,format:'esm',target:'es2022',legalComments:'none',logLevel:'silent',absWorkingDir:resolve(from),metafile:true}

  // Browsers find workers, fonts and pictures by address. Point those addresses at the built files.
  const workers = new Map()
  const addresses = {name:'addresses',setup(b) {
    b.onLoad({filter:/\.mjs$/},async ({path}) => {
      let code = readFileSync(source(path),'utf8')
      for (const [whole,quote,target] of code.matchAll(/new URL\((['"])([^'"]+)\1,\s*import\.meta\.url\)/g)) {
        const file = resolve(dirname(path),target)
        if (!/\.m?js$/.test(file)) { code = code.replace(whole,`new URL(${JSON.stringify(asset(file))},import.meta.url)`); continue }
        if (!workers.has(file)) workers.set(file,build({...common,entryPoints:[source(file)],plugins:[addresses]})
          .then(made => keep(basename(file,extname(file))+'.js',made.outputFiles[0].contents)))
        code = code.replace(whole,`new URL(${JSON.stringify(await workers.get(file))},import.meta.url)`)
      }
      // Pictures named from the page's own address, like 'art/ui-city.svg'.
      code = code.replace(/(['"])(art\/[\w/-]+\.(?:svg|png|webp))\1/g,(_,q,path) => JSON.stringify(asset(join(from,path))))
      return {contents:code,loader:'js'}
    })
    b.onResolve({filter:/.*/},({kind,path,resolveDir}) => {
      if (kind !== 'url-token') return
      return /^(?:data:|#)/.test(path) ? {external:true} : {path:asset(resolve(resolveDir,path)),external:true}
    })
  }}

  let page = readFileSync(join(from,'index.html'),'utf8')
  const sheets = [...page.matchAll(/<link rel="stylesheet" href="([^"]+)">\n?/g)]
  const css = await build({...common,stdin:{contents:sheets.map(([,href]) => `@import ${JSON.stringify('./'+href)};`).join('\n'),loader:'css',resolveDir:from},plugins:[addresses]})
  sheets.forEach(([whole],i) => {
    page = page.replace(whole,i ? '' : `<link rel="stylesheet" href="${keep('style.css',css.outputFiles[0].contents)}">\n`)
  })

  const [tag,entry] = page.match(/<script type="module" src="([^"]+)"><\/script>/) ?? []
  if (!entry) throw new Error('index.html starts no module.')
  // One script. The street needs all the large parts at once, so splitting them only adds requests.
  const js = await build({...common,entryPoints:[source(join(from,entry))],plugins:[addresses]})
  const script = keep(basename(entry,extname(entry))+'.js',js.outputFiles[0].contents)
  page = page.replace('</head>',`<link rel="modulepreload" href="${script}">\n</head>`).replace(tag,`<script type="module" src="${script}"></script>`)
  page = page.replace(/(?<=["',\s(])art\/[\w/-]+\.\w+/g,path => asset(join(from,path)))
  const lost = page.match(/["'(,\s](?:\.{0,2}\/)*(?:src|art)\/[\w/-]+\.\w+/)
  if (lost) throw new Error('This address would lead nowhere: '+lost[0].trim())
  files.set('index.html',Buffer.from(page))

  // Fonts and three.js ask for their notices to travel with them.
  const notices = existsSync(join(from,'art')) ? readdirSync(join(from,'art')).filter(n => /^[\w-]*LICENSE\.txt$/.test(n)).sort() : []
  if (notices.length) files.set('licences.txt',Buffer.from(notices.map(n => n+'\n\n'+readFileSync(join(from,'art',n),'utf8')).join('\n\n----\n\n')))

  if (existsSync(to)) rmSync(to,{recursive:true})
  for (const [path,bytes] of files) {
    if (!isBuilt(path)) throw new Error('Unexpected file in the build: '+path)
    mkdirSync(dirname(join(to,path)),{recursive:true})
    writeFileSync(join(to,path),bytes)
  }
  return {files:[...files.keys()].sort(),sources:Object.keys(js.metafile.inputs).length}
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const root = fileURLToPath(new URL('..',import.meta.url))
  // --draft is for looking at unfinished work on your own machine.
  const draft = process.argv.includes('--draft')
  let changed = []
  try { changed = uncommitted(root) } catch {
    // The host builds from an upload without Git history. Anywhere else this needs a real checkout.
    if (!process.env.VERCEL && !draft) { console.error('This is not a Git checkout, so there is nothing to compare with. Nothing was built.'); process.exit(1) }
  }
  if (changed.length && !draft) {
    console.error(`Commit these first, or use --draft for a local look:\n  ${changed.slice(0,12).join('\n  ')}${changed.length > 12 ? `\n  and ${changed.length-12} more` : ''}`)
    process.exit(1)
  }
  const {files,sources} = await publish(root,join(root,'dist'))
  const size = files.reduce((n,f) => n+statSync(join(root,'dist',f)).size,0)
  console.log(`${sources} modules became ${files.length} files, ${Math.round(size/1024)} KB`)
}
