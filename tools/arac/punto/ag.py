# alan -> ag + fotograf kamerasindan cizim
import bpy,sys,json,numpy as np,openvdb as vdb,importlib,time
sys.path.insert(0,'.');sys.dont_write_bytecode=True
from alan import *
def ag(h=.012,kemer=True,yarim=False):
    X=np.arange(h/2,.95,h);X=np.concatenate([-X[::-1],X]);Y=np.arange(-2.1,2.35+h,h);Z=np.arange(.08,1.6,h);n=len(X)//2
    A,L,ZZ=np.meshgrid(X[n:],Y,Z,indexing='ij');f=alan(A,L,ZZ,kemer).astype(np.float32);f=np.concatenate([f[::-1],f])
    g=vdb.FloatGrid(1.0);g.copyFromArray(np.clip(f,-.1,.1));p,q=g.convertToQuads(isovalue=0);p=p*h+[X[0],Y[0],Z[0]]
    if yarim:k=(p[q][:,:,0]>-h*.3).all(1);q=q[k];kul=np.unique(q);yn=np.zeros(len(p),int);yn[kul]=np.arange(len(kul));p=p[kul];q=yn[q]
    for _ in range(1 if yarim else 3):
        e=1e-3;F=lambda q:alan(np.abs(q[:,0]),q[:,1],q[:,2],kemer);G=np.stack([(F(p+d)-F(p-d))/2/e for d in np.eye(3)*e],1);p=p-G*np.clip(F(p)/np.maximum((G*G).sum(1),.2),-h,h)[:,None]
    return p,q[:,::-1],G/np.maximum(np.linalg.norm(G,axis=1),1e-6)[:,None]
def B(p):return np.stack([p[:,0],-p[:,1],p[:,2]],1)
def nesne(ad,p,q,m=None):
    me=bpy.data.meshes.new(ad);me.from_pydata(B(p).tolist(),[],q.tolist());me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));o=bpy.data.objects.new(ad,me);bpy.context.scene.collection.objects.link(o)
    if m:me.materials.append(m)
    return o
def kamera(k,wh):
    from mathutils import Matrix
    c=json.load(open('cam.json'))[k];y,pt,rl=c[3:6];C,S=np.cos,np.sin
    f=np.array([C(pt)*C(y),C(pt)*S(y),S(pt)]);r=np.array([S(y),-C(y),0]);u=np.cross(r,f);r2=r*C(rl)+u*S(rl);u2=u*C(rl)-r*S(rl)
    T=lambda w:(w[1],-w[0],w[2]);M=Matrix.Identity(4)
    for i,w in enumerate((r2,u2,-f)):
        for j in range(3):M[j][i]=T(w)[j]
    for j in range(3):M[j][3]=T(c[:3])[j]
    cd=bpy.data.cameras.new(k);cd.lens=np.exp(c[6])*1000/wh[0]*36;cd.sensor_width=36;cd.sensor_fit='HORIZONTAL';o=bpy.data.objects.new(k,cd);bpy.context.scene.collection.objects.link(o);o.matrix_world=M;return o
