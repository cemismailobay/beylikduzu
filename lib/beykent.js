import { morning, dayHead, dayGround, wallHead, dayWall } from './gunduz.js?v=2';
import * as T from './three.module.min.js';

// Reuse the game's material programs and terrain deformation. No extra render targets.
const outdoor = `
uniform float bnMix;
uniform vec3 bnArea;
uniform sampler2D bnLight;
vec2 bnUV(vec2 p){ return p*bnArea.z; }
float bnEdge(vec2 st){
  vec2 d=abs(st-bnArea.xy*bnArea.z);
  return 1.-smoothstep(.445,.5,max(d.x,d.y));
}
`;
const local = `
uniform vec4 bnCar, bnPlayer, bnBeam;
uniform vec3 bnNeon;
vec2 bnRelative(vec2 p){
  vec2 d=p-bnCar.xy;
  return vec2(dot(d,vec2(bnCar.w,-bnCar.z)),dot(d,bnCar.zw));
}
`;
const ground = `
if (bnMix>.001 && vWN.y>.45) {
  vec2 st=bnUV(vWP.xz);
  float k=bnMix;
  vec3 lamp=texture2D(bnLight,st).rgb*bnEdge(st);
  vec2 viewDelta=vWP.xz-cameraPosition.xz;
  float dist2=dot(viewDelta,viewDelta);
  vec3 tex=texture2D(bnGrain,vWP.xz*.25).rgb;
  float asphalt=1.-step(.48,abs(vSurf-1.));
  float paving=1.-step(.48,abs(vSurf-2.));
  float grass=1.-step(.48,abs(vSurf-4.));
  float grain=mix(1.,.55+.87*tex.r,asphalt);
  grain*=mix(1.,.27+tex.g,paving)*mix(1.,.43+tex.b,grass);
  vec3 base=outgoingLight*vec3(1.06,1.02,.87);
  base+=vec3(.006,.0075,.010)*asphalt;
  base*=1.-.64*lamp.b;
  base+=lamp.r*vec3(.012,.065,.078)+lamp.g*vec3(.04,.019,.006);
  float shadow=0.;
  if(dist2<4096.){
  vec2 dp=vWP.xz-bnPlayer.xy;
  shadow=max(0.,1.-dot(dp,dp)*2.6)*bnPlayer.z;
  vec2 b=bnRelative(vWP.xz);
  if(abs(b.x)<6. && b.y>-5. && b.y<13.){
    vec2 gap=max(abs(b)-vec2(bnBeam.z*.82,bnBeam.w*.77),0.);
    float r2=dot(gap,gap);
    shadow=max(shadow,.87*(1.-smoothstep(.0,.54,r2)));
    base+=bnNeon*max(0.,1.-r2*.78)*.165;
    float z=b.y-bnBeam.w;
    vec2 uv=vec2((abs(b.x)-bnBeam.z*.72)/(.34+.095*max(z,0.)),(z-.91)*1.17);
    float pool=max(0.,1.-dot(uv,uv)*.45);
    base+=vec3(.265,.28,.305)*pool*pool*smoothstep(.0,.8,z)*(b.x<0.?bnBeam.x:bnBeam.y);
  }
  }
  outgoingLight=mix(outgoingLight,base*grain*(1.-.67*shadow),k);
}`;
const facade = `
if (bnMix>.001) {
  vec2 st=bnUV(vWP.xz);
  float k=bnMix;
  vec3 lamp=texture2D(bnLight,st).rgb*bnEdge(st);
  vec2 w=vMapUv*vec2(bnCols,1.);
  vec2 cell=floor(w);
  // Per-bay pattern. Hash is constant across each window, including its two panes.
  vec3 a=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787)+vec3(.17,.61,.93));
  a+=dot(a,a.yzx+19.19);
  float seed=fract((a.x+a.y)*a.z+.78);
  float glass=texture2D(bnCurtain,vMapUv).r;
  float warm=step(.55,seed)*step(.27,fract(cell.x*.38197+cell.y*.7236+.48));
  vec3 lit=mix(vec3(.98,.50,.169),vec3(.34,.41,.46),step(.966,seed));
  float atten=1.-smoothstep(4.,14.,vWP.y);
  vec3 spill=(lamp.r*vec3(.026,.122,.14)+lamp.g*vec3(.044,.022,.008))*atten;
  outgoingLight*=mix(vec3(1.),vec3(.38,.46,.66),k);
  outgoingLight+=k*(lit*glass*warm*(.39+seed*.48)+spill);
}`;
// Small filtered environment strip. Close-range highlights are masked to paint,
// so trim, grille openings, lamp lenses and interior faces retain their contrast.
const finish = `
if (bnFinish>.001 && gl_FrontFacing && dot(vViewPosition,vViewPosition)<1600.) {
  vec3 V=normalize(vViewPosition);
  vec3 W=(vec4(reflect(-V,normal),0.)*viewMatrix).xyz;
  float face=clamp(dot(normal,V),0.,1.);
  float nearK=bnFinish*(1.-smoothstep(144.,1600.,dot(vViewPosition,vViewPosition)));
  float fres=(1.-face)*(1.-face);
  float belt=1.-smoothstep(.012,.155,abs(W.y-.105));
  float sky=smoothstep(.03,.44,W.y);
  vec3 sheen=vec3(.57,.76,1.)*(.014*sky+.045*belt)*(.60+1.7*fres);
  #ifdef BN_GLASS
    vec3 pane=texture2D(bnStrip,vec2(.32*W.x+.29*W.z,.5+.49*W.y)).rgb;
    outgoingLight+=nearK*dyPower*vec3(.038,.095,.162)*(.32+sky+.5*fres);
    outgoingLight+=nearK*(sheen*.69+bnMix*pane*(.05+.12*fres));
  #else
    float paintMask=1.;
    #ifdef USE_NORMALMAP
      paintMask=dkB;
    #endif
    #ifdef BOYA_TUR
      paintMask*=boP;
    #endif
    float coat=nearK*paintMask;
    outgoingLight+=dyPower*coat*(vec3(.036,.075,.129)*sky*(.36+fres)+vec3(.113,.143,.172)*belt);
    outgoingLight+=coat*sheen*(.76+.4*diffuseColor.rgb);
  #endif
}`;
const vehicle = `
#ifdef BOYA_TUR
/* mat ve saten boya gece duvar kadar kararır (facade'daki sayıların parlaklığı, mavisi yok: beyaz araba maviye dönüyordu): ay ve ortam ışığını tam alınca açık renk araba yerden 3-6 kat parlak duruyordu. Metalik aynı kalır */
outgoingLight*=1.-.54*bnMix*(1.-boP);
#endif
if (bnMix>.001 && gl_FrontFacing && dot(vViewPosition,vViewPosition)<4096.) {
  vec3 V=normalize(vViewPosition);
  vec3 R=(vec4(reflect(-V,normal),0.)*viewMatrix).xyz;
  vec3 world=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  float fres=1.-max(0.,dot(normal,V));
  vec2 uv=vec2(.36*R.x+.24*R.z+.004*(world.x+world.z),.5+.49*R.y);
  vec3 glint=texture2D(bnStrip,uv).rgb;
  vec2 car=bnRelative(world.xz);
  float rim=(1.-smoothstep(.05,.84,world.y-bnPlayer.w))*(1.-smoothstep(2.,3.2,length(car)));
  float strength=1.;
  #ifdef USE_NORMALMAP
    strength=.08+.92*dkB;
  #endif
  #ifdef BOYA_TUR
    strength*=mix(boP,1.,.15);
  #endif
  outgoingLight+=bnMix*strength*(glint*(.15+.40*fres*fres)*(.2+diffuseColor.rgb)+bnNeon*rim*.095);
}`;
const person = `
if (bnMix>.001) {
  vec3 world=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec2 p=bnRelative(world.xz);
  vec2 q=max(abs(p)-bnBeam.zw,vec2(0.));
  float red=(1.-smoothstep(.1,2.1,length(q)))*(1.-smoothstep(.15,1.16,world.y-bnPlayer.w));
  float edge=1.-abs(dot(normalize(vViewPosition),normal));
  vec3 key=diffuseColor.rgb*vec3(.36,.30,.25)+vec3(.006,.009,.015)*edge;
  outgoingLight+=bnMix*(key+bnNeon*red*.09);
}
if (bnKab>0. && length(vViewPosition)<1.2) outgoingLight*=mix(1.,mix(.54,.30,bnMix),bnKab); /* araç içinde kendi gövden: tavan güneşi ve sokak ışığını keser */`;

