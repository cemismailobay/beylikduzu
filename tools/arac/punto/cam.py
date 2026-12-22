import numpy as np, json
# araba eksenleri: X sol +, L ileri +, Z yukari ; sag yan X<0
W,H=(1600,1200),(1600,1060)
S=['jr','jo','bel_a','bel_o','bel_b','sinyal','kol_o','kol_a','kapi_oa','kapi_aa']
p1=dict(jr=(201,786),jo=(676.5,984),bel_a=(243,518),bel_o=(636,682),bel_b=(371,570),sinyal=(594,740),kol_o=(373,629),kol_a=(230,571),kapi_oa=(572,933),kapi_aa=(275,801),
 cam_ust=(568,424),cam_ust_s=(913,411),kap_a=(703,632),kap_a_s=(1203,597),far_u=(868,739),far_u_s=(1352,682),kap_o=(1080,826),kap_o_s=(1412,777),iz_ul=(1137,875),iz_ul_s=(1423,829),iz_al=(1140,939),iz_al_s=(1427,885),arma=(1303,880),tek_a=(690,1120),tek_ar=(218,886))
p2=dict(jr=(846,885),jo=(1518,735),bel_a=(825,452),bel_o=(1444,502),bel_b=(1132,467),sinyal=(1448,554),kol_o=(1205,529),kol_a=(902,517),kapi_oa=(1418,753),kapi_aa=(985,830),
 ac_u=(655,297),ac_u_s=(299,300),ac_a=(556,478),ac_a_s=(155,468),dik=(558,636),dik_s=(117,598),pl_u=(377,722),pl_u_s=(190,702),pl_a=(362,800),pl_a_s=(174,772),arma2=(295,546))
g=dict(jr=(-.80,-1.255,.30),jo=(-.80,1.255,.30),bel_a=(-.74,-1.2,.95),bel_o=(-.74,1.05,.85),bel_b=(-.77,-.2,.92),sinyal=(-.82,1.0,.72),kol_o=(-.82,-.05,.8),kol_a=(-.82,-1.0,.85),kapi_oa=(-.82,.75,.3),kapi_aa=(-.82,-.75,.3),
 cam_ust=(-.5,.45,1.38),kap_a=(-.68,1.05,.98),far_u=(-.62,1.6,.8),kap_o=(-.4,1.95,.7),iz_ul=(-.36,2.05,.62),iz_al=(-.36,2.08,.52),arma=(0,2.1,.58),
 ac_u=(-.5,-1.6,1.33),ac_a=(-.62,-1.85,.98),dik=(-.62,-1.9,.7),pl_u=(-.265,-1.95,.6),pl_a=(-.265,-1.96,.46),arma2=(0,-1.95,.85),tek_a=(-.78,1.255,0),tek_ar=(-.78,-1.255,0))
N=list(g);idx={n:i for i,n in enumerate(N)}
sig={n:(.05,.6,.6) for n in N}
for n in('jr','jo'):sig[n]=(.012,.004,.006)
for n in('tek_a','tek_ar'):sig[n]=(.03,.03,.006)
for n in('arma','arma2'):sig[n]=(.001,.6,.6)
for n in('pl_u','pl_a'):sig[n]=(.006,.6,.6)
for n in('cam_ust','kap_a','far_u','kap_o','iz_ul','iz_al','ac_u','ac_a','dik'):sig[n]=(.3,.6,.6)
def R(yaw,pit,rol):
    c,s=np.cos,np.sin
    f=np.array([c(pit)*c(yaw),c(pit)*s(yaw),s(pit)]);r=np.array([s(yaw),-c(yaw),0.]);u=np.cross(r,f)
    r2=r*c(rol)+u*s(rol);u2=u*c(rol)-r*s(rol);return r2,u2,f
# dunya eksen: (X_s=-X?) sag el: x=L, y=X(sol), z
def proj(c,P,wh):
    w=np.stack([P[:,1],P[:,0],P[:,2]],1)-c[:3];r,u,f=R(*c[3:6]);d=w@f;F=np.exp(c[6])*1000
    return np.stack([wh[0]/2+F*(w@r)/d,wh[1]/2-F*(w@u)/d],1)
G=np.array([g[n] for n in N]);SG=np.array([sig[n] for n in N])
def res(v,det=0):
    c1,c2,P=v[:7],v[7:14],v[14:].reshape(-1,3);out=[];lab=[]
    for c,p,wh in((c1,p1,W),(c2,p2,H)):
        Q=np.array([P[idx[k.replace('_s','')]]*((-1,1,1) if k.endswith('_s') else (1,1,1)) for k in p]);d=proj(c,Q,wh)-np.array(list(p.values()));out.append(d.ravel()/2.5);lab+=list(zip(p,d))
    out.append(((P-G)/SG).ravel());out.append([(c1[5])/.02,(c2[5])/.02])
    return lab if det else np.concatenate(out)
best=None
for F0 in(.5,.9):
  for d in(5,8):
    k1=np.array([d*.75,-d*.6,1.6]);k2=np.array([-d*.75,-d*.55,1.5])
    def bak(k):t=np.array([0,0,.65])-k;return [*k,np.arctan2(t[1],t[0]),np.arcsin(t[2]/np.linalg.norm(t)),0,F0]
    v=np.concatenate([bak(k1),bak(k2),G.ravel()]);lam=1e-1;r=res(v);e=r@r
    for it in range(150):
        J=np.empty((len(r),len(v)))
        for i in range(len(v)):
            h=1e-5;q=v.copy();q[i]+=h;J[:,i]=(res(q)-r)/h
        A=J.T@J;b=J.T@r
        for _ in range(8):
            s=np.linalg.solve(A+lam*np.diag(np.diag(A)+1e-9),-b);rn=res(v+s);en=rn@rn
            if en<e:break
            lam*=4
        else:break
        ok=e-en;v=v+s;r=rn;e=en;lam=max(lam/5,1e-9)
        if ok<1e-7:break
    print('F0',F0,d,'hata',round(e,2),it)
    if best is None or e<best[0]:best=(e,v)
e,v=best
for i in(0,7):print('kam',np.round(v[i:i+7],3),'F',round(float(np.exp(v[i+6])*1000)))
for n in N:print(n,np.round(v[14+3*idx[n]:17+3*idx[n]],3))
print([(k,*np.round(d,1)) for k,d in res(v,1) if np.abs(d).max()>3])
json.dump(dict(c1=v[:7].tolist(),c2=v[7:14].tolist(),P={n:v[14+3*idx[n]:17+3*idx[n]].tolist() for n in N}),open('cam.json','w'))
