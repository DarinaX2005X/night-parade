// What would be public, and what would even be uploaded. Uses the real checkout and a hostile copy.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {publish,uncommitted} from '../tools/publish.mjs'
import {isBuilt} from '../server/assets.mjs'
import {dataFile} from '../server/store.mjs'

const root = fileURLToPath(new URL('..',import.meta.url))
const list = folder => readdirSync(folder,{recursive:true,withFileTypes:true}).filter(e => !e.isDirectory())
  .map(e => join(e.parentPath,e.name).slice(folder.length+1).replaceAll('\\','/')).sort()
const temporary = async work => {
  const folder = mkdtempSync(join(tmpdir(),'parade-publish-'))
  try { await work(folder) } finally { rmSync(folder,{recursive:true,force:true}) }
}
const put = (folder,files) => { for (const [path,text] of Object.entries(files)) { mkdirSync(dirname(join(folder,path)),{recursive:true}); writeFileSync(join(folder,path),text) } }

// Things that have no business on a web page, in the places they tend to appear.
const traps = ['.env','.env.production','.data/parade.sqlite','.data/probe-1.json','server.mjs','notes.txt','orders.json',
  'backup.sqlite','README.md','server/api.mjs','server/.env','server/shop.sqlite','tests/api.mjs','tools/Overpay.ps1','tools/books.mjs',
  'docs/PAYMENT.md','private/merchant.seed','new-folder/new-file.json','src/.env','src/.cache/a.mjs','src/shop.sqlite','src/shop.sqlite-wal',
  'src/key.pem','src/notes.md','src/unused.mjs','src/a/b/c/d/e/too-deep.mjs','art/.DS_Store','art/wallet.key','art/unused.svg']
const game = {
  'index.html':'<head><link rel="stylesheet" href="src/a.css">\n<link rel="stylesheet" href="src/b.css">\n</head><picture><source srcset="art/moon.svg 1x, art/city.svg 2x"><img src="art/moon.svg"></picture><script type="module" src="src/run/start.mjs"></script>',
  'src/a.css':'@font-face{font-family:F;src:url(../art/f.woff2)}','src/b.css':'b{color:red}',
  'src/run/start.mjs':"import {n} from '../game/n.mjs'\nnew Worker(new URL('./w.mjs', import.meta.url),{type:'module'})\nimport('../late.mjs').then(m=>m.go(n,'art/city.svg'))",
  'src/run/w.mjs':"import {n} from '../game/n.mjs'\npostMessage('worker'+n)",'src/game/n.mjs':"export const n='shared'",'src/late.mjs':"export const go=(...a)=>console.log('late',...a)",
  'art/moon.svg':'<svg/>','art/city.svg':'<svg id="c"/>','art/f.woff2':'font','art/three-LICENSE.txt':'MIT'
}
const plant = folder => put(folder,{...Object.fromEntries(traps.map(path => [path,'TRAP '+path])),...game,'package.json':'{}','package-lock.json':'{}','vercel.json':'{}','tools/publish.mjs':''})

