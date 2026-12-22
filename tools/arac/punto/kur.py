import sys,os;sys.path.insert(0,'.');sys.dont_write_bytecode=True
from ag import *
from mathutils import Matrix,Vector
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;t0=time.time();cwd=os.getcwd()
CAMS=json.load(open('cam.json'))
def piksel(k,wh,X,L,Z):
    c=CAMS[k];y,pt,rl=c[3:6];C,S=np.cos,np.sin;f=np.array([C(pt)*C(y),C(pt)*S(y),S(pt)]);r=np.array([S(y),-C(y),0]);u=np.cross(r,f);r2=r*C(rl)+u*S(rl);u2=u*C(rl)-r*S(rl);F=np.exp(c[6])*1000
    w=np.stack([L,X,Z],1)-c[:3];d=w@f;return wh[0]/2+F*(w@r2)/d,wh[1]/2-F*(w@u2)/d
def resim(ad):
    im=bpy.data.images.load(cwd+'/'+ad);a=np.empty(len(im.pixels),np.float32);im.pixels.foreach_get(a);return im,a.reshape(im.size[1],im.size[0],4)
def lineer(h):v=[int(h[i:i+2],16)/255 for i in(1,3,5)];return tuple(c/12.92 if c<=.04045 else((c+.055)/1.055)**2.4 for c in v)
def mal(ad,c,r=.4,m=0,coat=0):
    M=bpy.data.materials.new(ad);M.use_nodes=True;b=next(n for n in M.node_tree.nodes if n.type=='BSDF_PRINCIPLED');b.inputs['Base Color'].default_value=(*lineer(c),1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m;b.inputs['Coat Weight'].default_value=coat;return M
# --- kasa
KABA=float(os.environ.get('KABA','.011'));BOL=int(os.environ.get('BOL','2'))
p,q,G=ag(KABA,yarim=True)
def bol(p,q):
    n=len(p);e=np.concatenate([q[:,[i,(i+1)%4]] for i in range(4)]);es=np.sort(e,1);k=es[:,0].astype(np.int64)*n+es[:,1];u,ix,inv=np.unique(k,return_index=True,return_inverse=True);mid=p[es[ix]].mean(1);c=p[q].mean(1);m=len(q);E_=inv.reshape(4,m)+n;Cn=np.arange(m)+n+len(u)
    return np.concatenate([p,mid,c]),np.concatenate([np.stack([q[:,i],E_[i],Cn,E_[(i-1)%4]],1) for i in range(4)])
for _ in range(BOL-1):p,q=bol(p,q)
def oturt(p,F,n=2,h=.01):
    for _ in range(n):
        e=1e-3;Gg=np.stack([(F(p+d)-F(p-d))/2/e for d in np.eye(3)*e],1);p=p-Gg*np.clip(F(p)/np.maximum((Gg*Gg).sum(1),.2),-h,h)[:,None]
    return p,Gg/np.maximum(np.linalg.norm(Gg,axis=1),1e-6)[:,None]
orta_=np.abs(p[:,0])<KABA*.3;FF=lambda q:alan(np.abs(q[:,0]),q[:,1],q[:,2]);p,N=oturt(p,FF,1);p[orta_,0]=0;N[orta_,0]=0;assert orta_.sum()>200 # yarisi hesaplanir, aynalanir
yr=len(p);yn=np.where(orta_,np.arange(yr),np.cumsum(~orta_)-1+yr);yA,yL,yZ=np.abs(p[:,0]),p[:,1],p[:,2];kuyu=np.maximum(ss(-.004,-.010,alan(yA,yL,yZ,False)),ss(-.7,-.85,N[:,2]));kuyu=np.concatenate([kuyu,kuyu[~orta_]])
N=np.concatenate([N,N[~orta_]*[-1,1,1]]);q=np.concatenate([q,yn[q][:,::-1]]);p=np.concatenate([p,p[~orta_]*[-1,1,1]])
X,L,Z=p.T;a=np.abs(X);nx,nl,nz=np.abs(N[:,0]),N[:,1],N[:,2]
px1=piksel('c1',(1600,1200),-a,L,Z);px2=piksel('c2',(1600,1060),-a,L,Z)
UV=dict(yan=((L+2.3)/4.6,1-((1.6-Z)+np.where(X>0,1.6,0))/3.2),ust=((a*1000+20)/900,1-(2.4-L)/4),on=((X+.9)/1.8,Z),arka=((X+.9)/1.8,Z/1.5),far=((px1[0]-815)/290,1-(px1[1]-725)/160),stop=((px2[0]-545)/170,1-(px2[1]-280)/210))
KAPI=dict(yan=ss(.25,.4,nx)*(Z<1.46),ust=ss(.2,.32,nz)*(Z>.6),on=ss(.15,.3,nl)*(L>1.6),arka=ss(.1,.25,-nl)*(L<-1.3),far=ss(1.5,1.55,L)*(a>.38)*(Z>.6)*1.,stop=(L<-1.3)*(a>.44)*(Z>.95)*1.)
IM={};der=np.zeros(len(p))
for k,(u,v) in UV.items():
    ir,A_=resim(f'p_{k}_r.png');io,O=resim(f'p_{k}_o.png');io.colorspace_settings.name='Non-Color';IM[k]=(ir,io);H,W=O.shape[:2];el=None
    for dx in(-.005,0,.005):
        for dy in(-.005,0,.005):
            s={'yan':(4.6,3.2),'ust':(.9,4),'on':(1.8,1),'arka':(1.8,1.5)}.get(k,(.65,.4));uu=np.clip(((u+dx/s[0])*W).astype(int),0,W-1);vv=np.clip(((v+dy/s[1])*H).astype(int),0,H-1);d=(O[vv,uu,2]-.5)*O[vv,uu,3];el=d if el is None else np.where(np.abs(d)<np.abs(el),d,el)
    ic=(u>0)&(u<1)&(v>0)&(v<1);der=der+el*ic*KAPI[k]*(1-kuyu)
der=np.sign(der)*np.maximum(np.abs(der)-.09,0);p=p+N*(np.clip(der,-.33,.2)*.055)[:,None]
o=nesne('kasa',p,q);me=o.data
def oz(ad,v):at=me.attributes.new(ad,'FLOAT','POINT');at.data.foreach_set('value',v.astype(np.float32))
for k,(u,v) in UV.items():
    at=me.attributes.new('uv_'+k,'FLOAT_VECTOR','POINT');at.data.foreach_set('vector',np.stack([u,v,u*0],1).astype(np.float32).ravel());oz('k_'+k,np.asarray(KAPI[k],float))
oz('kuyu',kuyu)
BOYA=os.environ.get('RENK','#f1f2f1');M=mal('boya',BOYA,.32,0,1);me.materials.append(M);nt=M.node_tree;nd,ln=nt.nodes,nt.links;bs=next(n for n in nd if n.type=='BSDF_PRINCIPLED');bs.inputs['Coat Roughness'].default_value=.03
def att(ad):n=nd.new('ShaderNodeAttribute');n.attribute_name=ad;return n
def mat(op,a_,b_):
    n=nd.new('ShaderNodeMath');n.operation=op
    for i,x in enumerate((a_,b_)):
        if hasattr(x,'links'):ln.new(x,n.inputs[i])
        else:n.inputs[i].default_value=x
    return n.outputs[0]
def karis(f,a_,b_):
    n=nd.new('ShaderNodeMix');n.data_type='RGBA';ln.new(f,n.inputs[0]);I=[i for i in n.inputs if i.type=='RGBA']
    for i,x in zip(I,(a_,b_)):
        if hasattr(x,'links'):ln.new(x,i)
        else:i.default_value=x
    return next(x for x in n.outputs if x.type=='RGBA')
renk=(*lineer(BOYA),1);ozl=(.32,0,.5,1);boyali=None
for k in('yan','ust','on','arka','far','stop'):
    uv=att('uv_'+k);g=att('k_'+k);T=[]
    for im in IM[k]:t=nd.new('ShaderNodeTexImage');t.image=im;t.extension='CLIP';t.interpolation='Linear';ln.new(uv.outputs['Vector'],t.inputs[0]);T.append(t)
    f=mat('MULTIPLY',T[0].outputs['Alpha'],g.outputs['Fac']);renk=karis(f,renk,T[0].outputs['Color']);ozl=karis(f,ozl,T[1].outputs['Color']);boyali=f if boyali is None else mat('MAXIMUM',boyali,f)
kk=att('kuyu').outputs['Fac'];renk=karis(kk,renk,(.004,.004,.005,1));ozl=karis(kk,ozl,(.9,0,.5,1));sp=nd.new('ShaderNodeSeparateColor');ln.new(ozl,sp.inputs[0])
ln.new(renk,bs.inputs['Base Color']);ln.new(sp.outputs[0],bs.inputs['Roughness']);ln.new(sp.outputs[1],bs.inputs['Metallic']);ln.new(mat('SUBTRACT',1,mat('MAXIMUM',boyali,kk)),bs.inputs['Coat Weight'])
bm=nd.new('ShaderNodeBump');bm.inputs['Strength'].default_value=.6;bm.inputs['Distance'].default_value=.006;ln.new(sp.outputs[2],bm.inputs['Height']);ln.new(bm.outputs[0],bs.inputs['Normal']);print('kasa',len(p),round(time.time()-t0,1))
# --- genel alan->ag
def cis(ad,fn,lo,hi,h,m):
    ax=[np.arange(l,u_+h,h) for l,u_ in zip(lo,hi)];Q=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3);f=fn(Q).reshape([len(x) for x in ax]).astype(np.float32);g=vdb.FloatGrid(1.0);g.copyFromArray(np.clip(f,-.05,.05));pp,qq=g.convertToQuads(isovalue=0);return nesne(ad,pp*h+[x[0] for x in ax],qq[:,::-1],m)
