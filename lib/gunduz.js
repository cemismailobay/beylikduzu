import * as T from './three.module.min.js';

// Extra footways use a separate local mesh so cached city packets remain valid.
// Geometry is split into short spans so the terrain shader follows the grade.
export function promenade(scene,mat,hSeg,clear) {
  const positions=[],colors=[],normals=[],types=[];
  const box=new T.BoxGeometry().toNonIndexed(),cap=new T.CylinderGeometry(1,1,1,12).toNonIndexed();
  const leaf=new T.IcosahedronGeometry(1,0);
  const v=new T.Vector3(), c=new T.Color();
  function part(x,y,z,w,h,d,ry,tone,id=0,geo=box) {
    const p=geo.attributes.position,n=geo.attributes.normal;
    const co=Math.cos(ry),si=Math.sin(ry);
    c.set(tone);
    for(let i=0;i<p.count;i++){
      const a=p.getX(i)*w,b=p.getZ(i)*d;
      positions.push(x+a*co+b*si,y+p.getY(i)*h,z-a*si+b*co);
      v.set(n.getX(i)/w,n.getY(i)/h,n.getZ(i)/d).normalize();
      normals.push(v.x*co+v.z*si,v.y,v.z*co-v.x*si);
      colors.push(c.r,c.g,c.b);types.push(id);
    }
  }
  function run(x,z,u,v,width) {
    const len=Math.hypot(u-x,v-z),angle=Math.atan2(u-x,v-z);
    const s=Math.sin(angle),a=Math.cos(angle),m=Math.ceil(len/3);
    const at=(t,b)=>[x+s*t+a*b,z+a*t-s*b];
    hSeg(x,z,u,v,width/2,.245,.245);
    for(let i=0;i<m;i++){
      const l=len/m,t=(i+.5)*l;
      for(const [off,w,y,h,col,id] of [[-.1,width-.2,.138,.214,0xb4afa4,2],[width/2-.255,.084,.247,.008,0x656566,0]]){
        const [px,pz]=at(t,off);
        part(px,y,pz,w,h,l,angle,col,id);
      }
    }
    const count=Math.round(len/.92);
    for(let i=0;i<count;i++){
      const [px,pz]=at(len*(i+.5)/count,width/2-.1);
      part(px,.14,pz,.20,.225,len/count-.008,angle,i%4?0xb7b6ae:0xa8a69f);
    }
    for(let t=8;t<len-4;t+=19){
      const [px,pz]=at(t,-width/2-1.22);
      if(!clear(px,pz))continue;
      const place=(off,depth,y,w,h,d,col,g)=>{
        const [x1,z1]=at(t+off,-width/2-1.22+depth);
        part(x1,y,z1,w,h,d,angle,col,0,g);
      };
      for(const k of [-.7,.7])place(k,0,.28,.44,.51,.075,0x303b42);
      for(const k of [-.18,0,.18])place(0,k,.56,.15,.07,1.85,0x995d36);
      for(const k of [.74,.91])place(0,-.245,k,.075,.13,1.85,0x935331);
      place(1.52,0,.45,.235,.78,.235,0x314448,cap);
      place(1.52,0,.86,.26,.065,.26,0x18242a,cap);
      for(const j of [-2.4,-1.9,-1.45]) place(j,0,.44,.63,j===-1.9?.70:.52,.55,0x47772e,leaf);
      dayBlock([[px-.42,pz-1],[px+.42,pz-1],[px+.42,pz+1],[px-.42,pz+1]],.8);
      const [ax,az]=at(t+1,width/2+1.05);
      part(ax,.158,az,.31,.012,.31,angle,0x545356,0,cap);
      part(ax,.168,az,.255,.008,.255,angle,0x36383b,0,cap);
    }
  }
  // Tangent sections flanking the fuel station driveway and hospital turn.
  run(-741.1,-2368,-741.5,-2352,2.05);
  run(-744.8,-2333,-753.5,-2294.6,2.33);
  run(-758.1,-2272,-767.1,-2232,2.32);
  run(-769.5,-2216,-772.2,-2199,2.38);
  // Separate paving in the hospital court, keeping the ambulance turns clear.
  run(-821.6,-2270,-818.6,-2255.5,2.12);
  if(dayAPI.entry){
    const {mx,mz,nx,nz,ry}=dayAPI.entry;
    const at=(u,v)=>[mx+nx*v+nz*u,mz+nz*v-nx*u];
    function add(u,y,v,w,h,d,color){
      const [x,z]=at(u,v);
      part(x,y,z,w,h,d,ry,color);
    }
    add(0,4.27,2.8,18,.45,5.5,0xf1f3f6);
    add(0,4.78,5.4,14.1,1.44,.3,0x9e1e36);
    add(0,4.06,2.8,17.8,.08,5.32,0x354458);
    add(0,2,.14,10,4,.25,0x233848);
    for(const u of [-8,8,-5,5])add(u,2,.38,.54,4,.6,0xe0e7ee);
    for(const u of [-8,8]){
      for(const d of [4.6,3.4,2.2,1.5]){
        const [x,z]=at(u,d);
        if(clear(x,z)){add(u,2,d,.41,4,.41,0xc3ccd7);break;}
      }
    }
    for(const u of [-4,-2,0,2,4]){
      add(u,1.78,.32,1.87,3.5,.12,0x416882);
      add(u,1.35,.41,1.87,.095,.06,0xd1e1ed);
    }
    dayBlock([at(-9,0),at(9,0),at(9,5.5),at(-9,5.5)],4.5,4);
  }
  const geo=new T.BufferGeometry();
  for(const [key,array,k] of [['position',positions,3],['color',colors,3],['normal',normals,3],['surf',types,1]]){
    geo.setAttribute(key,new T.Float32BufferAttribute(array,k));
  }
  geo.setAttribute('tb',new T.BufferAttribute(new Uint8Array(types.length*3),3));
  box.dispose();leaf.dispose();cap.dispose();
  const mesh=new T.Mesh(geo,mat);
  mesh.name='Hastane ve Opet kaldırımları';
  mesh.receiveShadow=true;
  scene.add(mesh);
  dayAPI.street=mesh;
}

