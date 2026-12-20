// Offline depth-buffer inspection of the actual meshes, without WebGL or browser storage.
module.exports=(T,specs,models)=>{
 const w=310,h=178,W=4*w,H=6*h,zlib=require('node:zlib'),stride=W*3+1,out=Buffer.alloc(stride*H,189);
 for(let i=0;i<H;i++)out[i*stride]=0;
 let k=0;
 for(const [type,g] of Object.entries(models)){
  const s=specs[type]; if(s.moto)continue;
  for(const open of [true,false]){
   const ox=k%4*w,oy=Math.floor(k++/4)*h,depth=new Float32Array(w*h).fill(2);
   const cam=new T.PerspectiveCamera(open?54:71,w/h,.035,15),[,hy,dz]=g.seats[0];
   if(open){cam.position.set(2.52,s.belt+.43,dz-.77);cam.lookAt(.45,s.belt-.09,dz+.23)}
   else{cam.position.set(.36,Math.max(hy+.03,Math.min(s.belt+.27,(s.hIn??9)-.1)),dz+.06);cam.lookAt(.36,cam.position.y-.21,dz+1)}
   cam.updateMatrixWorld();
   for(const geo of [g.paint,g.detail,g.inside,g.swheel]){
    const {position:p,color:c,pid,phg}=geo.attributes;
    const vertex=i=>{
     const v=new T.Vector3().fromBufferAttribute(p,i);
     if(geo===g.swheel)v.applyMatrix4(g.sw.M);
     if(open&&pid&&[1,12].includes(pid.getX(i))){
       const a=new T.Vector3(phg.getX(i),0,phg.getY(i));
       v.sub(a).applyAxisAngle(new T.Vector3(0,1,0),-1.15).add(a);
     }
     v.project(cam);v.x=(1+v.x)*w/2;v.y=(1-v.y)*h/2;return v;
    };
    for(let i=0;i<p.count;i+=3){
     const a=vertex(i),b=vertex(i+1),d=vertex(i+2);
     if(Math.min(a.z,b.z,d.z)<-1||Math.max(a.z,b.z,d.z)>1)continue;
     const l=Math.max(0,Math.ceil(Math.min(a.x,b.x,d.x))),r=Math.min(w-1,Math.max(a.x,b.x,d.x)),t=Math.max(0,Math.ceil(Math.min(a.y,b.y,d.y))),u=Math.min(h-1,Math.max(a.y,b.y,d.y));
     if(l>r||t>u)continue;
     const det=(b.x-a.x)*(d.y-a.y)-(b.y-a.y)*(d.x-a.x);if(!det)continue;
     const n=geo.attributes.normal,light=.65+.48*Math.abs(n.getY(i))+.21*n.getX(i);
     const rgb=(c?new T.Color().fromBufferAttribute(c,i):new T.Color('#2382bd')).multiplyScalar(light*1.65).convertLinearToSRGB().toArray().map(v=>Math.min(255,v*255));
     for(let y=t;y<=u;y++)for(let x=l;x<=r;x++){
      const f=((x-a.x)*(d.y-a.y)-(y-a.y)*(d.x-a.x))/det,j=((y-a.y)*(b.x-a.x)-(x-a.x)*(b.y-a.y))/det;
      if(f<0||j<0||f+j>1)continue;
      const z=a.z+(b.z-a.z)*f+(d.z-a.z)*j;
      if(depth[y*w+x]<=z)continue;
      depth[y*w+x]=z;out.set(rgb,(oy+y)*stride+1+3*(ox+x));
     }
    }
   }
  }
 }
 const num=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
 const chunk=(s,b)=>{const v=Buffer.concat([Buffer.from(s),b]);return Buffer.concat([num(b.length),v,num(zlib.crc32(v))])};
 require('node:fs').writeFileSync('cars-preview.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([num(W),num(H),Buffer.from([8,2,0,0,0])])),chunk('IDAT',zlib.deflateSync(out)),chunk('IEND',Buffer.alloc(0))]));
}