siyah=mal('siyah','#121315',.5);lastik=mal('lastik','#131314',.75);jant=mal('jant','#b9bdc0',.28,.85);koyu=mal('koyu','#1c1d1f',.6,.4);krom=mal('krom','#e6e8ea',.08,1);kirmizi=mal('kirmizi','#a01222',.2,0,1);beyaz=mal('beyaz','#f2f2ee',.35);ayna=mal('ayna','#c8d2d8',.02,1);boya2=mal('boya2',BOYA,.32,0,1);mavi=mal('mavi','#1b3fa0',.4);yazi=mal('yazi','#0b0b0c',.5)
# --- jant: X=dis yon(w), y,z duzlem
def jf(Q):
    w,y,z=Q.T;r=np.hypot(y,z);th=np.arctan2(z,y);n=18;tw=th+.10*np.sin(np.clip((r-.07)/.12,0,1)*np.pi)
    hf=(np.mod(tw*n/(2*np.pi)+.5,1)-.5)*2*np.pi/n*np.maximum(r,.05)
    yuz=np.interp(r,[0,.03,.06,.09,.13,.17,.19,.2],[-.018,-.018,-.02,-.021,-.016,-.012,-.012,-.010]);sirt=-.012*(1-np.clip(np.abs(hf)/.012,0,1)**2)*0
    disk=smax(w-yuz-sirt,yuz-.03-w,.004);s=np.interp(r,[.06,.085,.11,.14,.165,.185],[.012,.0085,.0065,.0068,.009,.014]);delik=smax(smax(s-np.abs(hf),.078-r,.012),r-.186,.012)
    f=smax(disk,-delik,.008);f=smax(f,r-.2,.003)
    for i in range(4):A=np.pi/4+i*np.pi/2;f=smax(f,.0105-np.hypot(y-.049*np.cos(A),z-.049*np.sin(A)),.003)
    kasnak=smax(smax(r-.205,np.interp(w,[-.16,-.02,0],[.196,.19,.198])-r,.003),np.abs(w+.08)-.082,.003);return np.minimum(f,kasnak)
