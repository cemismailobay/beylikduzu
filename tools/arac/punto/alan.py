# Punto kasasi: fotograflardan cozulen olculerle matematiksel yuzey. a=|yan|, L ileri, z yukari (metre)
import numpy as np
class Cs: # dogal kubik egri, disarida dogrusal
    def __init__(s,*p):
        p=sorted(p);s.x=x=np.array([q[0] for q in p],float);s.y=y=np.array([q[1] for q in p],float);n=len(x);h=np.diff(x);A=np.eye(n);b=np.zeros(n)
        for i in range(1,n-1):A[i,i-1:i+2]=h[i-1],2*(h[i-1]+h[i]),h[i];b[i]=6*((y[i+1]-y[i])/h[i]-(y[i]-y[i-1])/h[i-1])
        s.m=np.linalg.solve(A,b);s.h=h;s.d0=(y[1]-y[0])/h[0]-h[0]*s.m[1]/6;s.d1=(y[-1]-y[-2])/h[-1]+h[-1]*s.m[-2]/6
    def __call__(s,v):
        v=np.asarray(v,float);t=np.clip(v,s.x[0],s.x[-1]);i=np.clip(np.searchsorted(s.x,t)-1,0,len(s.h)-1);h=s.h[i];A=(s.x[i+1]-t)/h;B=1-A
        r=A*s.y[i]+B*s.y[i+1]+((A**3-A)*s.m[i]+(B**3-B)*s.m[i+1])*h*h/6
        return r+np.minimum(v-s.x[0],0)*s.d0+np.maximum(v-s.x[-1],0)*s.d1
def smax(a,b,k):h=np.maximum(k-np.abs(a-b),0)/k;return np.maximum(a,b)+h*h*h*k/6
def smin(a,b,k):return -smax(-a,-b,k)
def ss(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def gs(x,s):return np.exp(-(x/s)**2)
kemer_L,kemer_z,kemer_r=1.275,.318,.36
bel=Cs((-1.9,1.09),(-1.18,1.063),(-.27,1.002),(1.0,.876),(1.4,.82))
en=Cs((-2,.775),(-1.7,.808),(-1.2,.836),(-.4,.8435),(.5,.8435),(1.1,.836),(1.4,.818),(1.6,.797),(1.8,.757),(2.0,.70),(2.2,.62))
alt=Cs((-2,.265),(-1.75,.245),(-1.5,.225),(-1.1,.225),(-.6,.225),(.6,.225),(1.1,.215),(1.6,.19),(2.2,.19))
kes=Cs((.15,-.085),(.25,-.06),(.4,-.028),(.55,-.006),(.68,0),(.8,-.007),(.9,-.03),(1,-.088),(1.25,-.128),(1.5,-.175),(1.75,-.228),(2,-.29),(2.3,-.37))
def yan(L,z):
    zb=bel(L);t=np.where(z<zb,z/zb,1+(z-zb)/(1.47-zb))
    r=np.hypot(L-np.sign(L)*kemer_L,z-kemer_z)
    return en(L)+kes(t)+.006*np.tanh((z-(.455+.035*L*-1*.6))/.02)*ss(1.0,.6,np.abs(L))*ss(.62,.5,z)-.006*ss(1.0,.6,np.abs(L))*ss(.62,.5,z)+.012*gs(r-.40,.09)*(z<1)-.03*ss(-.6,-1.6,L)*ss(1,1.6,t)+.022*ss(0,.7,L)*ss(1.1,1.6,t)
kaput=Cs((.9,1.12),(1.2,1.068),(1.5,1.0),(1.8,.898),(2.0,.805),(2.13,.72),(2.25,.62))
tavan=Cs((1.0,1.33),(.4,1.452),(0,1.487),(-.4,1.492),(-.9,1.468),(-1.3,1.42),(-1.6,1.375))
def ust(a,L):
    h=kaput(L)-.10*a**2-.12*a**4;d=1.42-.47*a**2-L;c=1.0+.425*d-.022*d*d;t=tavan(L)-.07*a**2-(.16+.2*ss(-.7,-1.4,L))*a**4
    return smax(h,smin(c,t,.05),.02)
on=Cs((.12,2.09),(.2,2.14),(.3,2.182),(.45,2.203),(.593,2.201),(.66,2.183),(.725,2.13),(.85,2.0),(1,1.8))
arka=Cs((.15,-1.83),(.22,-1.865),(.32,-1.905),(.45,-1.932),(.6,-1.935),(.7,-1.912),(.77,-1.875),(.9,-1.835),(1.03,-1.797),(1.2,-1.628),(1.347,-1.465),(1.5,-1.28))
def nn(f,L,z,e=.01):return np.sqrt(1+((f(L+e,z)-f(L-e,z))/2/e)**2+((f(L,z+e)-f(L,z-e))/2/e)**2)
def alan(a,L,z,kemer=True):
    a=np.sqrt(a*a+1e-8)
    fs=(a-yan(L,z))/nn(yan,L,z);ft=(z-ust(a,L))/nn(ust,a,L)
    F=lambda a,z:on(z)-.22*a**2-.75*a**4;R=lambda a,z:arka(z)+.2*a**2+.28*a**4
    ff=(L-F(a,z))/nn(F,a,z);fr=(R(a,z)-L)/nn(R,a,z);fb=alt(L)-z
    f=smax(ft,fs,.065);f=smax(f,ff,.09);f=smax(f,fr,.075);f=smax(f,fb,.05)
    if kemer:
        r=np.hypot(L-np.sign(L)*kemer_L,z-kemer_z);f=smax(f,np.minimum(kemer_r-r,(a-.53)) if 0 else -smax(r-kemer_r,.53-a,.01),.012)
    return f
