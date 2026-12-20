// The rehearsal reads the current street and band. No timers force a turn,
// and no hint can recruit a performer or change a crossing.
const paper = '#ffe9b1', mint = '#72e0c0', amber = '#ffb43f', ink = '#101629'
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

function direction(x, y, toX, toY) {
  if (Math.abs(toX-x) > Math.abs(toY-y)) return toX < x ? 'left' : 'right'
  return toY < y ? 'up' : 'down'
}

function cue(g, bassAge, touch) {
  const {x,y} = g.lead
  const kai = g.players.find(a => a.kind === 'bass')
  const band = kai?.joined ? 'Kai' : 'Mara'
  const need = g.gig.required
  const line = (voice, words, move, tx, ty, sign) => ({voice, words, move, tx, ty, sign})
  if (g.lead.arrived) {
    return line(band, 'The stage is ours.', 'Watch the crowd come in')
  }
  if (y <= 510) {
    const side = x > 0 ? 'left' : 'right'
    if (Math.abs(x) > 180) {
      return line('Mara', 'There’s the Moon Shell!', 'Turn ' + side + ' toward the stage', 0, y, 'shell')
    }
    return line('Mara', 'Let’s give them a show.', 'Walk up into the gold outline', x, 155, 'shell')
  }
  if (y < 830) {
    if (x < 0) {
      if (g.bridge?.load > .65) return line(band, 'The planks are giving way!', 'Get off the bridge', x, y>675 ? 915 : 465)
      return line(band, 'This bridge can buckle.', 'Keep going up to the far bank', x, 465)
    }
    return line(band, 'Room for everyone here.', 'Cross the quay, then turn left', x, 465, 'shell')
  }

  const alley = x < -155 || x > 155
  // Side streets reconnect with the lane only at the market and cross street.
  if (alley && y > 1130 && y < 1410) {
    const up = band === 'Kai' || y < 1240
    return line('Mara', 'We’re in a side street.', up ? 'Go up to the market' : 'Go down to the crossroads', x, up ? 1030 : 1480)
  }
  if (!kai?.joined && kai && y > 970) {
    if (Math.abs(x)>90 && (y<=1130 || y>=1410)) {
      const side = x > 0 ? 'left' : 'right'
      return line('Mara', 'Kai’s on the middle street.', 'Go ' + side + ' to the middle', 0, y)
    }
    const way = direction(x,y,kai.x,kai.y)
    const move = !g.clock || (way==='up' && y>1520)
      ? touch ? 'Drag up and hold to reach Kai' : 'Hold ↑ or W, or drag up to Kai'
      : 'Walk ' + way + ' to Kai'
    return line('Mara', 'I’m on drums. Let’s find a bass.', move, kai.x, kai.y)
  }
  if (y > 1120) {
    if (alley) return line(band, 'Back to the band.', 'Turn ' + (x>0 ? 'left' : 'right') + ' at the crossroads', 0, y)
    if (bassAge < 3.5) {
      return line('Kai', 'Hear my bass? We need ' + need + ' on stage.', 'Go up. Walk close to listeners', x, 990)
    }
    return line(band, 'We need ' + need + ' listeners on stage.', 'Go up and play close to people', x, 990)
  }
  if (x >= 320 && x <= 560) {
    return line(band, 'This quay can carry us all.', 'Go up Lantern Quay', x, 685, 'quay')
  }
  if (x > 560) {
    return line(band, 'We passed our turn.', 'Go left to Lantern Quay', 440, y, 'quay')
  }
  if (g.count < need) {
    const next = closestListener(g)
    if (next) return line(band, 'We need ' + need + ' listeners on stage.', 'Play near the marked listener', next.x, next.y, 'listener')
  }
  const message = x < -170 ? 'A crowd can break this bridge.' : 'Copper Bridge can buckle under us.'
  return line(band, message, 'Go right to the safer quay', 440, y, 'fork')
}

function closestListener(g) {
  const {x,y} = g.lead
  let best, d = Infinity
  for (const a of g.followers) {
    if (a.joined || a.y<845 || a.y>1120) continue
    const distance = (x-a.x)**2 + (y-a.y)**2
    if (distance < d) { best = a; d = distance }
  }
  return best
}

// The shape echoes the two painted strokes on Wick Lane. Keep it near
// Mara's feet so a distant or offscreen goal still has a visible bearing.
function trail(c, x, y, tx, ty, pulse) {
  const distance = Math.hypot(tx-x,ty-y)
  if (distance < 36) return
  c.save()
  c.translate(x,y)
  c.rotate(Math.atan2(ty-y,tx-x))
  const offset = Math.min(distance-12, 55) + pulse*3
  c.lineJoin = 'round'
  for (let i=0; i<2; i++) {
    const u = offset - i*15
    if (u < 25) break
    c.fillStyle = i ? mint : paper
    c.strokeStyle = ink
    c.lineWidth = 2.5
    c.beginPath()
    c.moveTo(u-8,-10); c.lineTo(u+6,0); c.lineTo(u-8,10)
    c.lineTo(u-5,0); c.closePath()
    c.stroke(); c.fill()
  }
  c.restore()
}

