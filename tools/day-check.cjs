// node tools/day-check.cjs (run from game root)
const assert = require('node:assert/strict');
const fs = require('node:fs');
const src = fs.readFileSync('game.js','utf8');
const begin=src.indexOf('const CAR_SPECS = {');
const specs=Function(src.slice(begin,src.indexOf('const INT_STYLE',begin))+';return CAR_SPECS')();
const lamps=Object.values(specs).filter(s=>s.lamba);
assert(lamps.length>=8);
const textures=Object.fromEntries(lamps.map(s=>[s.doku,{lam:{}}]));
const start=src.indexOf('function lambaYer(');
const end=src.indexOf('return m; }',src.indexOf("key + 'lmShared'",start));
const patch=Function('DOKU',src.slice(start,end+11)+';return lambaDoku')(textures);
const shaders=new Map();
for(const live of [0,1])for(const s of lamps){
  const mat=patch({customProgramCacheKey:()=>'',onBeforeCompile(){}},s,live);
  const sh={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <alphamap_fragment>\n#include <emissivemap_fragment>'};
  mat.onBeforeCompile(sh);
  const data=sh.uniforms.lmP.value;
  assert.equal(data.length,36);
  assert(data.every(Number.isFinite));
  assert(Math.abs(data[8]+s.lamba.on[0])<.00001);
  assert(Math.abs(data[12]-s.lamba.ar[0])<.00001);
  assert.equal(Boolean(data[28]),Boolean(s.lamba.yazi));
  assert.equal(Boolean(data[34]),Boolean(s.refl));
  const k=mat.customProgramCacheKey(),code=sh.vertexShader+sh.fragmentShader;
  if(shaders.has(k))assert.equal(shaders.get(k),code);
  shaders.set(k,code);
}
assert.equal(shaders.size,2);
(async()=>{
  const {dayAPI:d,morning:m,promenade,dayGround}=await import('../lib/gunduz.js');
  const {Scene,MeshBasicMaterial,Color}=await import('../lib/three.module.min.js');
  // phone Low has no vertex colour on the terrain: a bare vColor there leaves the ground undrawn
  assert(!dayGround.replace(/#ifdef USE_COLOR[^#]*#else/g,'').includes('vColor'));
  const scene=new Scene(),sun={color:new Color(),intensity:1},hemi={...sun,groundColor:new Color()};
  scene.fog={color:new Color()};
  promenade(scene,new MeshBasicMaterial(),()=>{},()=>true);
  assert.equal(scene.children.length,1);
  const a=d.street.geometry.attributes;
  for(const v of Object.values(a)){assert.equal(v.count,a.position.count);assert(v.array.every(Number.isFinite));}
  d.install(true,[[0,0,1]],[[5,5,0]]);
  const check=(x,light,high=false)=>d.step({x,z:-2288},10,light,scene,sun,hemi,high);
  check(-812,1);assert.equal(d.weight,1);assert.equal(m.dySun.value[2],0);
  check(-812,0);assert.equal(d.weight,0);
  check(0,1);assert.equal(d.weight,1);assert(!d.street.visible);
  d.enabled=false;check(-812,1);assert.equal(d.weight,0);assert(!d.street.visible);
  console.log('OK:',lamps.length,'lamp layouts, shared GLSL, daylight bounds, night, high shadows, A/B visibility');
})().catch(e=>{console.error(e);process.exitCode=1});

