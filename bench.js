import {surus} from './tools/fpsbench.js'
const out=document.createElement('output')
out.style='position:fixed;top:0;left:0;background:black;color:white;z-index:999999;max-width:100%'
document.body.append(out)
const report=s=>out.textContent=s
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const g=window.__game
try {
  report('Hazırlanıyor')
  document.getElementById('bSolo').click()
  while(!g.dbgP().started) await wait(300)
  await wait(1500)
  if(location.search==='?cars'){
    const {me}=g
    const c=g.addCar('sedan','#234865',me.x-1.6,me.z,0)
    if(g.fps)g.toggleCam()
    g.toggleCar()
    let peak=0,pose=false
    for(let n=0;n<600&&!me.car;n++){
      await wait(50)
      peak=Math.max(peak,c.dA?.[0]||0)
      pose ||= !!g.getSteal()?.pose
      report('Binme '+Math.round(peak*100)+'%')
    }
    if(me.car!==c)throw Error('Test aracına binilemedi')
    if(!g.fps)g.toggleCam()
    for(let i=0;i<150&&c.dA?.[0];i++)await wait(50)
    report('Kabin · '+me.car.ty+' · kapı %'+Math.round(peak*100)+' · poz '+pose+' · kapandı '+(c.dA?.[0]===0))
  } else if(location.search==='?check'){
    const results=[]
    const ok=(value,name)=>{if(!value)throw Error(name);results.push(name)}
    const {net,me}=g
    const fake={id:'loop',n:'Yerel',c:'#ffffff',x:me.x+4,y:me.y,z:me.z,r:0,ak:0,car:0}
    net.onClient({t:'snap',p:[fake],c:[]})
    ok(net.others.loop.target.car===0 && net.others.loop.target.ak===0,'ilk araç ve nişan')
    await wait(100)
    net.onClient({t:'snap',p:[{...fake,x:me.x+5,car:null,ak:undefined}],c:[]})
    ok(net.others.loop.target.ak===1 && Number.isFinite(net.others.loop.motion.vx),'hareket')
    net.onClient({t:'mark',id:'loop',x:me.x+5,z:me.z})
    await wait(300)
    net.onClient({t:'snap',p:[],c:[]})
    ok(!net.others.loop,'ayrılma')
    g.ownGuns();g.setWeapon(1);await wait(1000);g.shoot1();await wait(1500)
    ok(document.getElementById('hud').textContent.includes('POLİS'),'polis')
    g.setWeapon(0)
    const car=g.addCar(g.CAR_TYPES.find(k=>!g.CAR_SPECS[k].moto),0xff0000,me.x,me.z,0)
    g.enterCar(car);car.v=15;g.keys.KeyA=true;g.keys.Space=true
    await wait(450);g.keys.KeyA=g.keys.Space=false
    ok([car.x,car.z,car.roll,car.pitch,car.v].every(Number.isFinite),'drift')
    const hp=g.carHp(car);g.damageCar(car,5,false)
    ok(g.carHp(car)<hp,'hasar')
    report('Sonuç '+results.join(' · '))
  } else {
  const runs=[]
  for(let n=0;n<2;n++){
    report('Sürüş '+(n+1))
    const r=await surus(3487,-1050,14,36,3500)
    runs.push({...r,...g.perf(),heap:Math.round(performance.memory?.usedJSHeapSize/1048576)})
    if(!n)g.toggleCar()
  }
  report('Sonuç '+JSON.stringify(runs))
  }
} catch(e){report('Test hatası '+e.stack)}