test('this checkout builds into one script, one style sheet and the files they use',() => temporary(async folder => {
  const out = join(folder,'dist'), {files} = await publish(root,out)
  assert.deepEqual(list(out),files)
  assert.deepEqual(files.filter(path => !isBuilt(path)),[])
  const page = readFileSync(join(out,'index.html'),'utf8')
  assert.equal(page.match(/<script /g).length,1)
  assert.equal(page.match(/rel="stylesheet"/g).length,1)
  // Every address in the build leads to a file in the build.
  const text = files.filter(f => /\.(?:html|css|js)$/.test(f)).map(f => readFileSync(join(out,f),'utf8')).join('\n')
  for (const [path] of text.matchAll(/(?<=["'(`]\/)assets\/[\w.-]+/g)) assert.ok(files.includes(path),path)
  assert.doesNotMatch(text,/["'(](?:\.\.\/)*(?:src|art)\/[\w/-]+\.\w+/)
  assert.ok(!text.includes('sourceMappingURL'))
}))

test('a checkout full of private files publishes only what the page reaches',() => temporary(async folder => {
  plant(folder)
  const out = join(folder,'dist')
  put(folder,{'dist/stale.sqlite':'x'})
  await publish(folder,out)
  const files = list(out)
  assert.deepEqual(files.map(f => f.replace(/-[A-Za-z0-9]{10}(?=\.)/,'')),
    ['assets/city.svg','assets/f.woff2','assets/moon.svg','assets/start.js','assets/style.css','assets/w.js','index.html','licences.txt'])
  assert.ok(!files.map(f => readFileSync(join(out,f),'utf8')).join('').includes('TRAP'))
  await assert.rejects(publish(folder,join(folder,'src')),/must be called dist/)
}))

test('code that points at a private file stops the build',() => temporary(async folder => {
  for (const path of ['../../server/api.mjs','../../.env','../key.pem','../notes.md']) {
    plant(folder)
    put(folder,{'src/run/start.mjs':`console.log(new URL('${path}', import.meta.url))`})
    await assert.rejects(publish(folder,join(folder,'dist')),/Not a public file/,path)
    put(folder,{'src/run/start.mjs':`import '${path}'`})
    await assert.rejects(publish(folder,join(folder,'dist')),undefined,path)
  }
}))

test('a private file cannot ride along in a script, a style sheet or a worker',() => temporary(async folder => {
  const private_ = {'server/keys.js':'export default 1','server/keys.json':'{"k":1}','private/look.css':'b{color:red}','src/.hidden.js':'export default 1','secret.js':'export default 1'}
  for (const [where,text,path] of [
    ['src/run/start.mjs',"import k from '../../server/keys.js'\nconsole.log(k)",'server/keys.js'],
    ['src/run/start.mjs',"import k from '../../server/keys.json'\nconsole.log(k)",'server/keys.json'],
    ['src/run/start.mjs',"import('../.hidden.js').then(console.log)",'src/.hidden.js'],
    ['src/late.mjs',"import k from '../secret.js'\nexport const go=()=>k",'secret.js'],
    ['src/run/w.mjs',"import k from '../../server/keys.json'\npostMessage(k)",'server/keys.json'],
    ['src/b.css',"@import '../private/look.css';",'private/look.css']
  ]) {
    plant(folder)
    put(folder,{...private_,[where]:text})
    await assert.rejects(publish(folder,join(folder,'dist')),new RegExp('Not a public file: .*'+path.replace(/[.]/g,'\\.')),where+' '+path)
    assert.throws(() => readdirSync(join(folder,'dist')),{code:'ENOENT'}) // nothing was written
  }
}))

test('unfinished work is noticed before it is published',() => temporary(folder => {
  const git = (...args) => execFileSync('git',['-c','user.name=t','-c','user.email=t@t.test','-c','core.autocrlf=false',...args],{cwd:folder,stdio:'ignore'})
  assert.throws(() => uncommitted(folder)) // no checkout, nothing to compare with
  put(folder,game)
  git('init'); git('add','.'); git('commit','-m','x')
  assert.deepEqual(uncommitted(folder),[])
  put(folder,{'notes.txt':'not published, not our business'})
  assert.deepEqual(uncommitted(folder),[])
  put(folder,{'src/cast/closet.mjs':'half a coat','src/late.mjs':'changed'})
  assert.deepEqual(uncommitted(folder).sort(),['src/cast/closet.mjs','src/late.mjs'])
}))

test('the upload list starts from nothing and lets back only the build',() => temporary(folder => {
  plant(folder)
  copyFileSync(join(root,'.vercelignore'),join(folder,'rules'))
  execFileSync('git',['init','-q'],{cwd:folder})
  // Vercel reads these rules the way git does, so git is the judge.
  const sent = execFileSync('git',['ls-files','--others','--exclude-from=rules'],{cwd:folder,encoding:'utf8'}).trim().split('\n')
  const needed = [...Object.keys(game),'server/api.mjs','tools/publish.mjs','vercel.json','package.json','package-lock.json']
  for (const path of needed) assert.ok(sent.includes(path),path)
  // Leftovers inside src and art are uploaded for the build, which then leaves them behind.
  for (const path of sent.filter(p => !needed.includes(p))) assert.match(path,/^(?:src|art)\/[\w/-]+\.(?:md|mjs|txt|svg)$/,path)
}))

test('the host publishes the built folder, and orders live outside the checkout',() => {
  const host = JSON.parse(readFileSync(join(root,'vercel.json'),'utf8'))
  assert.deepEqual([host.outputDirectory,host.buildCommand],['dist','node tools/publish.mjs'])
  assert.match(host.rewrites[0].destination,/^https:\/\/[\w.-]+\/api\/:route$/) // the shop is somewhere else, over TLS
  assert.equal(host.functions,undefined)
  assert.ok(host.headers.find(h => h.source === '/assets/(.*)').headers[0].value.includes('immutable'))
  for (const env of [{},{LOCALAPPDATA:join(tmpdir(),'Local')},{XDG_STATE_HOME:join(tmpdir(),'state')}])
    assert.ok(!dataFile(env).toLowerCase().startsWith(root.toLowerCase()),dataFile(env))
  assert.equal(dataFile({NP_DATA_FILE:'/srv/shop.sqlite'}),'/srv/shop.sqlite')
})