function sign(c,w,h,x,y,text,color) {
  const size = w<620 ? 15 : 19
  c.font = '800 '+size+'px Barlow, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const r = Math.ceil(c.measureText(text).width/2)+11
  if (x < -r || x>w+r || y>h-115) return
  const u = Math.round(clamp(x,r+6,w-r-6)), v = Math.round(Math.max(99,y))
  c.fillStyle = ink
  c.beginPath()
  c.moveTo(u-r,v-size*.82); c.lineTo(u+r,v-size*.82)
  c.lineTo(u+r-2,v+size*.82); c.lineTo(u+6,v+size*.82)
  c.lineTo(u,v+size*.82+6); c.lineTo(u-6,v+size*.82)
  c.lineTo(u-r-2,v+size*.82); c.closePath(); c.fill()
  c.fillStyle = color
  c.fillText(text,u,v)
}

export function createLesson(onSkip) {
  const walk = document.getElementById('walk')
  const touch = window.matchMedia('(pointer:coarse)').matches
  const strip = document.createElement('div')
  strip.className = 'lesson'
  strip.innerHTML = `
    <div class="lesson-note" role="status" aria-atomic="true">
      <b class="lesson-voice"></b>
      <span class="lesson-words"></span>
      <strong class="lesson-move"></strong>
    </div>
    <button type="button" aria-label="Skip lesson">Skip <span aria-hidden="true">»</span></button>`
  const note = strip.firstElementChild
  const [voice, words, move] = note.children
  const skip = strip.lastElementChild
  skip.addEventListener('click',onSkip,{once:true})
  walk.classList.add('learning')
  walk.append(strip)
  let current, lead, bassAge, bass, destroyed = false

  function update(g,dt,beat) {
    if (destroyed) return
    strip.hidden = g.phase==='finale' || g.bridge?.state==='breaking' || g.bridge?.state==='lost'
    if (strip.hidden) { current = null; return }
    lead = g.lead
    bass = g.players.find(a=>a.kind==='bass')
    if (bass?.joined) bassAge = bassAge == null ? 0 : bassAge+dt
    const next = cue(g,bassAge,touch)
    if (current?.voice !== next.voice) {
      voice.textContent = next.voice
      strip.dataset.voice = next.voice
    }
    if (current?.words !== next.words) words.textContent = next.words
    if (current?.move !== next.move) move.textContent = next.move
    current = next
  }

  function paint(c,{w,h,sx,sy,beat,reduced}) {
    if (!current || destroyed) return
    c.save()
    const pulse = reduced ? 0 : (1-beat%1)**2
    const {tx,ty,sign:marker} = current
    if (marker==='fork' || marker==='quay') {
      // As Mara steps onto a crossing, leave room above her plume.
      const signY = Math.min(sy(714),sy(lead.y-100)-36)
      if (marker==='fork' && lead.x < 185) sign(c,w,h,sx(-235),signY,'Copper · risk',amber)
      if (marker==='fork' || lead.x>560 || signY<sy(lead.y-100)-94) {
        sign(c,w,h,Math.min(w,sx(440)),signY,'Quay · safe',mint)
      }
    }
    if (marker==='shell') {
      const x = sx(0)
      sign(c,w,h,clamp(x,0,w),sy(60),(x<0?'← ':'')+'Moon Shell'+(x>w?' →':''),paper)
    }
    if (marker==='listener' || bassAge<2.6) {
      const u = marker==='listener' ? sx(tx) : sx(bass.x)
      const v = marker==='listener' ? sy(ty) : sy(bass.y)
      c.beginPath()
      c.ellipse(u,v,21+7*pulse,7+3*pulse,0,0,Math.PI*2)
      c.strokeStyle=mint; c.lineWidth=2; c.stroke()
    }
    if (tx != null) {
      const z = sx(1)-sx(0)
      const up = ty<lead.y-30
      const start = up ? 100*z+12 : 8*z
      if (!up || sy(ty) < sy(lead.y)-start) {
        trail(c,sx(lead.x),sy(lead.y)-start,sx(tx),sy(ty)-8*z,pulse)
      }
    }
    c.restore()
  }

  function destroy() {
    if (destroyed) return
    destroyed = true
    skip.removeEventListener('click',onSkip)
    strip.remove()
    walk.classList.remove('learning')
  }
  return {update,paint,destroy}
}