jm=cis('jant',jf,(-.17,-.212,-.212),(.01,.212,.212),.0022,jant)
prof=[(.196,-.165),(.215,-.176),(.25,-.186),(.28,-.184),(.298,-.172),(.3045,-.15),(.306,-.1),(.3045,-.045),(.298,-.018),(.28,-.003),(.25,.001),(.215,-.008),(.2,-.016)]
n=96;c1_=Cs(*[(i,v[0]) for i,v in enumerate(prof)]);c2_=Cs(*[(i,v[1]) for i,v in enumerate(prof)]);t=np.linspace(0,len(prof)-1,61);R_,W_=c1_(t),c2_(t)
for wc in(-.055,-.085,-.115,-.145):R_=R_-.006*gs(W_-wc+.004,.0035)
an=np.linspace(0,2*np.pi,n,False);TP=np.stack([np.repeat(W_[None],n,0),np.cos(an)[:,None]*R_,np.sin(an)[:,None]*R_],-1).reshape(-1,3);m_=len(t);i,j=np.meshgrid(np.arange(n),np.arange(m_-1),indexing='ij');Qd=np.stack([i*m_+j,i*m_+j+1,((i+1)%n)*m_+j+1,((i+1)%n)*m_+j],-1).reshape(-1,4)
tm=nesne('lastik',TP,Qd,lastik)
def kopya(o_,s,L_):
    k=bpy.data.objects.new(o_.name,o_.data);sc.collection.objects.link(k);k.location=(s*.808,-L_,.306);k.rotation_euler=(0,0,0 if s>0 else np.pi);return k
