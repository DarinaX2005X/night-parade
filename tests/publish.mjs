// What would be public, and what would even be uploaded. Uses the real checkout and a hostile copy.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {dirname,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {publish} from '../tools/publish.mjs'
import {isPublic} from '../server/assets.mjs'
import {dataFile} from '../server/store.mjs'

const root = fileURLToPath(new URL('..',import.meta.url))
const secret = /(?:^|\/)\.|^(?:server|tests|tools|docs|api|private|node_modules)(?:\/|$)|\.env|\.(?:sqlite|db|pem|key|log|wallet|seed|md|ps1|sh|cmd|py|txt)\b|^server\.mjs$|^vercel\.json$/i
const list = folder => readdirSync(folder,{recursive:true,withFileTypes:true}).filter(e => !e.isDirectory())
  .map(e => join(e.parentPath,e.name).slice(folder.length+1).replaceAll('\\','/')).sort()
const temporary = work => {
  const folder = mkdtempSync(join(tmpdir(),'parade-publish-'))
  try { work(folder) } finally { rmSync(folder,{recursive:true,force:true}) }
}
// Things that have no business on a web page, in the places they tend to appear.
const traps = ['.env','.env.production','.data/parade.sqlite','.data/probe-1.json','server.mjs','package.json','notes.txt','orders.json',
  'backup.sqlite','README.md','server/api.mjs','server/.env','server/shop.sqlite','tests/api.mjs','tools/Overpay.ps1','tools/books.mjs',
  'docs/PAYMENT.md','private/merchant.seed','new-folder/new-file.json','src/.env','src/.cache/a.mjs','src/shop.sqlite','src/shop.sqlite-wal',
  'src/key.pem','src/notes.md','src/a/b/c/d/e/too-deep.mjs','art/.DS_Store','art/wallet.key','art/LICENSE.txt']
const wanted = ['art/cover.svg','art/ui/seal.png','index.html','src/game/index.mjs','src/run/start.mjs','src/vendor/three.module.mjs','style.css']
const plant = folder => {
  for (const path of [...traps,...wanted,'vercel.json','api/[route].mjs','tools/publish.mjs']) {
    mkdirSync(dirname(join(folder,path)),{recursive:true})
    writeFileSync(join(folder,path),path)
  }
}

test('the published folder of this checkout holds game files and nothing else',() => temporary(folder => {
  const out = join(folder,'dist'), files = publish(root,out)
  assert.deepEqual(list(out),[...files].sort())
  assert.deepEqual(files.filter(path => secret.test(path) || !isPublic(path)),[])
  assert.ok(files.includes('index.html') && files.includes('src/run/start.mjs') && files.includes('art/cover.svg'))
}))

test('a checkout full of private files still publishes only the game, and old builds do not linger',() => temporary(folder => {
  plant(folder)
  const out = join(folder,'dist')
  mkdirSync(out)
  writeFileSync(join(out,'stale.sqlite'),'x')
  publish(folder,out)
  assert.deepEqual(list(out),wanted)
  assert.throws(() => publish(folder,join(folder,'src')),/must be called dist/)
}))

test('the upload list starts from nothing and lets back only the build and the functions',() => temporary(folder => {
  plant(folder)
  copyFileSync(join(root,'.vercelignore'),join(folder,'rules'))
  execFileSync('git',['init','-q'],{cwd:folder})
  // Vercel reads these rules the way git does, so git is the judge.
  const sent = execFileSync('git',['ls-files','--others','--exclude-from=rules'],{cwd:folder,encoding:'utf8'}).trim().split('\n')
  const needed = [...wanted,'api/[route].mjs','server/api.mjs','tools/publish.mjs','vercel.json']
  for (const path of needed) assert.ok(sent.includes(path),path)
  // The few harmless leftovers inside src and art are uploaded for the build, which then drops them.
  for (const path of sent.filter(p => !needed.includes(p))) assert.match(path,/^(?:src|art)\/[\w/-]+\.(?:md|mjs|txt)$/,path)
}))

test('the host publishes the built folder and orders live outside the checkout',() => {
  const host = JSON.parse(readFileSync(join(root,'vercel.json'),'utf8'))
  assert.deepEqual([host.outputDirectory,host.buildCommand],['dist','node tools/publish.mjs'])
  for (const env of [{},{LOCALAPPDATA:join(tmpdir(),'Local')},{XDG_STATE_HOME:join(tmpdir(),'state')}])
    assert.ok(!dataFile(env).toLowerCase().startsWith(root.toLowerCase()),dataFile(env))
  assert.equal(dataFile({NP_DATA_FILE:'/srv/shop.sqlite'}),'/srv/shop.sqlite')
})
