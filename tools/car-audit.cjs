// Run from the game folder with node --preserve-symlinks-main tools/car-audit.cjs
const fs=require('node:fs'), assert=require('node:assert/strict');
const src=fs.readFileSync('game.js','utf8');
const part=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j)};
const body=part('function indexGeo(', 'function finishChunks(')+part('const CAR_COLS =','const CAR_MDL_P =')+part('function icParca(', 'const carInsideM =');
async function audit(THREE,fs,assert){
  const col=c=>new THREE.Color(c),CAR_MDL_P=Promise.resolve(),PHONE=process.argv.includes('--phone');
  const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
  const three=uri(fs.readFileSync('lib/three.module.min.js'));
  const {GLTFLoader}=await import(uri(fs.readFileSync('lib/addons.js','utf8').replaceAll('./three.module.min.js',three)));
  async function icGlb(ad,cb){
    const b=fs.readFileSync('assets/cars/'+ad+'.glb');
    cb(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),''));
  }
  /*MODELS*/
  function check(ty){
    const S=CAR_SPECS[ty],g=CARG[ty];
    for(const geo of [g.paint,g.detail,g.inside,g.swheel,...g.glassParts].filter(Boolean))
      for (const a of Object.values(geo.attributes)) assert(a.array.every(Number.isFinite),ty);
    if(S.moto)return;
    const {bp,zF,cush}=g.entry;
    // seats[0] kafa konumu. Ölçülmüş kapılarda sürücünün oturak merkezi açıklıkta olmalı.
    const seatZ=g.seats[0][2]+(S.mdlOn && S.kapi ? .26-.035 : 0);
    assert(cush>S.y0+.19 && seatZ>=bp && seatZ<zF,ty+' seat');
    for(let id=1;id<=(g.four?4:2);id++){
      for(const geo of [g.paint,g.inside]){
        const a=geo.attributes, idx=a.pid.array.indexOf(id);
        assert(idx>=0,ty+' panel '+id);
        assert(Math.abs(a.phg.getY(idx)-g.hinge[id][1])<1e-5);
      }
      assert(g.glassParts.slice(2).some(q=>q.attributes.pid.array.includes(id)),ty+' window '+id);
    }
    console.log(ty,S.mdlOn?'bin':'base',g.four?4:2,'doors',g.seats.length,'seats',Math.round((g.inside.index?.count??g.inside.attributes.position.count)/3),'tri');
  }
  CAR_TYPES.forEach(check);
  for(const ty of CAR_TYPES){const n=CAR_SPECS[ty].mdl;if(!n)continue;
    const b=fs.readFileSync('assets/cars/'+n+'.bin'),buf=b.buffer.slice(b.byteOffset,b.byteOffset+b.length);CAR_MDL[n]=PHONE?buf:decodeCarBin(buf);}
  await carModelsBuild(1);
  for(const ty of CAR_TYPES)if(!CAR_SPECS[ty].moto){assert(CAR_SPECS[ty].mdlOn,ty);check(ty)}
  let STEAL, count=0;
  const me={id:1}, mesh={rotation:{y:0}}, net={mode:'solo'},gun={},INT=false;
  function resetPose(){} function click(){} function sendCE(){} function thump(){} function setScope(){}
  function enterCar(c){me.car=c}
  let ejected=0;
  function ejectNPC(){ejected++}
  function screech(){}
  function stealCar(c,ej){assert(ej);me.car=c}
  const joint=()=>new THREE.Group(),rigPx=()=>{};
  const actor={userData:{body:joint(),chest:joint(),head:joint(),limbs:Object.fromEntries('lR kR lL kL aR eR aL eL'.split(' ').map(k=>[k,joint()]))}};
  /*ANIMATION*/
  for(const ty of CAR_TYPES){
    const s=CAR_SPECS[ty];if(s.moto)continue;
    assert.equal(CARG[ty].four,!s.band&&!s.bed&&!s.kapi?.iki&&CARG[ty].seats.length>2,ty);
    for(const [x,z] of [[2,0],[-2,0],[0,s.f+.6],[0,s.r-.6]])for(const fps of [24,60,120])for(const yaw of [0,1.7]){
      const c={ty,yaw,x:14,z:31,vis:true},cs=Math.cos(yaw),sn=Math.sin(yaw);
      Object.assign(me,{x:c.x+x*cs+z*sn,z:c.z+z*cs-x*sn,car:null});
      startEnter(c);assert(STEAL);
      let peak=0;
      for(let tick=0;STEAL&&tick<fps*7;tick++){
        stepSteal(1/fps);peak=Math.max(peak,c.dA[0]);
        if(STEAL?.pose){
          boardPose(actor,STEAL);
          for(const p of [actor.userData.body,...Object.values(actor.userData.limbs)])assert(Number.isFinite(p.position.y+p.rotation.x+p.rotation.z));
        }
        if(STEAL&&!STEAL.pose){
          const dx=me.x-c.x,dz=me.z-c.z,lx=dx*cs-dz*sn,lz=dx*sn+dz*cs;
          assert(Math.abs(lx)>s.W/2||lz>s.f||lz<s.r,ty+' crosses body');
        }
        assert(Number.isFinite(me.x+me.z+mesh.rotation.y));
      }
      assert(me.car===c && peak===1 && c.dA[0]===1,ty);
      for(let tick=0;tick<fps;tick++)stepDoors(1/fps);
      assert(!c.dA[0]&&!DOORS.length&&!c.hold);count++;
    }
    for(const scenario of ['cancel','traffic','missing']){
      const c={ty,x:0,z:0,yaw:0,vis:true,driver:1,pm:scenario==='missing'?2:0};
      Object.assign(me,{x:2,z:0,car:null});
      if(scenario==='traffic'){c.traffic=c.npc=true;startSteal(c)}else startEnter(c);
      for(let n=0;n<360&&STEAL;n++){
        if(scenario==='cancel'&&STEAL.t>STEAL.walk+.53)c.vis=false;
        stepSteal(1/60);
        if(scenario==='missing')assert.equal(c.dA[0],0);
      }
      assert(!STEAL&&!c.hold&&!DOORS.length);
      if(scenario==='cancel')assert(!c.driver&&!me.car&&!c.dA[0]);else assert.equal(me.car,c);
    }
  }
  assert.equal(ejected,CAR_TYPES.filter(k=>!CAR_SPECS[k].moto).length);
  console.log(count,'boarding runs OK');
  if(render)render(THREE,CAR_SPECS,CARG);
}
import('data:text/javascript;base64,'+fs.readFileSync('lib/three.module.min.js').toString('base64')).then(THREE=>{
 const test=Function('render','return ('+audit.toString().replace('/*MODELS*/',()=>body).replace('/*ANIMATION*/',()=>part('function planBoard','function stealCar('))+')')(process.argv.includes('--sheet')?require('./car-sheet.cjs'):null);
 return test(THREE,fs,assert);
}).catch(e=>{console.error(e.stack.slice(0,600));process.exitCode=1});