def disk(r,d,loc,m,yon,seg=48):
    bpy.ops.mesh.primitive_cylinder_add(radius=r,depth=d,vertices=seg);o_=bpy.context.object;o_.data.materials.append(m);o_.rotation_euler=Vector(yon).to_track_quat('Z','Y').to_euler();o_.location=loc;b=o_.modifiers.new('b','BEVEL');b.width=min(d,.006)*.4;b.segments=3;return o_
for s in(-1,1):
    for L_ in(1.255,-1.255):
        kopya(jm,s,L_);kopya(tm,s,L_);disk(.185,.01,(s*.66,-L_,.306),siyah,(1,0,0));disk(.13,.022,(s*.735,-L_,.306),koyu,(1,0,0));y=(s,0,0);disk(.0225,.006,(s*.79,-L_,.306),beyaz,y);disk(.0175,.008,(s*.7905,-L_,.306),kirmizi,y)
for o_ in(jm,tm):bpy.data.objects.remove(o_)
# --- ayna
for s in(-1,1):
    c=np.array([.895,.60,.995])
    def af(Q):
        d=(Q-c)/[.128,.088,.079];d[:,0]=d[:,0]+.12*d[:,2]**2;f=((np.abs(d)**2.5).sum(1)**(1/2.5)-1)*.08;return smax(f,(c[1]-.042)-Q[:,1]-.12*(Q[:,0]-c[0]),.008)
    def cam_(Q):d=(Q-c-[0,-.040,0])/[.108,.008,.062];d[:,1]+=(.12*(Q[:,0]-c[0]))/.008;return((np.abs(d)**3).sum(1)**(1/3)-1)*.008
    def alt_(Q):
        A=np.array([.785,.70,.845]);B_=np.array([.87,.625,.945]);v=B_-A;h=np.clip(((Q-A)@v)/(v@v),0,1);d=(Q-A-h[:,None]*v)*[1,.62,1];f=np.linalg.norm(d,axis=1)-.026-.010*np.abs(h-.4);g=(Q-c-[0,-.004,-.022])/[.122,.086,.063];return smin(f,((np.abs(g)**2.5).sum(1)**.4-1)*.063,.02)
    for ad,fn,m in(('ayna',af,boya2),('ayna_cam',cam_,ayna),('ayna_alt',alt_,siyah)):
        o_=cis(ad,fn,(.72,.46,.78),(1.06,.80,1.1),.005,m)
        if s<0:o_.scale=(-1,1,1)
