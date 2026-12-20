// Vector maths for the frame loop. Results come from a ring of arrays made at
// start-up, so ninety people can be posed without creating garbage. A result
// stays valid for a few hundred further calls; copy it to keep it.
const V = Array.from({length: 1024}, () => [.5, .5, .5]), M = Array.from({length: 512}, () => [.5, .5, .5, .5, .5, .5, .5, .5, .5])
let v = 0, m = 0
export const vec = (x, y, z) => { const o = V[v = (v + 1) & 1023]; o[0] = x; o[1] = y; o[2] = z; return o }
const mat = () => M[m = (m + 1) & 511]

export const add = (a, b, k = 1) => vec(a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k)
export const sub = (a, b) => vec(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export const mul = (a, k) => vec(a[0] * k, a[1] * k, a[2] * k)
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const cross = (a, b) => vec(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])
export const len = a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])
export const unit = a => { const l = 1 / (Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1); return vec(a[0] * l, a[1] * l, a[2] * l) }
export const set3 = (o, a) => { o[0] = a[0]; o[1] = a[1]; o[2] = a[2]; return o }
export const set9 = (o, a) => { for (let i = 0; i < 9; i++) o[i] = a[i]; return o }

// Rotations are column triples: x y z.
export const I = [1.0, 0, 0, 0, 1.0, 0, 0, 0, 1.0]
export const basis = (x, y, z) => { const o = mat(); o[0] = x[0]; o[1] = x[1]; o[2] = x[2]; o[3] = y[0]; o[4] = y[1]; o[5] = y[2]; o[6] = z[0]; o[7] = z[1]; o[8] = z[2]; return o }
export function frame(axis, front) {            // y along the axis, z near front
  const y = unit(axis)
  let x = cross(y, front)
  if (len(x) < 1e-5) x = cross(y, vec(.01, .02, 1))
  x = unit(x)
  return basis(x, y, cross(x, y))
}
export function rot(p, y, r) {                  // pitch, yaw, roll as Y * X * Z
  const o = mat(), a = Math.cos(p), b = Math.sin(p), c = Math.cos(y), d = Math.sin(y), e = Math.cos(r), f = Math.sin(r)
  o[0] = c * e + d * b * f; o[1] = a * f; o[2] = -d * e + c * b * f
  o[3] = -c * f + d * b * e; o[4] = a * e; o[5] = d * f + c * b * e
  o[6] = d * a; o[7] = -b; o[8] = c * a
  return o
}
export function times(A, B) {
  const o = mat()
  for (let i = 0; i < 9; i += 3) {
    const x = B[i], y = B[i + 1], z = B[i + 2]
    o[i] = A[0] * x + A[3] * y + A[6] * z; o[i + 1] = A[1] * x + A[4] * y + A[7] * z; o[i + 2] = A[2] * x + A[5] * y + A[8] * z
  }
  return o
}
export const flip = A => { const o = mat(); o[0] = A[0]; o[1] = A[3]; o[2] = A[6]; o[3] = A[1]; o[4] = A[4]; o[5] = A[7]; o[6] = A[2]; o[7] = A[5]; o[8] = A[8]; return o }
export const turn = (A, b) => vec(A[0] * b[0] + A[3] * b[1] + A[6] * b[2], A[1] * b[0] + A[4] * b[1] + A[7] * b[2], A[2] * b[0] + A[5] * b[1] + A[8] * b[2])
export const turn3 = (A, x, y, z) => vec(A[0] * x + A[3] * y + A[6] * z, A[1] * x + A[4] * y + A[7] * z, A[2] * x + A[5] * y + A[8] * z)
export function arc(a, b) {                     // shortest turn from a to b
  const o = mat(), x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0], c = dot(a, b), k = 1 / (1 + Math.max(c, -.98))
  o[0] = x * x * k + c; o[1] = x * y * k + z; o[2] = x * z * k - y; o[3] = x * y * k - z; o[4] = y * y * k + c; o[5] = y * z * k + x; o[6] = x * z * k + y; o[7] = y * z * k - x; o[8] = z * z * k + c
  return o
}
export function about(x, y, z, a) {             // turn by an angle about a unit axis
  const o = mat(), c = Math.cos(a), s = Math.sin(a), t = 1 - c
  o[0] = t * x * x + c; o[1] = t * x * y + s * z; o[2] = t * x * z - s * y; o[3] = t * x * y - s * z; o[4] = t * y * y + c; o[5] = t * y * z + s * x; o[6] = t * x * z + s * y; o[7] = t * y * z - s * x; o[8] = t * z * z + c
  return o
}
export function blendTurn(A, B, w) {            // between two rotations, kept square
  const x = unit(vec(A[0] + (B[0] - A[0]) * w, A[1] + (B[1] - A[1]) * w, A[2] + (B[2] - A[2]) * w))
  const q = vec(A[3] + (B[3] - A[3]) * w, A[4] + (B[4] - A[4]) * w, A[5] + (B[5] - A[5]) * w), y = unit(add(q, x, -dot(x, q)))
  return basis(x, y, cross(x, y))
}
export const blend3 = (a, b, w) => vec(a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w)
export const keep = a => Array.from(a)