const X=-812,Z=-2288,size=384,shapes=[];
export function dayBlock(r,h,base=0){
  if(r.length&&Math.abs(r[0][0]-X)<285&&Math.abs(r[0][1]-Z)<285) shapes.push([r,h,base]);
}
const sat=t=>Math.min(1,Math.max(0,t));
const near=([x,z])=>Math.abs(x-X)<214&&Math.abs(z-Z)<214;
function projection(h){
  const el=Math.max(.07,Math.sin(Math.PI*(h-5.6)/14.8))*Math.asin(.742/Math.hypot(.555,.742,.377));
  const az=Math.atan2(.555,.377)+(h-13)*.13,k=Math.min(2.6,1/Math.tan(el));
  return [-Math.sin(az)*k,-Math.cos(az)*k];
}
// One RGB light map for three sun positions, rasterized once during world setup.
// Base coordinates stay in map space even while the camera origin shifts vertically.
async function bake(phone,trees,lamps){
  const n=phone?768:1024,s=n/size;
  const make=()=>{const c=document.createElement('canvas');c.width=c.height=n;return c;};
  const canvas=make(),target=canvas.getContext('2d'),tmp=make(),g=tmp.getContext('2d');
  target.fillStyle='#000';target.fillRect(0,0,n,n);
  const crowns=trees.filter(near),poles=lamps.filter(near);
  const path=(p,dx=0,dz=0)=>{
    g.beginPath();g.moveTo(p[0][0]+dx,p[0][1]+dz);
    for(let i=1;i<p.length;i++)g.lineTo(p[i][0]+dx,p[i][1]+dz);
    g.closePath();
  };
  target.globalCompositeOperation='lighter';
  for(const [hour,color] of [[9,'#ff0000'],[13,'#00ff00'],[17,'#0000ff']]){
    g.resetTransform();g.clearRect(0,0,n,n);g.setTransform(s,0,0,s,n/2-X*s,n/2-Z*s);
    const [dx,dz]=projection(hour);
    g.fillStyle=g.strokeStyle=color;g.lineJoin='round';
    for(const [r,h,b] of shapes){
      if(!b){
        path(r);g.globalAlpha=.24;g.lineWidth=2.2;g.stroke();
        g.globalAlpha=.42;g.lineWidth=.65;g.stroke();g.globalAlpha=1;
      }
      path(r,h*dx,h*dz);g.fill();
      for(let i=0;i<r.length;i++){
        const [x,z]=r[i],[u,v]=r[(i+1)%r.length];
        g.beginPath();g.moveTo(x+b*dx,z+b*dz);g.lineTo(u+b*dx,v+b*dz);
        g.lineTo(u+h*dx,v+h*dz);g.lineTo(x+h*dx,z+h*dz);g.closePath();g.fill();
      }
    }
    g.globalAlpha=.86;g.lineWidth=.25;g.beginPath();
    for(const [x,z,a=0] of poles){
      g.moveTo(x,z);g.lineTo(x+dx*7,z+dz*7);g.lineTo(x+dx*7+Math.sin(a)*1.6,z+dz*7+Math.cos(a)*1.6);
    }
    g.stroke();
    for(const [x,z,t=1] of crowns){
      g.beginPath();g.moveTo(x,z);g.lineTo(x+dx*3*t,z+dz*3*t);g.stroke();
      g.beginPath();g.ellipse(x+dx*3.65*t,z+dz*3.65*t,t*2,t*1.62,Math.atan2(dz,dx),0,Math.PI*2);g.fill();
    }
    g.globalAlpha=1;target.drawImage(tmp,0,0);
    await new Promise(resolve=>setTimeout(resolve,0));
  }
  shapes.length=0;tmp.width=tmp.height=1;
  const tex=new T.CanvasTexture(canvas);
  tex.flipY=false;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;
  return tex;
}
// One mipmapped sample, R asphalt, G cut stone, B grass.
function aggregate(){
  const n=384,bytes=new Uint8ClampedArray(n*n*4);
  let state=817;
  const rand=()=>((state=Math.imul(1664525,state)+1013904223|0)>>>0)/4294967296;
  const shades=Array.from({length:48},()=>rand()*24-12);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=(x+n*y)*4,row=y>>5,xx=(x+48*(row%2))%n;
    const u=xx%96,v=y%32,noise=rand()+rand()-1,edge=Math.min(u,v,95-u,31-v);
    bytes[i]=127+noise*82+(rand()<.025?42:0);
    bytes[i+1]=edge===0?76:edge===1?212:185+shades[row*4+Math.floor(xx/96)]+noise*18;
    bytes[i+2]=130+noise*90+Math.sin(.49*x+1.57*y)*17;bytes[i+3]=255;
  }
  const tex=new T.DataTexture(new Uint8Array(bytes.buffer),n,n);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.anisotropy=2;tex.needsUpdate=true;return tex;
}
export const morning={
  dyPower:{value:0},dySun:{value:new T.Vector3()},dyMap:{value:null},dyStone:{value:null},
  dyTint:{value:new T.Vector3(1,1,1)}
};
const haze=new T.Color(0xabcffd),blue=new T.Color(0xc8e3ff),bounce=new T.Color(0xa09281),
  gold=new T.Color(0xffca88),clear=new T.Color(0xfff6e9);