# --- arma, plaka, anten, egzoz
def yuzey(X_,L_,z_,on_=True):
    t=L_
    for _ in range(40):t-=(1 if on_ else -1)*float(alan(np.array([abs(X_)]),np.array([t]),np.array([z_]),False)[0])*.8
    e=1e-3;f=lambda l,z:float(alan(np.array([abs(X_)]),np.array([l]),np.array([z]),False)[0]);return t,((f(t+e,z_)-f(t-e,z_))/2/e,(f(t,z_+e)-f(t,z_-e))/2/e)
def metin(s,b,loc,yon,m,w=1,kal=.0012):
    cu=bpy.data.curves.new('y','FONT');cu.body=s;cu.size=b;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=kal;cu.offset=b*.018;o_=bpy.data.objects.new('y',cu);sc.collection.objects.link(o_);cu.materials.append(m);o_.location=loc;v=Vector(yon).normalized();u=Vector((0,0,1));u=(u-v*u.dot(v)).normalized();r_=u.cross(v);o_.matrix_world=Matrix.Translation(loc)@Matrix((r_,u,v)).transposed().to_4x4()@Matrix.Diagonal((w,1,1,1));return o_
for on_,z_,r_ in((True,.592,.047),(False,.902,.043)):
    L_,(gl,gz)=yuzey(0,2.2 if on_ else -1.83,z_,on_);v=Vector((0,-gl,gz)).normalized();P=Vector((0,-L_,z_));disk(r_,.018,P+v*.004,krom,v);disk(r_*.84,.02,P+v*.0045,kirmizi,v);metin('FIAT',r_*.72,P+v*.0148,v,beyaz,.78)
for on_,z_ in((True,.462),(False,.545)):
    L_,_=yuzey(0,2.2 if on_ else -1.9,z_,on_);v=Vector((0,-1 if on_ else 1,0));P=Vector((0,-L_,z_))+v*(.012 if on_ else 0.004)
    def kutu(w,h,d,c,m):bpy.ops.mesh.primitive_cube_add(size=1);o_=bpy.context.object;o_.scale=(w,d,h);o_.location=c;o_.data.materials.append(m);return o_
    kutu(.535,.127,.012,P,siyah);kutu(.52,.112,.014,P+v*.001,beyaz);sg=-1 if not on_ else 1;kutu(.04,.112,.0145,P+v*.0012+Vector((-.24*sg,0,0)),mavi);metin('34 BDZ 34',.105,P+v*.0085+Vector((.02*sg,0,0)),v,yazi,.86,.0006);metin('TR',.026,P+v*.009+Vector((-.24*sg,0,-.03)),v,beyaz,1,.0004)
bpy.ops.mesh.primitive_cone_add(radius1=.0035,radius2=.0018,depth=.40);o_=bpy.context.object;o_.data.materials.append(siyah);o_.rotation_euler=(-.62,0,0);z_=float(ust(np.array([0.]),np.array([-1.18]))[0]);o_.location=(0,1.18+.2*np.sin(.62)+.01,z_+.2*np.cos(.62)+.02)
cis('anten',lambda Q:smax(np.hypot(Q[:,0]/.6,(Q[:,1]+1.18+(Q[:,2]-z_)*.6))-.03+.62*np.maximum(Q[:,2]-z_,0),z_-.01-Q[:,2],.003),(-.03,-1.26,z_-.02),(.03,-1.13,z_+.05),.0025,siyah)
disk(.024,.16,(-.46,1.75,.22),koyu,(0,1,.05))
bpy.ops.wm.save_as_mainfile(filepath=cwd+'/punto.blend',compress=True);print('kuruldu',round(time.time()-t0,1))