function materialMap(w,h,fn){
  const buf=new Uint8Array(w*h*4);
  let seed=2073;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const i=4*(y*w+x);
    fn(buf,i,x,y,random);
    buf[i+3]=255;
  }
  const t=new T.DataTexture(buf,w,h);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.generateMipmaps=true; t.minFilter=T.LinearMipmapLinearFilter; t.magFilter=T.LinearFilter;
  t.needsUpdate=true;
  return t;
}
function curtain(mask){
  const c=mask.image, data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  return materialMap(c.width,c.height,(buf,i,x,y)=>{
    const pane=data[4*((c.height-1-y)*c.width+x)]<100;
    const u=x%128;
    const folds= .74+.15*Math.sin(x*.81)+.095*Math.cos(x*1.53)+.06*Math.sin(x*.32);
    const sheer=u>56 && u<75 ? .52:1.;
    buf[i]=pane?Math.min(255,255*folds*sheer*(.72+.28*Math.sin(Math.PI*y/128))):0;
  });
}
// Fixed-size toroidal cache. World coordinates pick the same texel across tile
// changes. Replacing one strip never moves the other strips in GPU memory.
function streetCache(renderer,layout,phone,uniforms,poles,halos) {
  const {tiles,tile}=layout, n=phone?4:6, span=n*tile;
  const atlas=new T.FramebufferTexture(span,span);
  atlas.wrapS=atlas.wrapT=T.RepeatWrapping;
  atlas.minFilter=atlas.magFilter=T.LinearFilter;
  atlas.generateMipmaps=atlas.flipY=false;
  uniforms.bnLight.value=atlas;
  const empty=new T.DataTexture(new Uint8Array(tile*tile*4),tile,tile);
  const loader=new T.TextureLoader(), slots=[], queue=[];
  const matrix=new T.Matrix4(), offset=new T.Vector2(), pos=halos.geometry.attributes.position;
  const mod=x=>((x%n)+n)%n;
  const upload=(i,t)=>renderer.copyTextureToTexture(offset.set(i%n*tile,Math.floor(i/n)*tile),t,atlas);
  let pending=0, cx=Infinity,cz=Infinity,lastX=Infinity,lastZ=Infinity,active=0;
  // A completed request may already be obsolete after a teleport or context restoration.
  function pump(){
    while(active<2&&queue.length){
      const job=queue.shift();
      if(slots[job.i]!==job) continue;
      active++;
      loader.loadAsync('assets/beykent/tiles/'+job.id+'.png').then(t=>{
        if(slots[job.i]===job) job.image=t;
        else t.dispose();
      }).catch(e=>{console.warn('Gece ışık parçası',job.id,e);job.retry=performance.now()+5000;})
        .finally(()=>{active--;pump();});
    }
  }
  renderer.domElement.addEventListener('webglcontextrestored',()=>{
    for(const s of slots) s?.image?.dispose();
    slots.length=queue.length=0;
    cx=cz=Infinity;
  });
  function refresh(a,b){
    cx=a;cz=b;lastX=Infinity;
    uniforms.bnArea.value.set(a*tile,b*tile,1/span);
    for(let z=b-n/2;z<b+n/2;z++) for(let x=a-n/2;x<a+n/2;x++){
      const i=mod(x)+n*mod(z),id=x+'_'+z,old=slots[i];
      if(old?.id===id) continue;
      old?.image?.dispose();
      if(old?.loaded) upload(i,empty);
      const job=slots[i]={i,id,list:tiles[id],d:(x+.5-a)**2+(z+.5-b)**2};
      if(job.list) queue.push(job);
    }
    pending=slots.filter(s=>s.list&&!s.loaded).length;
    queue.sort((a,b)=>a.d-b.d);
    pump();
  }
  function fixtures(px,pz){
    lastX=px;lastZ=pz;
    const radius=phone?342:510;
    let count=0;
    for(const slot of slots) if(slot.list) for(const [x,z,a] of slot.list){
      if((px-x)**2+(pz-z)**2>radius*radius) continue;
      poles.setMatrixAt(count,matrix.makeRotationY(a).setPosition(x,0,z));
      pos.setXYZ(count++,x+1.54*Math.sin(a),6.57,z+1.54*Math.cos(a));
    }
    poles.count=count;
    halos.geometry.setDrawRange(0,count);
    for(const attr of [poles.instanceMatrix,pos]){
      attr.clearUpdateRanges(); if(count) attr.addUpdateRange(0,count*attr.itemSize);
      attr.needsUpdate=true;
    }
  }
  return (x,z)=>{
    const a=Math.round(x/tile),b=Math.round(z/tile);
    if(Math.abs(x-cx*tile)>tile*.5+16||Math.abs(z-cz*tile)>tile*.5+16) refresh(a,b);
    if((x-lastX)**2+(z-lastZ)**2>35**2) fixtures(x,z);
    // At most one 256 KiB tile upload per game frame, closest tiles first.
    if(!pending) return;
    let next;
    for(const s of slots){
      if(s.image&&(!next||s.d<next.d)) next=s;
      if(s.retry&&performance.now()>s.retry){s.retry=0;queue.push(s);pump();}
    }
    if(next){
      upload(next.i,next.image);
      next.image.dispose();next.image=null;next.loaded=true;pending--;
    }
  };
}