export const dayAPI={
  enabled:true,weight:0,dx:0,dz:0,
  hospital(material,height){
    // One tile per floor, including the sill, reveal and recessed glazing.
    const old=material.map,tile=document.createElement('canvas');
    tile.width=256;tile.height=192;
    const ctx=tile.getContext('2d');
    function rect(x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
    rect(0,0,256,192,'#a5b0bd');
    rect(2,2,253,188,'#f1f3f4');
    rect(0,179,256,8,'#bac7cf');
    rect(0,183,256,3,'#51738a');
    rect(22,33,214,109,'#a7b0b8');
    rect(22,27,212,108,'#253947');
    const glass=ctx.createLinearGradient(35,28,62,131);
    glass.addColorStop(0,'#152433');glass.addColorStop(.39,'#3c5970');
    glass.addColorStop(.8,'#7393a6');glass.addColorStop(1,'#3c5464');
    rect(26,32,204,99,glass);
    for(const x of [75,127,179]){
      rect(x-2,31,5,102,'#273641');rect(x-2,31,1,102,'#d3dbe1');
    }
    rect(19,134,218,5,'#fff');rect(21,139,216,3,'#84909a');
    const map=new T.CanvasTexture(tile);
    map.wrapS=map.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
    map.offset.y=-4.5/height;map.anisotropy=2;
    this.facade={material,map,old};
  },
  async install(phone,trees,lamps){
    morning.dyStone.value=aggregate();
    morning.dyMap.value=await bake(phone,trees,lamps);
  },
  step(me,h,light,scene,sun,hemi,high){
    const d=Math.max(Math.abs(me.x-X),Math.abs(me.z-Z));
    const w=this.weight=morning.dyPower.value=!this.enabled||!morning.dyMap.value?0:light;
    if(this.street)this.street.visible=this.enabled&&d<470;
    const panel=this.facade;
    if(panel)panel.material.map=this.enabled?panel.map:panel.old;
    if(!w)return;
    const a=sat((13-h)/4),b=sat((h-13)/4);
    morning.dySun.value.set(a,1-a-b,b).multiplyScalar(high?0:1);
    const warm=sat((9-h)/2)+sat((h-16)/3);
    morning.dyTint.value.set(1+.22*warm,1-.035*warm,1-.24*warm);
    const [dx,dz]=projection(h);this.dx=dx;this.dz=dz;
    scene.fog.color.lerp(haze,w*.75);
    hemi.color.lerp(blue,w*.45);hemi.groundColor.lerp(bounce,w*.5);
    hemi.intensity*=1-.14*w;
    sun.color.lerp(warm>.01?gold:clear,w*(.46+.42*warm));sun.intensity*=1+.08*w;
  }
};

const zone=`
uniform float dyPower;
uniform vec3 dyTint;`;
export const dayHead=zone+`
uniform sampler2D dyMap,dyStone;
uniform vec3 dySun;`;
export const dayGround=`
if(dyPower>.001){
  vec2 p=vWP.xz;
  vec2 q=vec2(.975*p.x+.222*p.y,-.222*p.x+.975*p.y);
  if(vWN.y>.45){
    vec2 uv=(p+vec2(812.,2288.))/384.+.5;
    vec2 far=abs(uv-.5);
    float shade=vWP.y<.46?dot(texture2D(dyMap,uv).rgb,dySun)*(1.-smoothstep(.375,.5,max(far.x,far.y))):0.;
    float path=1.-step(.45,abs(vSurf-2.));
    float con=1.-step(.45,abs(vSurf-6.));
    float median=(1.-step(.011,abs(vWP.y-.263)))*max(con,step(vSurf,.5));
    // Coloured paving (running track, red brick, sand) and warm earth (beach, railway) keep their own hue.
    #ifdef USE_COLOR
    vec3 own=vColor.rgb;
    #else
    vec3 own=vec3(.1); /* phone Low: the terrain is one plain grey, with no colour per spot */
    #endif
    float hi=max(max(own.r,own.g),own.b);
    float dyed=smoothstep(.3,.4,1.-min(min(own.r,own.g),own.b)/max(hi,.001));
    path=max(path,median);
    vec3 detail=texture2D(dyStone,mix(p*.355,q/vec2(3.2,4.8),path)).rgb;
    float broad=texture2D(detTex,p*.056).r-.5;
    vec3 c=outgoingLight;
    if(abs(vSurf-1.)<.45)c=mix(c*vec3(.77,.83,.93),vec3(.088,.102,.122),.41)*(.75+.5*detail.r+.08*broad);
    else if(path>.5||con>.5){
      vec3 stone=vec3(.51,.5,.485)*(.18+1.12*detail.g+.073*broad);
      c=mix(c,stone,(path>.5?.91:.6)*(1.-dyed));
    }
    else if(abs(vSurf-4.5)<.99){
      float turf=abs(vSurf-4.)<.45?1.:1.-smoothstep(0.,.015,own.r-own.g);
      c=mix(c,vec3(.112,.188,.041)*(.56+.86*detail.b+.40*broad),.82*turf);
    }
    else if(abs(vSurf-3.)<.45)c*=vec3(.88,.93,1.04);
    c*=dyTint*mix(vec3(1.),vec3(.36,.46,.62),shade);
    outgoingLight=mix(outgoingLight,c,dyPower);
  }else if(abs(vWN.y)<.2 && vWP.y<.455){
    // The large cream strip is the wall of a sunken road.
    vec2 panel=vec2(q.y*.47,vWP.y*.89+.65);
    vec2 seam=abs(fract(panel+.5)-.5);
    float joint=min(seam.x,seam.y);
    float line=1.-smoothstep(.001,.012+fwidth(joint),joint);
    float weather=texture2D(dyStone,panel*.46).r;
    vec3 concrete=outgoingLight*vec3(.68,.74,.83)*(.86+.23*weather-.34*line);
    outgoingLight=mix(outgoingLight,concrete,dyPower*.86);
  }
}`;
export const wallHead=zone;
export const dayWall=`
if(dyPower>.001){
  float glass=smoothstep(.05,.32,texture2D(bnCurtain,vMapUv).r);
  vec2 bay=floor(vMapUv*vec2(bnCols,1.));
  float t=fract(dot(bay,vec2(.3137,.7151)));
  vec3 viewDir=normalize(cameraPosition-vWP);
  float rim=1.-abs(dot(viewDir,normalize(vWN)));
  float sky=smoothstep(-.27,.31,-viewDir.y+.06*t);
  vec3 pane=mix(vec3(.012,.032,.059),vec3(.121,.245,.398),sky)*(.8+.35*t)+.074*rim;
  vec3 wall=outgoingLight*vec3(1.055,1.033,1.005)*dyTint;
  wall*=.84+.16*smoothstep(.0,2.4,vWP.y);
  outgoingLight=mix(outgoingLight,mix(wall,pane,.76*glass),dyPower);
}`;
