// A small QR encoder: byte mode, error level M, versions 1 to 40. Payment
// requests are drawn here, in the browser, and never sent to an image service.

const ECC=[0,10,16,26,18,24,16,18,22,22,26,30,22,22,24,24,28,28,26,26,26,26,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28,28]
const BLOCKS=[0,1,1,1,2,2,4,4,4,5,5,5,8,9,9,10,10,11,13,14,16,17,17,18,20,21,23,25,26,28,29,31,33,35,37,38,40,43,45,47,49]
const raw=v=>{ let n=(16*v+128)*v+64; if(v>1) { const a=Math.floor(v/7)+2; n-=(25*a-10)*a-55; if(v>6) n-=36 } return n }
const capacity=v=>Math.floor(raw(v)/8)-ECC[v]*BLOCKS[v]

function times(x,y) { let z=0; for(let i=7;i>=0;i--) { z=z<<1^(z>>>7)*0x11d; z^=(y>>>i&1)*x } return z }
function divisor(n) {
  const r=Array(n).fill(0); r[n-1]=1
  let root=1
  for(let i=0;i<n;i++) { for(let j=0;j<n;j++) { r[j]=times(r[j],root); if(j+1<n) r[j]^=r[j+1] } root=times(root,2) }
  return r
}
function remainder(data,div) {
  const r=Array(div.length).fill(0)
  for(const b of data) { const f=b^r.shift(); r.push(0); div.forEach((c,i)=>{ r[i]^=times(c,f) }) }
  return r
}
function aligns(v) {
  if(v===1) return []
  const n=Math.floor(v/7)+2, step=v===32?26:Math.ceil((v*4+4)/(n*2-2))*2, list=[6]
  for(let p=v*4+10;list.length<n;p-=step) list.splice(1,0,p)
  return list
}

