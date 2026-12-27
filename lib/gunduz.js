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

const sat=t=>Math.min(1,Math.max(0,t));
const X=-812,Z=-2288;
/* ---------- SHADOWS ----------
   Terrain only moves things up and down on screen, so a shadow has a fixed place on the flat map. Two top-down
   pictures hold them; every lit material reads the first one, the ground reads both:
   - dyShM, buildings, trees and lamps: left half close and sharp, right half the whole view. Redrawn only when the
     player has moved on or the sun has turned. R: square root of the height the shadow reaches at that spot, so
     walls, cars and people know if they stand in it. G: how dark the ground is (with a soft line at wall feet).
   - dyDn, cars and people near the camera from their own shapes, every frame (not on High, which has a shadow map).
   Overlapping casters keep the maximum: two shadows on one spot are never darker than one. */
const CELL=256,TOP=200,cells=new Map(),shapes=[];
export function dayBlock(r,h,base=0){ if(r.length>2)shapes.push([r,h,base]); }
function projection(h){
  const el=Math.max(.07,Math.sin(Math.PI*(h-5.6)/14.8))*Math.asin(.742/Math.hypot(.555,.742,.377));
  const az=Math.atan2(.555,.377)+(h-13)*.13,k=Math.min(2.6,1/Math.tan(el));
  return [-Math.sin(az)*k,-Math.cos(az)*k];
}
function cellAt(x,z){
  const i=Math.floor(x/CELL),j=Math.floor(z/CELL),k=i+','+j;
  let c=cells.get(k);
  if(!c)cells.set(k,c={x:(i+.5)*CELL,z:(j+.5)*CELL,top:12,shapes:[],trees:[],lamps:[],mesh:null});
  return c;
}
// tree kinds: [height of the crown's middle, shape code]. 0-1 round, 2 pointed, 3 palm, 4 beach umbrella
const KINDS=[[3.65,2],[3.65,2],[4.1,3],[6.3,4],[2.3,5]];
/* aP: x, z, metres pushed along the sun, height the shadow still has there. aQ: u, v, darkness (1.5 = pole, 2+ = crown shape), seed */
function cellMesh(c,mat){
  const P=[],Q=[],I=[];
  const v=(x,z,s,h,u=0,w=0,g=1,q=0)=>{P.push(x-c.x,z-c.z,s,h);Q.push(u,w,g,q);return P.length/4-1;};
  const quad=(a,b,d,e)=>I.push(a,b,d,a,d,e);
  for(const [r,h,b] of c.shapes){
    const n=r.length,at=P.length/4;
    for(const [x,z] of r){v(x,z,b,h-b||2.2);v(x,z,h,b?2.2:0);}
    for(let i=0;i<n;i++){const k=(i+1)%n;quad(at+2*i,at+2*k,at+2*k+1,at+2*i+1);}
    let caps=[];
    try{caps=T.ShapeUtils.triangulateShape(r.map(q=>new T.Vector2(q[0],q[1])),[]);}catch{}
    for(const t of caps)I.push(...t.map(i=>at+2*i+(b?1:0)));
    if(!b)for(let i=0;i<n;i++){
      const [x,z]=r[i],[u,w]=r[(i+1)%n],l=Math.hypot(u-x,w-z);
      if(l<.4)continue;
      const nx=(z-w)/l*1.3,nz=(u-x)/l*1.3;
      const m=v(x,z,0,0,0,0,.42),o=v(u,w,0,0,0,0,.42);
      quad(m,o,v(u+nx,w+nz,0,0,0,0,0),v(x+nx,z+nz,0,0,0,0,0));
      quad(m,o,v(u-nx,w-nz,0,0,0,0,0),v(x-nx,z-nz,0,0,0,0,0));
    }
  }
  for(const [x,z,t=1,kind] of c.trees){
    const [up,g]=KINDS[kind]||KINDS[0],s=Math.min(up,kind>2?9:3)*t;
    quad(...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,w])=>v(x,z,up*t,t,u,w,g,x*.7+z)));
    quad(v(x,z,0,s,0,-.15,1.5),v(x,z,0,s,0,.15,1.5),v(x,z,s,0,0,.15,1.5),v(x,z,s,0,0,-.15,1.5));
  }
  for(const [x,z,a=0] of c.lamps){
    quad(v(x,z,0,1,0,-.1,1.5),v(x,z,0,1,0,.1,1.5),v(x,z,6.7,0,0,.1,1.5),v(x,z,6.7,0,0,-.1,1.5));
    const u=x+Math.sin(a)*1.75,w=z+Math.cos(a)*1.75,ox=Math.cos(a)*.11,oz=-Math.sin(a)*.11;
    quad(v(x+ox,z+oz,6.7,0),v(x-ox,z-oz,6.7,0),v(u-ox,w-oz,6.7,0),v(u+ox,w+oz,6.7,0));
  }
  const g=new T.BufferGeometry();
  g.setAttribute('aP',new T.Float32BufferAttribute(P,4));
  g.setAttribute('aQ',new T.Float32BufferAttribute(Q,4));
  g.setIndex(I);
  const m=new T.Mesh(g,mat);
  m.position.set(c.x,0,c.z);m.frustumCulled=false;m.updateMatrixWorld();m.matrixAutoUpdate=false;
  return m;
}
const flat={depthTest:false,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false,
  blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor};
