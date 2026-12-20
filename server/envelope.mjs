// Songs and links are stored locked. The key is the secret the visitor holds, never the database.
import {createCipheriv,createDecipheriv,createHash,hkdfSync,randomBytes} from 'node:crypto'

export const digest = (label,value) => createHash('sha256').update('night-parade/'+label+'/v1/'+value).digest('hex')
const key = (secret,label) => Buffer.from(hkdfSync('sha256',secret,'night-parade',label,32))

export function seal(secret,label,value) {
  const iv = randomBytes(12), box = createCipheriv('aes-256-gcm',key(secret,label),iv)
  const body = Buffer.concat([box.update(JSON.stringify(value),'utf8'),box.final()])
  return Buffer.concat([iv,box.getAuthTag(),body]).toString('base64url')
}
// Null for a wrong secret or a changed byte.
export function open(secret,label,sealed) {
  try {
    const raw = Buffer.from(sealed,'base64url')
    const box = createDecipheriv('aes-256-gcm',key(secret,label),raw.subarray(0,12))
    box.setAuthTag(raw.subarray(12,28))
    return JSON.parse(Buffer.concat([box.update(raw.subarray(28)),box.final()]).toString('utf8'))
  } catch { return null }
}