export function encode(text) {
  const bytes=[...new TextEncoder().encode(text)]
  let v=1
  while(v<=40&&4+(v<10?8:16)+bytes.length*8>capacity(v)*8) v++
  if(v>40) throw new Error('Too long for a QR code')
  const bits=[], put=(value,n)=>{ for(let i=n-1;i>=0;i--) bits.push(value>>>i&1) }
  put(4,4); put(bytes.length,v<10?8:16); for(const b of bytes) put(b,8)
  const room=capacity(v)*8
  put(0,Math.min(4,room-bits.length)); put(0,(8-bits.length%8)%8)
  for(let pad=0xec;bits.length<room;pad^=0xec^0x11) put(pad,8)
  const data=[]; for(let i=0;i<bits.length;i+=8) data.push(bits.slice(i,i+8).reduce((n,b)=>n<<1|b,0))

  // Split into blocks, add the correction bytes and interleave
  const blocks=BLOCKS[v], ecc=ECC[v], total=Math.floor(raw(v)/8), short=blocks-total%blocks, len=Math.floor(total/blocks), div=divisor(ecc), all=[]
  for(let i=0,k=0;i<blocks;i++) {
    const part=data.slice(k,k+len-ecc+(i<short?0:1)); k+=part.length
    const fix=remainder(part,div); if(i<short) part.push(0)
    all.push(part.concat(fix))
  }
  const out=[]
  for(let i=0;i<all[0].length;i++) all.forEach((b,j)=>{ if(i!==len-ecc||j>=short) out.push(b[i]) })

  const size=v*4+17, grid=Array.from({length:size},()=>Array(size).fill(false)), fixed=Array.from({length:size},()=>Array(size).fill(false))
  const set=(x,y,on)=>{ grid[y][x]=on; fixed[y][x]=true }
  for(let i=0;i<size;i++) { set(6,i,i%2===0); set(i,6,i%2===0) }
  const finder=(x,y)=>{ for(let dy=-4;dy<=4;dy++) for(let dx=-4;dx<=4;dx++) { const d=Math.max(Math.abs(dx),Math.abs(dy)), u=x+dx, w=y+dy; if(u>=0&&u<size&&w>=0&&w<size) set(u,w,d!==2&&d!==4) } }
  finder(3,3); finder(size-4,3); finder(3,size-4)
  const pos=aligns(v), n=pos.length
  for(let i=0;i<n;i++) for(let j=0;j<n;j++) if(!(i===0&&j===0||i===0&&j===n-1||i===n-1&&j===0)) for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++) set(pos[i]+dx,pos[j]+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)
  function format(mask) {
    let rem=mask; for(let i=0;i<10;i++) rem=rem<<1^(rem>>>9)*0x537
    const b=(mask<<10|rem)^0x5412, bit=i=>(b>>>i&1)!==0 // level M is 00
    for(let i=0;i<=5;i++) set(8,i,bit(i))
    set(8,7,bit(6)); set(8,8,bit(7)); set(7,8,bit(8))
    for(let i=9;i<15;i++) set(14-i,8,bit(i))
    for(let i=0;i<8;i++) set(size-1-i,8,bit(i))
    for(let i=8;i<15;i++) set(8,size-15+i,bit(i))
    set(8,size-8,true)
  }
  format(0)
  if(v>6) { let rem=v; for(let i=0;i<12;i++) rem=rem<<1^(rem>>>11)*0x1f25; const b=v<<12|rem; for(let i=0;i<18;i++) { const on=(b>>>i&1)!==0, a=size-11+i%3, c=Math.floor(i/3); set(a,c,on); set(c,a,on) } }
  let i=0
  for(let right=size-1;right>=1;right-=2) {
    if(right===6) right=5
    for(let k=0;k<size;k++) for(let j=0;j<2;j++) {
      const x=right-j, y=(right+1&2)===0?size-1-k:k
      if(!fixed[y][x]&&i<out.length*8) { grid[y][x]=(out[i>>>3]>>>7-(i&7)&1)!==0; i++ }
    }
  }
  const masks=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>(Math.floor(x/3)+Math.floor(y/2))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2]
  const flip=m=>{ for(let y=0;y<size;y++) for(let x=0;x<size;x++) if(!fixed[y][x]&&masks[m](x,y)===0) grid[y][x]=!grid[y][x] }
  let best=0, low=Infinity
  for(let m=0;m<8;m++) { flip(m); format(m); const p=penalty(grid); if(p<low) { low=p; best=m } flip(m) }
  flip(best); format(best)
  return grid
}
function penalty(g) {
  const n=g.length; let sum=0, dark=0
  const line=get=>{
    let run=0, last=null, text=''
    for(let i=0;i<n;i++) { const c=get(i); text+=c?1:0; if(c===last) { run++; if(run===5) sum+=3; else if(run>5) sum++ } else { last=c; run=1 } }
    for(let at=-1;(at=text.indexOf('1011101',at+1))>=0;) { const a=text.slice(Math.max(0,at-4),at), b=text.slice(at+7,at+11); if(/^0*$/.test(a)||/^0*$/.test(b)) sum+=40 }
  }
  for(let i=0;i<n;i++) { line(j=>g[i][j]); line(j=>g[j][i]) }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) { if(g[y][x]) dark++; if(x&&y&&g[y][x]===g[y-1][x]&&g[y][x]===g[y][x-1]&&g[y][x]===g[y-1][x-1]) sum+=3 }
  return sum+Math.floor(Math.abs(dark*20-n*n*10)/(n*n))*10
}
// One SVG path with the quiet zone included.
export function qrPath(text,quiet=4) {
  const g=encode(text); let d=''
  g.forEach((row,y)=>{ for(let x=0;x<row.length;x++) if(row[x]) { let w=1; while(row[x+w]) w++; d+=`M${x+quiet} ${y+quiet}h${w}v1h-${w}z`; x+=w } })
  return {d,size:g.length+quiet*2}
}