/* a texture kept in ShaderLib uniforms is cloned per material and refused if it is a render target: share the one object */
function target(w,h,samples=0){
  const rt=new T.WebGLRenderTarget(w,h,{format:T.RGFormat,depthBuffer:false,samples,generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
  rt.texture.isRenderTargetTexture=false;rt.texture.clone=()=>rt.texture;
  return rt;
}
const room=()=>{const s=new T.Scene();s.background=new T.Color(0);return s;};
const cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
function draw(renderer,scene,rt){
  const old=renderer.getRenderTarget();
  renderer.setRenderTarget(rt);renderer.render(scene,cam);renderer.setRenderTarget(old);
}
const still={
  rt:target(2,1),scene:null,uD:{value:new T.Vector2()},uV:{value:new T.Vector3()},
  near:{x:1e9,z:1e9,half:96,go:7,dx:0,dz:0,turn:.004,side:0},far:{x:1e9,z:1e9,half:512,go:40,dx:0,dz:0,turn:.02,side:1},
  setup(phone){
    const n=1024;
    if(phone)this.far.half=360;
    this.n=n;this.rt.setSize(2*n,n);this.rt.scissorTest=true;this.scene=room();
    this.mat=new T.ShaderMaterial({...flat,uniforms:{uD:this.uD,uV:this.uV},vertexShader:`attribute vec4 aP,aQ; varying vec4 vQ; varying float vH; uniform vec2 uD; uniform vec3 uV;
      void main(){
        vec2 p=aP.xy+modelMatrix[3].xz+aP.z*uD, d=normalize(uD), o=vec2(-d.y,d.x);
        vQ=aQ; vH=aP.w;
        if(aQ.z>1.9){ float k=length(uD);
          vec2 r=aQ.z<2.5?vec2(2.,1.75):aQ.z<3.5?vec2(.7+2.4*k,.95):aQ.z<4.5?vec2(3.):vec2(1.5);
          p+=aP.w*(d*aQ.x*r.x+o*aQ.y*r.y);
          vH=aQ.z<3.5?max(0.,aP.w*(1.7-aQ.x*r.x/k)):1.8; }
        else if(aQ.z>1.4) p+=o*aQ.y;
        gl_Position=vec4((p-uV.xy)*uV.z,0.,1.);
      }`,fragmentShader:`varying vec4 vQ; varying float vH;
      void main(){
        float g=min(vQ.z,1.);
        if(vQ.z>4.5){ g=1.-smoothstep(.94,1.,length(vQ.xy)); if(g<.02) discard; }
        else if(vQ.z>3.5){ float r=length(vQ.xy),a=abs(fract((atan(vQ.y,vQ.x)+vQ.w)*1.4324)-.5)*.698;
          g=(1.-smoothstep(.09,.16,r*(.349-a)*(1.+.8*r)))*(1.-smoothstep(.9,1.,r))*.95; if(g<.02) discard; }
        else if(vQ.z>1.9){ float a=atan(vQ.y,vQ.x),r=length(vQ.xy)+.09*sin(a*5.+vQ.w)+.06*sin(a*11.-vQ.w*3.);
          float leaf=sin(vQ.x*9.+vQ.w)*sin(vQ.y*8.-vQ.w*2.);
          g=smoothstep(1.02,.8,r)*(.92-.3*smoothstep(.45,.9,leaf)); if(g<.02) discard; }
        gl_FragColor=vec4(sqrt(max(vH,0.)/${TOP}.),g,0.,1.);
      }`});
  },
  view(renderer,w,me,dx,dz){
    const snap=2*w.half/this.n,moved=Math.max(Math.abs(me.x-w.x),Math.abs(me.z-w.z))>w.go;
    if(!moved&&Math.hypot(dx-w.dx,dz-w.dz)<w.turn)return false;
    if(moved){w.x=Math.round(me.x/snap)*snap;w.z=Math.round(me.z/snap)*snap;}
    if(moved&&w.side)this.wait=[...cells.values()].filter(c=>!c.mesh&&Math.max(Math.abs(c.x-w.x),Math.abs(c.z-w.z))<w.half+650);
    w.dx=dx;w.dz=dz;
    const reach=Math.hypot(dx,dz);
    for(const c of cells.values()){
      const d=Math.max(Math.abs(c.x-w.x),Math.abs(c.z-w.z))-w.half-CELL/2;
      const on=d<Math.min(300,c.top*reach)+60;
      if(on&&!c.mesh)this.scene.add(c.mesh=cellMesh(c,this.mat));
      if(c.mesh){
        c.mesh.visible=on;
        if(w.side&&d>900){this.scene.remove(c.mesh);c.mesh.geometry.dispose();c.mesh=null;}
      }
    }
    this.uD.value.set(dx,dz);this.uV.value.set(w.x,w.z,1/w.half);
    this.rt.viewport.set(w.side*this.n,0,this.n,this.n);this.rt.scissor.copy(this.rt.viewport);
    draw(renderer,this.scene,this.rt);
    SH[w.side?1:0].set([w.x,w.z,.5/w.half,0]);
    return true;
  },
  wait:[],
  /* one picture per frame at most, the close one first. Blocks further on are prepared one per frame, before they are needed */
  step(renderer,me,dx,dz){
    if(this.owner!==renderer){this.owner=renderer;renderer.domElement.addEventListener('webglcontextrestored',()=>{this.near.x=this.far.x=1e9;});}
    const c=this.wait.pop();
    if(c&&!c.mesh)this.scene.add(c.mesh=cellMesh(c,this.mat));
    this.view(renderer,this.near,me,dx,dz)||this.view(renderer,this.far,me,dx,dz);
  }
};
// Limbs of a character as rounded sticks between two bones: [from, to, radius, lengthen]
const LIMBS=[['pelvis','neck_01',.17,0],['neck_01','Head',.1,.17],['upperarm_l','upperarm_r',.09,0],['thigh_l','thigh_r',.12,0],
  ...['l','r'].flatMap(k=>[['upperarm_'+k,'lowerarm_'+k,.06,0],['lowerarm_'+k,'hand_'+k,.05,.1],['thigh_'+k,'calf_'+k,.09,0],['calf_'+k,'foot_'+k,.065,0],['foot_'+k,'ball_'+k,.05,.05]])];
const moving={
  rt:target(1,1,4),scene:null,uD:{value:new T.Vector2()},uV:{value:new T.Vector3()},cars:{},STICKS:520,CARS:24,
  setup(phone){
    const n=phone?512:1024;this.half=phone?22:32;
    this.n=n;this.rt.setSize(n,n);this.scene=room();
    const g=new T.InstancedBufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    g.setAttribute('aL',new T.InstancedBufferAttribute(this.L=new Float32Array(this.STICKS*4),4).setUsage(T.DynamicDrawUsage));
    g.setAttribute('aR',new T.InstancedBufferAttribute(this.R=new Float32Array(this.STICKS),1).setUsage(T.DynamicDrawUsage));
    const uniforms={uD:this.uD,uV:this.uV};
    this.sticks=new T.Mesh(g,new T.ShaderMaterial({...flat,uniforms,
      vertexShader:`attribute vec4 aL; attribute float aR; varying vec2 vP; varying vec2 vS; uniform vec3 uV;
      void main(){
        vec2 a=aL.xy-uV.xy,b=aL.zw-uV.xy,d=b-a; float l=length(d),r=aR+${(1/(n/(2*this.half))).toFixed(4)}; d=l>1e-4?d/l:vec2(1.,0.);
        vP=vec2(position.x*(l*.5+r),position.y*r); vS=vec2(l*.5,aR);
        gl_Position=vec4(((a+b)*.5+d*vP.x+vec2(-d.y,d.x)*vP.y)*uV.z,0.,1.);
      }`,
      fragmentShader:`varying vec2 vP; varying vec2 vS;
      void main(){ float d=length(vec2(max(abs(vP.x)-vS.x,0.),vP.y))-vS.y; float c=clamp(.5-d*${(n/(2*this.half)).toFixed(2)},0.,1.); gl_FragColor=vec4(c,0.,0.,1.); }`}));
    this.sticks.frustumCulled=false;this.scene.add(this.sticks);
    this.carM=new T.ShaderMaterial({...flat,uniforms,
      vertexShader:`attribute vec3 aC; uniform vec2 uD; uniform vec3 uV;
      void main(){ vec3 p=position; float s=sin(aC.z),c=cos(aC.z);
        gl_Position=vec4((aC.xy-uV.xy+vec2(p.x*c+p.z*s,p.z*c-p.x*s)+max(p.y,0.)*uD)*uV.z,0.,1.); }`,
      fragmentShader:'void main(){ gl_FragColor=vec4(1.,0.,0.,1.); }'});
  },
  car(ty,CARG){
    let c=this.cars[ty];
    if(c)return c;
    const far=CARG[ty]?.distanceModel;
    if(!far)return null;
    const parts=[far.paint,far.rest],g=new T.InstancedBufferGeometry(),pos=[],ind=[];
    for(const q of parts){const at=pos.length/3,a=q.attributes.position;for(let i=0;i<a.array.length;i++)pos.push(a.array[i]);for(const i of q.index.array)ind.push(at+i);}
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(ind);
    const data=new Float32Array(this.CARS*3);
    g.setAttribute('aC',new T.InstancedBufferAttribute(data,3).setUsage(T.DynamicDrawUsage));
    const mesh=new T.Mesh(g,this.carM);mesh.frustumCulled=false;this.scene.add(mesh);
    return this.cars[ty]={mesh,data,n:0};
  },
  stick(ax,az,bx,bz,r){ if(this.k<this.STICKS){this.L.set([ax,az,bx,bz],this.k*4);this.R[this.k++]=r;} },
  person(g,x,y,z,yaw,dx,dz){
    const B=g?.userData?.rig?.bones,m=g?.matrixWorld?.elements;
    if(!B||!B.pelvis){this.stick(x,z,x+dx*1.6,z+dz*1.6,.2);return;}
    const at=n=>{const e=B[n]?.matrixWorld.elements;return e&&[e[12]-m[12],Math.max(0,e[13]-m[13]),e[14]-m[14]];};
    for(const [a,b,r,more] of LIMBS){
      const p=at(a),q=at(b);
      if(!p||!q)continue;
      if(more){const l=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])||1;for(let i=0;i<3;i++)q[i]+=(q[i]-p[i])/l*more;}
      this.stick(x+p[0]+p[1]*dx,z+p[2]+p[1]*dz,x+q[0]+q[1]*dx,z+q[2]+q[1]*dz,r);
    }
  },
  bike(x,z,yaw,dx,dz,S){
    const s=Math.sin(yaw),c=Math.cos(yaw),at=(f,h)=>[x+s*f+dx*h,z+c*f+dz*h];
    for(const [f,h,g,j,r] of [[S.f-.3,.3,S.f-.3,.3,.3],[S.r+.3,.3,S.r+.3,.3,.3],[S.r+.4,.7,S.f-.55,.5,.2],[S.f-.5,.4,S.f-.7,1.05,.09]])this.stick(...at(f,h),...at(g,j),r);
  },
  step(list,ort,dx,dz){
    const P=morning.dyDnP.value,on=list.length>0;
    P[3]=0;
    if(!on)return;
    const e=ort.camera.matrixWorld.elements,c=ort.camera.position,l=Math.hypot(e[8],e[10])||1,step=2*this.half/this.n;
    const cx=Math.round((c.x-e[8]/l*this.half*.62)/step)*step,cz=Math.round((c.z-e[10]/l*this.half*.62)/step)*step;
    this.k=0;for(const t in this.cars)this.cars[t].n=0;
    for(let i=0;i<list.length;i+=7){
      const x=list[i+2],y=list[i+3],z=list[i+4],yaw=list[i+5];
      if(Math.max(Math.abs(x-cx),Math.abs(z-cz))>this.half+5)continue;
      if(list[i]==='kisi'){this.person(list[i+1],x,y,z,yaw,dx,dz);continue;}
      const S=ort.CAR_SPECS[list[i+1]],m=!S.moto&&this.car(list[i+1],ort.CARG);
      if(m){if(m.n<this.CARS)m.data.set([x,z,yaw],3*m.n++);}
      else this.bike(x,z,yaw,dx,dz,S);
    }
    const up=(a,n)=>{a.clearUpdateRanges();a.addUpdateRange(0,n*a.itemSize);a.needsUpdate=true;};
    const g=this.sticks.geometry;g.instanceCount=this.k;this.sticks.visible=this.k>0;
    if(this.k){up(g.attributes.aL,this.k);up(g.attributes.aR,this.k);}
    for(const t in this.cars){const {mesh,n}=this.cars[t];mesh.visible=n>0;mesh.geometry.instanceCount=n;if(n)up(mesh.geometry.attributes.aC,n);}
    this.uD.value.set(dx,dz);this.uV.value.set(cx,cz,1/this.half);
    draw(ort.renderer,this.scene,this.rt);
    P.set([cx,cz,.5/this.half,1]);
  }
};
/* near window, far window: centre x, z, 1/size. sun: metres of shadow per metre of height, strength, start of the ray (m up) */
const SH=[new Float32Array([0,0,0,0]),new Float32Array([0,0,0,0])],SUN=new Float32Array(4);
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
  dyPower:{value:0},dyStone:{value:null},dyDn:{value:moving.rt.texture},dyDnP:{value:new Float32Array(4)},
  dyShM:{value:still.rt.texture},dyShA:{value:SH[0]},dyShB:{value:SH[1]},dySun:{value:SUN},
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
  golge:true,renderer:null,
  install(phone,trees,lamps,renderer,more=[]){
    morning.dyStone.value=aggregate();
    this.renderer=renderer||null;
    for(const q of shapes){
      const r=q[0];let x=0,z=0;
      for(const p of r){x+=p[0];z+=p[1];}
      const c=cellAt(x/r.length,z/r.length);c.shapes.push(q);c.top=Math.max(c.top,q[1]);
    }
    shapes.length=0;
    for(const t of [...trees,...more])cellAt(t[0],t[1]).trees.push(t);
    for(const l of lamps)cellAt(l[0],l[1]).lamps.push(l);
    still.setup(phone);moving.setup(phone);
  },
  /* cars and people: called every frame before step (game.js temasCiz), never on High */
  golgeCiz(list,ort){
    this.renderer||=ort.renderer;
    if(moving.scene)moving.step(list,ort,this.dx,this.dz);
  },
  step(me,h,light,scene,sun,hemi){
    const d=Math.max(Math.abs(me.x-X),Math.abs(me.z-Z));
    const w=this.weight=morning.dyPower.value=!this.enabled||!still.scene?0:light;
    if(this.street)this.street.visible=this.enabled&&d<470;
    const panel=this.facade;
    if(panel)panel.material.map=this.enabled?panel.map:panel.old;
    SUN[2]=w&&this.golge!==false&&this.renderer?w:0;
    if(!w)return;
    const warm=sat((9-h)/2)+sat((h-16)/3);
    morning.dyTint.value.set(1+.22*warm,1-.035*warm,1-.24*warm);
    const [dx,dz]=projection(h);this.dx=dx;this.dz=dz;
    if(SUN[2]){still.step(this.renderer,me,dx,dz);SUN[0]=dx;SUN[1]=dz;SUN[3]=1.1/Math.hypot(dx,dz);}
    scene.fog.color.lerp(haze,w*.75);
    hemi.color.lerp(blue,w*.45);hemi.groundColor.lerp(bounce,w*.5);
    hemi.intensity*=1-.14*w;
    /* phones have no sky image to light the shaded sides: the sunlit street throws its light back up instead */
    if(!scene.environment){hemi.intensity*=1+.3*w;hemi.groundColor.multiplyScalar(1+.7*w);}
    sun.color.lerp(warm>.01?gold:clear,w*(.46+.42*warm));sun.intensity*=1+.08*w;
  }
};

