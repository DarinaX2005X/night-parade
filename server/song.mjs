// What a serenade is allowed to be. Pure functions: no network, no storage, no model.
// A song always plays, stays inside the sender's meaning and carries nobody's contact details.

export const moods = ['tender','bright','wild']
export const leads = ['brass','keys','bass']
export const gifts = ['petals','boats','stars','lanterns']
export const windows = ['coral','mint','violet']
export const LINE = 42          // longest lyric line, in characters
export const SAID = 120         // longest line a sender may write
const NAME = 24, TITLE = 32

const tidy = value => typeof value === 'string' && value.isWellFormed()
  ? value.normalize('NFKC').replace(/[’‘]/g,"'").replace(/[“”]/g,'"').replace(/\s+/gu,' ').trim() : ''
const words = text => text.toLowerCase().match(/[\p{L}\p{M}']+/gu) ?? []

// Phone numbers, mail, links, handles, street addresses, wallet addresses and key-like strings.
// Dates are fine in a love song, so they are set aside first.
function contact(text) {
  const rest = text.replace(/\b\d{1,2}[./-]\d{1,2}[./-]\d{2,4}\b|\b(?:19|20)\d{2}\b/g,' ')
  return /@|https?:|www\.|\b[\p{L}\d-]+\.(?:com|net|org|io|app|me|co|gg|kz|ru|uk|de|xyz)\b/iu.test(rest) ||
    /(?:\d[\s().-]{0,2}){7}/.test(rest) || /[\p{L}\d_]{25,}/u.test(rest) ||
    /\b\d{1,5}\s+(?:\p{L}+\s+){1,3}(?:street|st|avenue|ave|road|rd|lane|ln|drive|boulevard|blvd|apartment|apt)\b/iu.test(rest) ||
    /\b(?:zcash|bitcoin|telegram|whatsapp|instagram|snapchat)\s*[:#]/iu.test(rest)
}

// Plain threats, insults and obscenities. The model judges tone; this catches what must never depend on it.
function harsh(text) {
  return /\b(?:kill|hurt|stab|shoot|beat|strangle|find)\s+(?:you|u|ya|him|her|them)\b.{0,12}(?:$|\b(?:dead|tonight|soon|down|up|alone)\b)|\b(?:kys|kill yourself|hope you die|you(?:'ll| will) (?:pay|regret|be sorry|die)|watching you|know where you (?:live|sleep))\b|\b(?:fuck\w*|shit\w*|bitch\w*|cunt\w*|whore\w*|slut\w*|bastard\w*|asshole\w*|retard\w*|rape\w*|ugly|worthless|pathetic|disgusting)\b/iu.test(text)
}

// Control characters, direction marks, markup and template braces never belong in a lyric.
const odd = text => /[\p{Cc}\p{Cf}\p{Co}\p{Cn}<>{}[\]\\|`~^*_=#$%]/u.test(text)

const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')

export function readRequest(body) {
  const name = tidy(body?.for), line = tidy(body?.line)
  if (!moods.includes(body?.mood) || !leads.includes(body?.lead)) return {error:'choice'}
  if (!name || name.length > NAME || odd(name) || /\d/.test(name) || !/\p{L}/u.test(name)) return {error:'name'}
  if (line.length < 3 || line.length > SAID || !/\p{L}/u.test(line)) return {error:'line'}
  if (contact(name) || contact(line)) return {error:'contact'}
  if (odd(line)) return {error:'line'}
  if (harsh(name) || harsh(line)) return {error:'unkind'}
  // The name stays here. The composer only ever sees a placeholder.
  // Names that are also everyday words only count when they are written as names.
  const flags = /^(?:may|will|mark|grace|hope|joy|rose|art|bill|jack|dawn|faith|sky|summer|amber|ruby|pat|sue|rob|guy|dear|you|love)$/i.test(name) ? 'gu' : 'giu'
  const masked = line.replace(new RegExp('(?<![\\p{L}\\p{M}])'+escape(name)+'(?![\\p{L}\\p{M}])',flags),'{name}')
  return {request:{for:name,line,masked,mood:body.mood,lead:body.lead}}
}

// Degrees 0 to 9 are A3 C4 D4 F4 G4 A4 C5 D5 F5 G5, the table the player uses.
// The same ten pitches are D minor and F major, so home depends on the mood.
// Five degrees make an octave, which is how a wild leap is folded back into reach.
export const homes = {tender:[3,8],bright:[3,8],wild:[2,7]}
const half = n => Math.round(n * 2) / 2

// Four bars, one per lyric line. Each is a run of degree:length, r for a rest.
function bar(source) {
  const notes = []
  let t = 0
  for (const token of String(source).trim().split(/[\s,]+/).slice(0,16)) {
    const match = /^(r(?=:?\d|:?\.)|\d{1,2}(?=:)):?(\d*\.?\d+)$/i.exec(token)
    if (!match) continue
    const len = Math.min(4,Math.max(.5,half(Number(match[2]))))
    if (t >= 4) break
    if (match[1].toLowerCase() !== 'r') notes.push({at:t,degree:Math.min(9,Number(match[1])),len:Math.min(len,4-t)})
    t += len
  }
  return notes
}
const rhythm = notes => notes.slice(0,3).map(n => n.at).join()

// Repairs what can be repaired without guessing. Returns null when there is no tune to save.
export function repairMelody(source,mood) {
  if (!Array.isArray(source)) return null
  const bars = [0,1,2,3].map(i => bar(source[i] ?? ''))
  if (bars[0].length < 2 || bars.filter(b => b.length < 2).length > 1) return null
  bars.forEach((notes,i) => { if (notes.length < 2) bars[i] = structuredClone(bars[0]) })

  // The hook: the rhythm that opens bar one has to come back. If it does not, bar three
  // starts with bar one's gesture and keeps its own last note.
  if (rhythm(bars[2]) !== rhythm(bars[0]) && rhythm(bars[1]) !== rhythm(bars[0])) {
    const turn = bars[2].at(-1).degree
    bars[2] = structuredClone(bars[0])
    bars[2].at(-1).degree = turn
  }
  // A breath before every next line.
  for (const notes of bars.slice(0,3)) {
    while (notes.length > 2 && notes.at(-1).at > 3) notes.pop()
    const last = notes.at(-1)
    last.at = Math.min(last.at,3)
    notes.at(-2).at = Math.min(notes.at(-2).at,last.at-.5)
    last.len = Math.max(.5,Math.min(last.len,3.5-last.at))
  }
  // The last note comes home by beat fourteen and has time to ring.
  while (bars[3].length > 2 && bars[3].at(-1).at > 2) bars[3].pop()
  const end = bars[3].at(-1)
  end.at = Math.min(Math.max(end.at,1),2)
  bars[3].at(-2).at = Math.min(bars[3].at(-2).at,end.at-.5)
  end.len = 4-end.at

  const notes = bars.flatMap((b,i) => b.map(n => ({...n,at:n.at+i*4})))
  for (let i = 1; i < notes.length; i++) notes[i-1].len = Math.min(notes[i-1].len,notes[i].at-notes[i-1].at)
  // One breath of a whole beat, so the band has a gap to answer in.
  if (!notes.some((n,i) => i && n.at-notes[i-1].at-notes[i-1].len >= 1)) {
    const tail = notes.findLast(n => n.at < 8)
    tail.len = Math.max(.5,Math.min(tail.len,7-tail.at))
    if (notes.find(n => n.at >= 8).at-tail.at-tail.len < 1) notes.splice(notes.indexOf(tail),1)
  }
  for (let i = 1; i < notes.length; i++) {
    const a = notes[i-1], b = notes[i]
    if (b.degree-a.degree > 5) b.degree -= 5
    else if (a.degree-b.degree > 5) b.degree += 5
  }
  const last = notes.at(-1), before = notes.at(-2).degree
  last.degree = homes[mood].filter(d => Math.abs(d-before) <= 5)
    .reduce((a,b) => Math.abs(b-last.degree) < Math.abs(a-last.degree) ? b : a)
  return notes.length >= 8 && notes.length <= 32 ? notes : null
}

// The engine's own contract. Everything that leaves the server passes it, whoever composed it.
export function playable(song) {
  const exact = (o,keys) => o && typeof o === 'object' && Object.keys(o).sort().join() === keys
  if (!exact(song,'for,gift,lead,lines,mood,notes,title,window')) return false
  const text = (s,max) => typeof s === 'string' && s.length > 0 && s.length <= max && !odd(s) && !contact(s) && !harsh(s)
  if (!text(song.title,TITLE) || !text(song.for,NAME) || !Array.isArray(song.lines) || song.lines.length !== 4 ||
      !song.lines.every(l => text(l,LINE)) || !moods.includes(song.mood) || !leads.includes(song.lead) ||
      !gifts.includes(song.gift) || !windows.includes(song.window)) return false
  let end = 0
  return Array.isArray(song.notes) && song.notes.length >= 8 && song.notes.length <= 32 && song.notes.every(n => {
    const fine = exact(n,'at,degree,len') && Number.isInteger(n.at*2) && n.at >= end && n.at <= 15.5 &&
      Number.isInteger(n.degree) && n.degree >= 0 && n.degree <= 9 && Number.isInteger(n.len*2) &&
      n.len >= .5 && n.len <= 4 && n.at+n.len <= 16
    end = n.at+n.len
    return fine
  })
}

// Declarations that change a relationship. A song may only make them if the sender did.
const weighty = [
  [/\bi(?:'m| am)? ?(?:still |always |do |really )?(?:love|adore)[sd]? (?:you|ya|u)\b|\bmy love\b|\bin love\b|\blover\b/i,/\blov|ador|любл|liebe|amo\b|aime/iu],
  [/\bmarry|\bwedding|\bmy (?:wife|husband|bride)\b/i,/marr|wedd|wife|husband|bride|ring/i],
  [/\bsorry\b|\bforgiv|\bapolog|\bmy fault\b/i,/sorry|forgiv|apolog|fault|regret|прост|извин/iu],
  [/\bgoodbye\b|\bfarewell\b|\bthe end of us\b|\bleaving you\b/i,/bye|farewell|leav|going away|gone|miss/i],
  [/\bi promise\b|\bi swear\b|\bi vow\b/i,/promis|swear|vow|word/i],
  [/\bkiss|\byour (?:lips|body|skin)\b|\bin my bed\b|\bsexy\b/i,/kiss|lips|bed/i],
  [/\bmy (?:baby|darling|sweetheart)\b|\bbaby\b/i,/baby|darling|sweetheart/i],
  [/\bi(?:'ll| will) (?:pay|send you|meet you|see you|be there|come)\b/i,/pay|send|meet|see you|be there|come|coming/i],
  [/\b(?:pregnant|cancer|funeral|died|dead|grave)\b/i,/pregnan|baby|cancer|funeral|die|dead|death|grave|lost/i]
]

// The reason a lyric cannot be used, or an empty string. The reason goes back to the composer once.
export function meant(text,{line,for:name}) {
  if (contact(text)) return 'It contains contact details, a link or a long code.'
  if (harsh(text)) return 'It is unkind.'
  for (const [says,needs] of weighty) if (says.test(text) && !needs.test(line)) return 'It declares something the sender never wrote.'
  const known = new Set([...words(line),...words(name)])
  if ((text.match(/\d+/g) ?? []).some(n => !line.includes(n))) return 'It invents a number.'
  // A capital in the middle of a line is a name. Languages that capitalise nouns show it in the sender's own line.
  const inner = s => [...s.matchAll(/(?<=[\p{Ll},] )\p{Lu}[\p{L}']+/gu)].map(m => m[0])
  if (inner(line).filter(w => !words(name).includes(w.toLowerCase())).length < 2 &&
      inner(text).some(w => !known.has(w.toLowerCase()) && !/^(?:I'\w+|Bellwater)$/.test(w))) return 'It invents a name or a place.'
  return ''
}

const refusal = /^(?:unkind|contact|unsafe)$/

// Turns one model answer into a song, a refusal or a reason to ask again.
export function finishSong(text,request) {
  let raw
  try { raw = JSON.parse(text.replace(/^\s*```(?:json)?\s*|\s*```\s*$/g,'')) } catch { return {why:'It was not valid JSON.'} }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {why:'It was not a JSON object.'}
  if (typeof raw.refuse === 'string') return {refused:refusal.test(raw.refuse) ? raw.refuse : 'unkind'}
  const say = value => tidy(value).replace(/\{name\}/gi,request.for).replace(/[,;:\s–—-]+$/u,'')
  if (!Array.isArray(raw.lines) || raw.lines.length !== 4) return {why:'It needs exactly four lines.'}
  const lines = raw.lines.map(say), title = say(raw.title).replace(/[.!]+$/,'')
  if (!title || title.length > TITLE) return {why:`The title must be 1 to ${TITLE} characters.`}
  if (lines.some(l => !l || l.length > LINE)) return {why:'Every line must be 1 to 34 characters.'}
  if ([title,...lines].some(odd)) return {why:'Use letters and ordinary punctuation only.'}
  // Titles Are Written Like This, so capitals in one say nothing about names.
  const reason = [title.toLowerCase(),...lines].map(l => meant(l,request)).find(Boolean) || meant(lines.join(' / '),request)
  if (reason) return {why:reason}
  const notes = repairMelody(raw.bars,request.mood)
  if (!notes) return {why:'The four bars were not readable as degree:length tokens.'}
  const song = {
    title,for:request.for,lines,mood:request.mood,lead:request.lead,notes,
    gift:gifts.includes(raw.gift) ? raw.gift : gifts[request.line.length%4],
    window:windows.includes(raw.window) ? raw.window : windows[request.line.length%3]
  }
  return playable(song) ? {song} : {why:'The finished song did not pass the engine check.'}
}

// Three tunes written by hand, one per mood. They carry the sender's own words, unchanged.
// Used for a free sketch and while the composer is away. Never sold, never called AI.
const handmade = {
  tender:{bars:['5:1 4:.5 3:1.5 r:1','4:1 5:.5 6:1.5 r:1','5:1 6:.5 8:1.5 r:1','6:1 5:.5 4:.5 3:2'],gift:'lanterns',window:'violet'},
  bright:{bars:['3:.5 4:.5 5:1 6:1 r:1','3:.5 4:.5 5:1 4:1 r:1','5:.5 6:.5 8:1 9:1 r:1','8:.5 6:.5 5:.5 6:.5 8:2'],gift:'petals',window:'coral'},
  wild:{bars:['2:.5 2:.5 5:.5 7:1 5:.5 r:1','2:.5 2:.5 5:.5 8:1 7:.5 r:1','5:.5 5:.5 7:.5 9:1 7:.5 r:1','8:.5 7:.5 5:.5 4:.5 2:2'],gift:'stars',window:'mint'}
}
export function sketchSong(request) {
  // Break the sender's words at spaces into as few lines as fit, then let the band fill the rest.
  const said = ['']
  for (const word of request.line.split(' ')) {
    const next = said.at(-1) ? said.at(-1)+' '+word : word
    if (next.length <= LINE) said[said.length-1] = next
    else said.push(word.slice(0,LINE))
  }
  const [first,second,last] = ['There is a band under your window','It came the long way, on foot','Go on, open the shutters']
  const lines = [,[first,second,...said,last],[first,...said,last],[first,...said]][said.length] ?? said.slice(0,4)
  const {bars,gift,window} = handmade[request.mood]
  return {title:'For '+request.for,for:request.for,lines,mood:request.mood,lead:request.lead,
    notes:repairMelody(bars,request.mood),gift,window}
}
