// node --preserve-symlinks-main tools/night-check.cjs
const assert=require('node:assert/strict'), fs=require('node:fs'), zlib=require('node:zlib');
const read=path=>fs.readFileSync(path,'utf8');
const {tiles,tile}=JSON.parse(read('assets/beykent/layout.json'));
const {mask}=JSON.parse(read('map.json'));
const m=new Uint8Array(mask.w*mask.h);
for(let i=0,p=0;i<mask.rle.length;i+=2){
  m.fill(mask.rle[i],p,p+mask.rle[i+1]);p+=mask.rle[i+1];
}
let total=0;
for(const [id,list] of Object.entries(tiles)){
  const png=fs.readFileSync('assets/beykent/tiles/'+id+'.png');
  assert.equal(png.readUInt32BE(16),tile);
  assert.equal(png.readUInt32BE(20),tile);
  const raw=zlib.inflateSync(png.subarray(41,41+png.readUInt32BE(33)));
  assert.equal(raw.length,tile*(3*tile+1));
  for(const [x,z,a] of list){
    const i=Math.floor((x-mask.x0)/mask.c),j=Math.floor((z-mask.z0)/mask.c);
    assert(i>=0&&i<mask.w&&j>=0&&j<mask.h&&m[j*mask.w+i]===0);
    assert.equal(id,Math.floor(x/tile)+'_'+Math.floor(z/tile));
    assert(Number.isFinite(a));total++;
  }
}
const js=code=>'data:text/javascript;base64,'+Buffer.from(code).toString('base64');
(async()=>{
  const T=await import(js(read('lib/three.module.min.js')));
  const source=read('lib/beykent.js').split('function streetCache(')[1].split('export function beykent')[0];
  const make=Function('T','return function streetCache('+source)(T);
  const tick=()=>new Promise(resolve=>setImmediate(resolve));
  T.TextureLoader.prototype.loadAsync=async path=>{
    await tick();
    const t=new T.Texture();
    t.name=path.split('/').pop().slice(0,-4);
    return t;
  };
  for(const phone of [true,false]){
    const n=phone?4:6,capacity=n*n*69, grid=new Map();
    const poles=new T.InstancedMesh(new T.BufferGeometry(),new T.MeshBasicMaterial(),capacity);
    const halos=new T.Points(new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(capacity*3),3)));
    let restore,uploads=0;
    const renderer={domElement:{addEventListener:(s,fn)=>{restore=fn;}},copyTextureToTexture:(p,t,atlas)=>{
      assert(p.x>=0&&p.y>=0&&p.x<atlas.image.width&&p.y<atlas.image.height);
      const key=p.x/tile+n*p.y/tile;
      if(t.isDataTexture) grid.delete(key);
      else {grid.set(key,t.name);uploads++;}
    }};
    const u={bnArea:{},bnLight:{}};
    u.bnArea.value=new T.Vector3();
    const step=make(renderer,{tile,tiles},phone,u,poles,halos);
    const mod=x=>(x%n+n)%n;
    async function settle(x,z){
      for(let i=0;i<n*n*3;i++){
        const old=uploads;step(x,z);assert(uploads-old<=1);
        await tick();
      }
      const a=Math.round(x/tile),b=Math.round(z/tile);
      for(let i=a-n/2;i<a+n/2;i++) for(let j=b-n/2;j<b+n/2;j++){
        const id=i+'_'+j;
        assert.equal(grid.get(mod(i)+n*mod(j)),tiles[id]?id:undefined);
      }
      assert(poles.count<=capacity&&poles.count===halos.geometry.drawRange.count);
    }
    await settle(-507,-2399);
    step(-620,-2399);step(-690,-2399);step(2592,170);await tick();
    await settle(-975,2794);
    grid.clear();restore();await settle(-975,2794);
    await settle(-3081,-386);
  }
  console.log('OK',total,'lamps,',Object.keys(tiles).length,'tiles, PC + mobile cache, teleport, context restoration');
})().catch(e=>{console.error(e.message,e.stack?.split('\n').slice(1,3).join('\n').slice(0,260));process.exitCode=1;});