const zone=`
uniform float dyPower;
uniform vec3 dyTint;`;
/* Every lit material: the sun does not reach what stands in a building's or a tree's shadow. The point is moved a
   little up its own sun ray first, so a wall does not shade itself. On High the real shadow map rules close by. */
{
  const C=T.ShaderChunk,put=(k,a,b)=>{if(!C[k].includes(a))throw Error('gunduz: '+k);C[k]=C[k].replace(a,b);};
  C.shadowmap_pars_vertex+='\nvarying vec3 vDyP;\n';
  C.shadowmap_vertex+=`
{ vec4 q=vec4(transformed,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;
#endif
vDyP=(modelMatrix*q).xyz;
#ifdef NOTERR
vDyP.y=1.; /* already lifted by the terrain: its height above the street is not known here */
#endif
}
`;
  C.shadowmap_pars_fragment+=`
varying vec3 vDyP;
uniform sampler2D dyShM;
uniform vec4 dyShA,dyShB,dySun;
vec2 dyRead(vec2 p){
  vec2 u=(p-dyShA.xy)*dyShA.z,a=abs(u);
  float k=1.;
  if(max(a.x,a.y)<.495)u.x=u.x*.5+.25;
  else{ u=(p-dyShB.xy)*dyShB.z;a=abs(u);k=1.-smoothstep(.44,.495,max(a.x,a.y));u=vec2(clamp(u.x,-.498,.498)*.5+.75,u.y); }
  vec2 t=texture2D(dyShM,vec2(u.x,u.y+.5)).rg*k;
  return vec2(t.x*t.x*${TOP}.,t.y);
}
float dyBlock(vec3 p){
  p.xz-=dySun.xy*dySun.w;p.y+=dySun.w;
  return dySun.z*smoothstep(0.,.6,dyRead(p.xz).x-p.y);
}
`;
  put('lights_fragment_begin','#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )',`float dyReal=1.,dyEdge=1.,dyLit=1.;
#ifndef DY_GROUND
if(dySun.z>.001)dyLit=1.-dyBlock(vDyP);
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )`);
  const i=C.lights_fragment_begin.indexOf('directionalLight = directionalLights[ i ];'),head=C.lights_fragment_begin.slice(0,i);
  let tail=C.lights_fragment_begin.slice(i);
  const real='directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow(',call='RE_Direct( directLight,';
  if(!tail.includes(real)||!tail.includes(call))throw Error('gunduz: directional light');
  tail=tail.replace(real,`if(receiveShadow){vec2 e=abs(vDirectionalShadowCoord[ i ].xy/vDirectionalShadowCoord[ i ].w-.5);dyEdge=smoothstep(.43,.49,max(e.x,e.y));}
		dyReal = ( directLight.visible && receiveShadow ) ? getShadow(`)
    .replace(call,`#ifdef DY_GROUND
		directLight.color *= mix( dyReal, 1., dyPower );
		#else
		directLight.color *= dyReal*mix( 1., dyLit, dyEdge );
		#endif
		`+call);
  C.lights_fragment_begin=head+tail;
  for(const k in T.ShaderLib){const u=T.ShaderLib[k].uniforms;if(u&&u.directionalLights)for(const n of ['dyShM','dyShA','dyShB','dySun'])u[n]=morning[n];}
}
export const dayHead='#define DY_GROUND'+zone+`
uniform sampler2D dyStone,dyDn;
uniform vec4 dyDnP;`;
export const dayGround=`
if(dyPower>.001){
  vec2 p=vWP.xz;
  vec2 q=vec2(.975*p.x+.222*p.y,-.222*p.x+.975*p.y);
  if(vWN.y>.45){
    float shade=0.;
    if(dySun.z>.001)shade=vWP.y<.6?dyRead(p).y:dyBlock(vWP);
    shade*=dyEdge;
    shade=max(shade,1.-dyReal);
    if(dyDnP.w>.5){
      vec2 u=(p-dyDnP.xy)*dyDnP.z,a=abs(u);
      float k=1.-smoothstep(.42,.5,max(a.x,a.y));
      if(k>0.)shade=max(shade,k*texture2D(dyDn,u+.5).r);
    }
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
