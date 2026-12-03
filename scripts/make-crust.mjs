// Bake a tileable spherical material field. Only Node built-ins are required.
// Red is elevation/relief, green stores fault heat, blue is fine lithology.
import { deflateSync } from 'node:zlib'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

function hash(x, y, z) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}
const lerp = (a,b,t) => a+(b-a)*t
const smooth = t => t*t*(3-2*t)
function noise(x,y,z) {
  const a=Math.floor(x), b=Math.floor(y), c=Math.floor(z)
  const u=smooth(x-a), v=smooth(y-b), w=smooth(z-c)
  function plane(k) {
    return lerp(lerp(hash(a,b,k),hash(a+1,b,k),u),lerp(hash(a,b+1,k),hash(a+1,b+1,k),u),v)
  }
  return lerp(plane(c),plane(c+1),w)
}
function field(x,y,z,scale,octaves) {
  let sum=0, amplitude=.5
  for(let i=0;i<octaves;i++) {
    sum += amplitude*noise(x*scale+13.62,y*scale-7.41,z*scale+32.16)
    scale*=2.07; amplitude*=.5
  }
  return sum
}
function craters(x,y,z,scale) {
  const u=x*scale, v=y*scale, w=z*scale
  const a=Math.floor(u), b=Math.floor(v), c=Math.floor(w)
  let relief=0
  for(let i=a-1;i<=a+1;i++) for(let j=b-1;j<=b+1;j++) for(let k=c-1;k<=c+1;k++){
    const r=hash(i,j,k+88)*.37+.08
    const dx=i+hash(i,j,k)-u, dy=j+hash(i+17,j,k)-v, dz=k+hash(i,j+47,k)-w
    const d=(dx*dx+dy*dy+dz*dz)/(r*r)
    if(d<1.6) relief+=.52*Math.exp(-Math.pow((d-.88)/.18,2))-Math.max(0,1-d)
  }
  return relief
}
const width=1536, height=768
const raw=Buffer.alloc((width*3+1)*height)
const byte=v=>Math.max(0,Math.min(255,Math.round(v*255)))
for(let row=0;row<height;row++){
  const lat=Math.PI*((row+.5)/height-.5), cy=Math.cos(lat), y=Math.sin(lat)
  for(let col=0;col<width;col++){
    const lon=2*Math.PI*((col+.5)/width-.5), x=Math.cos(lon)*cy, z=Math.sin(lon)*cy
    const warp=field(x,y,z,3.8,6), fold=field(z+8,x,y,6.1,5)
    const u=x+.21*warp, v=y+.29*fold, w=z+.18*warp
    const land=field(u,v,w,2.7,8), grain=field(w,u,v,41,5)
    const veins=field(u,v,w,5.4,7), fine=field(v,w,u,17,6)
    const fault=Math.abs(veins-.46+.065*(fold-.5))
    const branch=Math.abs(fine-.48)
    const river=Math.exp(-fault*80)*(.57+.43*grain)
    const crack=Math.exp(-branch*170)*Math.exp(-fault*13)*.55
    const rib=1-Math.abs(2*field(u,w,v,20,6)-1)
    const relief=land*.91+.28*(rib-.68)+.22*(grain-.48)+.095*craters(x,y,z,7)+.049*craters(x,y,z,22)
    const i=row*(width*3+1)+1+col*3
    raw[i]=byte(relief);raw[i+1]=byte(river+crack);raw[i+2]=byte(.5+(grain-.48)*1.9+.2*(fold-.5))
  }
}
const crcTable=Array.from({length:256},(_,i)=>{for(let k=0;k<8;k++)i=(i>>>1)^((i&1)?0xedb88320:0);return i>>>0})
function chunk(type,data) {
  const name=Buffer.from(type), len=Buffer.alloc(4), crc=Buffer.alloc(4)
  let sum=0xffffffff
  for(const buf of [name,data])for(const b of buf)sum=(sum>>>8)^crcTable[(sum^b)&255]
  len.writeUInt32BE(data.length);crc.writeUInt32BE((sum^0xffffffff)>>>0)
  return Buffer.concat([len,name,data,crc])
}
const ihdr=Buffer.alloc(13)
ihdr.writeUInt32BE(width);ihdr.writeUInt32BE(height,4);ihdr[8]=8;ihdr[9]=2
const png=Buffer.concat([
  Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0)),
])
// cwebp is needed only when re-authoring the material.
execFileSync('cwebp',['-quiet','-q','94','-m','6','-o',fileURLToPath(new URL('../src/visuals/crust.webp',import.meta.url)),'--','-'],{input:png})
