/* Proje kökünden node --preserve-symlinks-main tools/fps-check.cjs */
const fs = require('node:fs'), assert = require('node:assert/strict')
const src = fs.readFileSync('game.js','utf8')
function part(a,b) {
  const i=src.indexOf(a), j=src.indexOf(b,i+1)
  assert(i>=0 && j>i,a)
  return src.slice(i,j)
}
for (const PHONE of [true,false]) for (const QUAL of ['dusuk','orta']) {
  const test = Function('PHONE','QUAL','assert',`
    const SHADOWS=false, LOW=PHONE||QUAL==='dusuk', GFX={fps:60,auto:1,view:1}
    let dynR=1, fpsV=47, resizes=0, dynUpT=0
    const tick=()=>resizes++, fitView=tick
    const devicePixelRatio=3, innerWidth=844, innerHeight=390, gpuScale=1, PHOTO={on:false}
    GFX.res=100; GFX.px=1
    ${part('const BASE_PR =', 'let dynR =')}
    ${part('function drivingLOD()', 'renderer.setPixelRatio(pixelBudget());')}
    const budget=pixelBudget()
    if(PHONE)assert(budget**2*innerWidth*innerHeight <= (QUAL==='dusuk' ? 260000 : 390000)+.01)
    const renderer={getPixelRatio:()=>1,setPixelRatio:tick}
    const composer=LOW?null:{renderTarget1:{samples:2},renderTarget2:{samples:2},setPixelRatio:tick}
    ${part('function carFarSq()', 'function carLo(')}
    ${part('let dynLo =', 'let dynUpT')}
    const me={car:null}, full=carFarSq()
    me.car={}; assert(carFarSq()<full); assert.equal(viewScale(),.93)
    PHOTO.on=true; assert.equal(carFarSq(),full); assert.equal(viewScale(),1)
    me.car=null;PHOTO.on=false
    dynQual();dynQual();assert.equal(resizes,0)
    for(let i=0;i<20;i++)dynQual()
    assert.equal(dynR,composer ? .75 : .90);assert(carFarSq()<full);assert.equal(viewScale(),.9)
    if(PHONE)assert.equal(pixelBudget(),budget*.9)
    GFX.view=.55;assert.equal(viewScale(),.55);GFX.view=1
    PHOTO.on=true;assert.equal(viewScale(),1);PHOTO.on=false
    if(composer)assert.equal(composer.renderTarget1.samples,2)
    fpsV=60
    for(let i=0;i<65;i++)dynQual()
    assert.equal(dynR,1);assert.equal(pixelBudget(),budget);assert.equal(viewScale(),1)
    if(composer)assert.equal(composer.renderTarget1.samples,2)
    fpsV=30;GFX.fps=30
    for(let i=0;i<10;i++)dynQual()
    assert.equal(dynR,1)
  `)
  test(PHONE,QUAL,assert)
}
// Ekran hızı ne olursa olsun sınır tutmalı, 60 Hz'te kare atlanmamalı.
for (const [hz,fps,want] of [[59.94,60,59.94],[60,60,60],[60.1,60,60.1],[90,60,60],[120,60,60],[144,60,60],[165,60,60],[60,30,30],[90,30,30],[120,30,30],[30,60,30],[90,0,90]]) {
  const early = Function('GFX', part('let frameDue =', 'function loop(now)')+';return frameEarly')({fps})
  let n=0
  for(let i=1;i<=hz*20;i++) if(!early(Math.round(i*10000/hz)/10)) n++
  assert(Math.abs(n/20-want)<=want*.04, hz+' Hz, sınır '+fps+' -> '+n/20)
}
;(async()=>{
  const T=await import('data:text/javascript;base64,'+fs.readFileSync('lib/three.module.min.js').toString('base64'))
  const wheels=Function('c','g','I','SPc','_cm',`
    const CAR_SPECS={test:SPc},lw=false,tu=false,yay=SPc.mw?.yay
    ${part('const ws = g.userData.wheels, ty =','// şoför: trafik')}
  `)
  for (const moto of [false,true]) {
    const g = new T.Group(), matrices=[]
    g.userData.ty='test'
    g.userData.wheels=Array.from({length:4},(_,i)=>{
      const w=new T.Object3D();w.position.set(0,.34,i<2?1:-1);return w
    })
    const I={wn:0,wheel:{setMatrixAt:(i,m)=>matrices[i]=m.clone()}}
    wheels({tb:2},g,I,{moto},new T.Matrix4())
    assert.equal(I.wn,moto?2:4)
    assert.equal(matrices[0].elements[14],1)
    assert.equal(matrices.at(-1).elements[14],-1)
    assert.equal(matrices[moto?0:1].elements[5],.84)
    assert(g.userData.wheels.every(w=>w.position.y===.34&&w.scale.y===1))
  }
  console.log('OK: ekran hızları, 4 grafik profili, ölçek kurtarma, 30 FPS seçimi, motor ve araba tekerleri')
})().catch(e=>{console.error(e.message);process.exitCode=1})
