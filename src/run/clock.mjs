// The one beat everything follows: judging, light, steps and camera. It is the
// beat the player hears. When a browser refuses to make sound, or a speaker
// drops out, the same count goes on silently and picks the music up again.
const RATE=112/60

export function createBeat(sound=()=>null) {
  let beat=0, heard=NaN, quiet=0, held=false
  return {
    get now() { return beat },
    get silent() { return quiet>.25 },
    // A paused street holds its breath, and so does the count.
    hold(on) { held=on; quiet=0; heard=NaN },
    read(dt) {
      if(held) return beat
      const live=sound()?.beat?.()
      if(Number.isFinite(live)&&live!==heard) { quiet=0; heard=live; return beat=live }
      quiet+=dt
      return beat+=dt*RATE
    }
  }
}