export function beykent(refine){
  const u={
    bnKab:{value:0},bnFinish:{value:0},bnMix:{value:0}, bnArea:{value:new T.Vector3()}, bnLight:{value:null},
    bnCar:{value:new T.Vector4()},bnBeam:{value:new T.Vector4()},bnNeon:{value:new T.Color(0)},
    bnPlayer:{value:new T.Vector4()},
    bnGrain:{value:materialMap(256,256,(buf,i,x,y,r)=>{
      const noise=r()+r()-1, a=(x+16*(Math.floor(y/16)%2))%32, b=y%16;
      buf[i]=127+noise*106;
      buf[i+1]=a===0||b===0?54:(a===1||b===1?216:175+23*Math.sin(Math.floor((x-a)/32)*4+Math.floor(y/16)*3)+noise*34);
      buf[i+2]=142+noise*90+Math.sin(x*1.26+y*.41)*19;
    })},
    bnStrip:{value:materialMap(256,64,(buf,i,x,y,r)=>{
      const t=(x>>3)+7*(y>>2);
      if(y>32&&y<54&&x%8<6&&y%4<3&&Math.sin(t*81)>.24) {
        const light=.52+.42*r();
        buf[i]=242*light;buf[i+1]=158*light;buf[i+2]=78*light;
      }else if(y===32||y===31||x%63<2&&y>26&&y<43){
        buf[i]=51;buf[i+1]=161;buf[i+2]=196;
      }
    })}
  };
  const seen=new WeakSet();
  function hook(mat,key,decl,code,extra){
    if(seen.has(mat)) return mat;
    seen.add(mat);
    const prev=mat.onBeforeCompile, id=mat.customProgramCacheKey();
    mat.customProgramCacheKey=()=>id+'_beykent_'+key;
    mat.onBeforeCompile=(s,r)=>{
      prev.call(mat,s,r);
      Object.assign(s.uniforms,u,morning,extra);
      s.fragmentShader=decl+'\n'+s.fragmentShader.replace('#include <opaque_fragment>',code+'\n#include <opaque_fragment>');
    };
    return mat;
  }
  let cache,poles,halos;
  async function install(scene,renderer,phone){
    const r=await fetch('assets/beykent/layout.json');
    if(!r.ok) throw Error('Gece ışıkları '+r.status);
    const layout=await r.json();
    // Upper bound for the visible tile set, independent of city size.
    const capacity=Math.max(...Object.values(layout.tiles).map(l=>l.length))*(phone?16:36);
    const vertices=[],colors=[];
    // Two crossed strips per post and arm, one double-sided LED panel.
    const strip=(ax,ay,az,bx,by,bz,dx,dy,dz,c)=>{
      vertices.push(ax-dx,ay-dy,az-dz,ax+dx,ay+dy,az+dz,bx+dx,by+dy,bz+dz,
                    ax-dx,ay-dy,az-dz,bx+dx,by+dy,bz+dz,bx-dx,by-dy,bz-dz);
      for(let i=0;i<6;i++) colors.push(...c);
    };
    const steel=[.024,.031,.04];
    strip(0,0,0,0,6.74,0,.062,0,0,steel);
    strip(0,0,0,0,6.74,0,0,0,.062,steel);
    strip(0,6.69,0,0,6.69,1.84,.11,0,0,steel);
    strip(0,6.69,0,0,6.69,1.84,0,.055,0,steel);
    strip(0,6.61,1.24,0,6.61,1.8,.105,0,0,[.41,1.28,1.55]);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    poles=new T.InstancedMesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),capacity);
    poles.count=0;
    poles.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const glow=materialMap(64,64,(buf,i,x,y)=>{
      const r=Math.hypot(x-31.5,y-31.5)/32;
      const a=Math.max(0,1-r)**3/(1+22*r*r);
      buf[i]=a*86;buf[i+1]=a*232;buf[i+2]=a*255;
    });
    const pointGeo=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage));
    halos=new T.Points(pointGeo,new T.PointsMaterial({size:3.4,map:glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
    halos.visible=poles.visible=false;
    halos.frustumCulled=poles.frustumCulled=false;
    scene.add(poles,halos);
    cache=streetCache(renderer,layout,phone,u,poles,halos);
  }
  const fog=new T.Color(0x12233b), moon=new T.Color(0xb2c9ea), fill=new T.Color(0x748eb6);
  const api={
    install, enabled:true, demo:null,
    ground:m=>hook(m,'ground',dayHead+outdoor+local+'uniform sampler2D bnGrain;',dayGround+ground),
    wall:(m,p)=>hook(m,'wall',wallHead+outdoor+'uniform sampler2D bnCurtain; uniform float bnCols;',dayWall+facade,
      {bnCols:{value:1/p[0].repeat.x},bnCurtain:{value:curtain(p[1])}}),
    paint:m=>hook(m,'paint','uniform float dyPower, bnMix, bnFinish; uniform sampler2D bnStrip;'+local,vehicle+(refine?finish:'')),
    glass:m=>refine?hook(m,'glass','#define BN_GLASS\n'+'uniform float dyPower, bnMix, bnFinish; uniform sampler2D bnStrip;',finish):m,
    person:m=>hook(m,'person','uniform float bnMix, bnKab;'+local,person),
    kabin(v){ u.bnKab.value=v; },
    step(night,me,scene,hemi,sun,cars,specs){
      u.bnFinish.value=api.enabled?1:0;
      if(!cache) return;
      const k=api.enabled?night:0;
      u.bnMix.value=k;
      poles.visible=halos.visible=k>.002;
      if(!poles.visible) return;
      cache(me.x,me.z);
      halos.material.opacity=k;
      poles.material.color.setScalar(k);
      scene.fog.color.lerp(fog,k);
      hemi.color.lerp(fill,k); hemi.intensity+=.38*k;
      sun.color.lerp(moon,k);
      let car=me.car, nearest=32*32;
      if(!car) for(let i=0;i<cars.length;i++){
        const c=cars[i];
        if(!c||c.wreck||!c.vis||(!c.mods?.ne&&c!==api.demo)) continue;
        const d=(c.x-me.x)**2+(c.z-me.z)**2;
        if(d<nearest){car=c;nearest=d;}
      }
      u.bnPlayer.value.set(me.x,me.z,me.car||me.ride?0:1,car?.mesh?.matrix.elements[13]||0);
      if(!car||car.wreck){
        u.bnNeon.value.set(0);
        u.bnCar.value.set(1e5,1e5,0,1);
        return;
      }
      const s=specs[car.ty], beam=car===me.car?car.hl:car===api.demo?1:0;
      u.bnCar.value.set(car.x,car.z,Math.sin(car.yaw),Math.cos(car.yaw));
      u.bnNeon.value.set(car.mods?.ne||0);
      u.bnBeam.value.set(beam&&!(car.pm&512)?1:0,beam&&!(car.pm&256)?1:0,s.W*.5,s.f);
    },
    get strength(){return u.bnMix.value;}
  };
  return api;
}
