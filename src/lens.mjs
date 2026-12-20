// Bellwater uses projected ground coordinates. Keep z vertical while looking
// along the street. The off-centre horizon leaves room for the foreground.
function ramp(low, high, value) {
  const t = Math.min(1, Math.max(0, (value-low)/(high-low)))
  return t*t*t*(t*(t*6-15)+10)
}

function market(x,y) {
  return ramp(710,960,y) * (1-ramp(1190,1520,y)) *
    ramp(-535,-260,x) * (1-ramp(450,685,x))
}

export function createLens() {
  function update({lead,w,h,reduced=false,yaw=0}) {
    w = Math.max(1,w)
    h = Math.max(1,h)
    const cos = Math.cos(yaw), sin = Math.sin(yaw)
    const forward = {x:sin,y:-cos}
    const right = {x:cos,y:sin}
    const near = 18, far = 2500
    const horizon = .30*h

    // Zoom follows position, never a clock or the gait. A stopped player
    // gets a still view and reversing down the lane retraces the same shot.
    const open = reduced ? 1 : market(lead.x,lead.y)
    const focal = h * Math.max(.445,Math.min(.98,.34+.304*w/h)) * (1-.14*open)
    const scale = h * (.221-.027*open) / 78
    const distance = focal/scale
    const height = (.72*h-horizon)/scale
    const x = lead.x - distance*sin
    const y = lead.y + distance*cos

    // Keep each projection bound to its own frame. Some painters retain a
    // frame while collecting depth-sorted draws. Cull on d before drawing.
    function project(u,v,z=0) {
      const dx = u-x, dy = v-y
      const d = dx*sin - dy*cos
      const k = focal/Math.max(near,d)
      return {x:w*.5+(dx*cos+dy*sin)*k,y:horizon+(height-z)*k,k,d}
    }
    return {w,h,yaw,x,y,height,horizon,focal,near,far,forward,right,project}
  }
  return {update}
}
