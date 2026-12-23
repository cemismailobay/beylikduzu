// Node 22.2+ · node tools/beykent-bake.cjs · metres, same quarter-metre deltas as game.js
const fs = require('node:fs'), zlib = require('node:zlib');
const M = require('../map.json');
// One bake canvas avoids seams where buildings and light pools straddle a tile.
const tile=256, N=40*tile, x0=-22*tile, z0=-19*tile;
const grid = new Uint8Array(N*N), pixels = Buffer.alloc(N*N*3);
const decode = a => {
  const points = [];
  let x=0, z=0;
  for(let i=0;i<a.length;i+=2) points.push([ (x+=a[i])/4-x0, (z+=a[i+1])/4-z0 ]);
  return points;
};
const inside = (x,z,b=0) => x>=b && z>=b && x<N-b && z<N-b;
const idx = (x,z) => Math.floor(z)*N+Math.floor(x);
function stamp(x,z,r,channel,power) {
  for(let j=Math.max(0,Math.floor(z-r));j<Math.min(N,z+r);j++)
    for(let i=Math.max(0,Math.floor(x-r));i<Math.min(N,x+r);i++){
      const d=((i+.5-x)**2+(j+.5-z)**2)/(r*r);
      if(d>=1) continue;
      const k=3*(j*N+i)+channel;
      pixels[k]=Math.max(pixels[k],Math.round(power*(1-d)**3/(1+2*d)));
    }
}
// Scan-convert building footprints. Blue = contact occlusion, green = warm bounce near facades.
let buildings=0;
for(const b of M.b){
  const p=decode(b[3]);
  if(!p.every(([x,z])=>inside(x,z,8))) throw Error('Bina ışık alanı dışında');
  buildings++;
  const ys=p.map(v=>v[1]);
  for(let j=Math.max(0,Math.floor(Math.min(...ys)));j<Math.min(N,Math.max(...ys));j++){
    const y=j+.5, crossings=[];
    for(let i=0;i<p.length;i++){
      const [x,z]=p[i], [u,v]=p[(i+1)%p.length];
      if((z>y)!=(v>y)) crossings.push(x+(y-z)*(u-x)/(v-z));
    }
    crossings.sort((a,b)=>a-b);
    for(let k=0;k+1<crossings.length;k+=2)
      for(let i=Math.max(0,Math.ceil(crossings[k]-.5));i<Math.min(N,crossings[k+1]-.5);i++) grid[j*N+i]=1;
  }
  for(let i=0;i<p.length;i++){
    const [x,z]=p[i], [u,v]=p[(i+1)%p.length], L=Math.hypot(u-x,v-z);
    for(let d=0;d<L;d+=.65) stamp(x+(u-x)*d/L,z+(v-z)*d/L,3.8,2,235);
    for(let d=2;d<L;d+=5) stamp(x+(u-x)*d/L,z+(v-z)*d/L,7.5,1,85+(i*71+buildings*31+d*47)%165);
  }
}
// New fixtures on local streets only. Larger roads already have game-managed, destructible poles.
// Keep the original pilot order on Beykent streets. A spatial index keeps the
// minimum distance check local even when generating thousands of lamps.
const mask=M.mask, land=new Uint8Array(mask.w*mask.h);
for(let i=0,p=0;i<mask.rle.length;i+=2){
  land.fill(mask.rle[i],p,p+mask.rle[i+1]);p+=mask.rle[i+1];
}
function playable(x,z){
  const i=Math.floor((x+x0-mask.x0)/mask.c),j=Math.floor((z+z0-mask.z0)/mask.c);
  return i>=0&&j>=0&&i<mask.w&&j<mask.h&&land[j*mask.w+i]===0;
}
// Reject posts in junctions, even where a different road cuts the sidewalk.
const roadCells=new Map();
const widths={motorway:24,trunk:26,primary:14,secondary:11,tertiary:9,minor:7,service:4.5,busway:7};
const oneWay={motorway:12,trunk:12,primary:8,secondary:7,tertiary:6.5,minor:4.5,service:3.6,busway:4};
for(const [cls,width] of Object.entries(widths)) for(const [flags,delta] of M.r[cls]||[]){
  const p=decode(delta),hw=(flags&6?oneWay[cls]:width)/2+.15;
  for(let i=1;i<p.length;i++){
    const [x,z]=p[i-1],[u,v]=p[i],dx=u-x,dz=v-z;
    if(!dx&&!dz) continue;
    const seg={x,z,dx,dz,inv:1/(dx*dx+dz*dz),r2:hw*hw};
    for(let a=(Math.min(x,u)-hw)>>5;a<=(Math.max(x,u)+hw)>>5;a++)
      for(let b=(Math.min(z,v)-hw)>>5;b<=(Math.max(z,v)+hw)>>5;b++){
        const id=a*1024+b;
        if(!roadCells.has(id)) roadCells.set(id,[]);
        roadCells.get(id).push(seg);
      }
  }
}
function inLane(x,z){
  for(const s of roadCells.get((x>>5)*1024+(z>>5))||[]){
    const a=x-s.x,b=z-s.z,t=Math.max(0,Math.min(1,(a*s.dx+b*s.dz)*s.inv));
    if((a-t*s.dx)**2+(b-t*s.dz)**2<s.r2) return true;
  }
  return false;
}
const lamps=[], buckets=new Map();
function nearby(a,b){
  const key=(a>>5)*1024+(b>>5);
  for(let u=-1;u<=1;u++) for(let v=-1;v<=1;v++){
    const list=buckets.get(key+1024*u+v);
    if(list?.some(([x,z])=>(x-a)**2+(z-b)**2<19**2)) return true;
  }
  if(!buckets.has(key)) buckets.set(key,[]);
  buckets.get(key).push([a,b]);
  return false;
}
for(const pilot of [true,false])
for(const cls of ['tertiary','minor']){
  for(const [flags,delta] of M.r[cls]){
    if(flags&9) continue;
    const p=decode(delta), off=(cls==='minor'?(flags&6?2.25:3.5):(flags&6?3.25:4.5))+.55;
    let d=11;
    for(let i=1;i<p.length;i++){
      const [x,z]=p[i-1], [u,v]=p[i], L=Math.hypot(u-x,v-z);
      for(;d<L;d+=29){
        const cx=x+(u-x)*d/L, cz=z+(v-z)*d/L;
        if(!inside(cx,cz,32)) throw Error('Yol ışık alanı dışında');
        const inPilot=cx+x0>=-1188&&cx+x0<-228&&cz+z0>=-2788&&cz+z0<-1828;
        if(inPilot!==pilot||grid[idx(cx,cz)]) continue;
        for(let sign of [1,-1]){
          if(lamps.length%2) sign=-sign;
          const dx=sign*(v-z)/L, dz=-sign*(u-x)/L;
          const a=cx-dx*off, b=cz-dz*off;
          if(!playable(a,b)||inLane(a,b)||grid[idx(a,b)]||grid[idx(a-dx,b-dz)]||nearby(a,b)) continue;
          lamps.push([a+x0,b+z0,Math.atan2(dx,dz)].map(v=>+v.toFixed(4)));
          // Red = LED pool, attenuate with distance, stop at walls.
          const sx=a+dx*1.65, sz=b+dz*1.65;
          for(let j=Math.floor(sz)-14;j<=sz+14;j++) for(let k=Math.floor(sx)-14;k<=sx+14;k++){
            const ux=k+.5-sx, uz=j+.5-sz, r=Math.hypot(ux,uz);
            if(r>14) continue;
            let t=1;
            while(t<r&&!grid[idx(sx+ux*t/r,sz+uz*t/r)]) t+=.65;
            if(t<r) continue;
            const at=3*(j*N+k);
            pixels[at]=Math.min(255,pixels[at]+Math.round(250*(1-r*r/196)**2/(1+.065*r*r)));
          }
          break;
        }
      }
      d-=L;
    }
  }
}
function chunk(tag,data) {
  const buf=Buffer.alloc(data.length+12);
  buf.writeUInt32BE(data.length);buf.write(tag,4);data.copy(buf,8);
  buf.writeUInt32BE(zlib.crc32(buf.subarray(4,-4)),buf.length-4);
  return buf;
}
const out=require('node:path').resolve(__dirname,'../assets/beykent');
fs.mkdirSync(out+'/tiles',{recursive:true});
const head=Buffer.alloc(13);
head.writeUInt32BE(tile);head.writeUInt32BE(tile,4);head[8]=8;head[9]=2;
const stride=tile*3+1, raw=Buffer.alloc(stride*tile);
const tiles={};
let bytes=0;
for(let z=0;z<N;z+=tile) for(let x=0;x<N;x+=tile){
  let any=0;
  for(let j=0;j<tile;j++) {
    const offset=3*((z+j)*N+x), dst=j*stride+1;
    for(let i=0;i<tile*3;i++){
      const value=pixels[offset+i]&252;
      any|=value;
      raw[dst+i]=value;
    }
  }
  if(!any) continue;
  const id=(x+x0)/tile+'_'+(z+z0)/tile;
  const png=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',zlib.deflateSync(raw,{level:7})),chunk('IEND',Buffer.alloc(0))]);
  fs.writeFileSync(out+'/tiles/'+id+'.png',png);
  tiles[id]=[];
  bytes+=png.length;
}
for(const lamp of lamps){
  const id=Math.floor(lamp[0]/tile)+'_'+Math.floor(lamp[1]/tile);
  tiles[id].push(lamp);
}
fs.writeFileSync(out+'/layout.json',JSON.stringify({tile,tiles}));
console.log({buildings,fixtures:lamps.length,tiles:Object.keys(tiles).length,bytes});
