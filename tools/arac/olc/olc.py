# Yeni GLB'yi ölçer: blender -b --factory-startup -P tools/arac/olc/olc.py -- <ad> <dusuk.glb> <gerçek boy m> [ön_z,arka_z,aks_y,yarıçap | on:u0,v0,en,boy,açı | ar:u0,v0,en,boy,açı ...]
# ek yoksa: v_yan/on/arka/ust.jpg (400 piksel = 1 m; yandan u=960+z*400, v=320-(y-.775)*400, uzun ya da yüksek araçta başka: çıktıdaki 'piksel' satırı; önden x=(u-480)/400; arkadan x=(480-u)/400)
# teker: eksen sapması (4 dereceden çoksa o tekeri seçme), boş doku yerleri. on:/ar: lamba kutusu düzleminden çizim (2 piksel = 1 mm)
import os, sys; A = sys.argv[sys.argv.index('--') + 1:]; B0 = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(B0)); sys.dont_write_bytecode = True
from doku_ortak import *
AD, GLB, BOY_ = A[0], os.path.abspath(A[1]), float(A[2]); S = os.path.join(os.path.dirname(B0), 'is', AD, ''); os.makedirs(S, exist_ok=True)
P,NL,UV,N,kab=yukle(GLB, BOY_);print('BOY',np.ptp(P.reshape(-1,3),axis=0).round(3),P.reshape(-1,3).min(0).round(3),'ucgen',len(P))
# yandan, onden, arkadan, ustten golgeli cizim (400 px/m), kabartma dokusu acik
sc=bpy.context.scene;me=bpy.data.meshes.new('m');v=P.reshape(-1,3);me.from_pydata(np.stack([v[:,0],-v[:,2],v[:,1]],1).tolist(),[],np.arange(len(v)).reshape(-1,3).tolist());uv=me.uv_layers.new();uv.data.foreach_set('uv',UV.ravel());n=NL.reshape(-1,3);n=n/np.linalg.norm(n,axis=1)[:,None];me.polygons.foreach_set('use_smooth',[True]*len(P));me.normals_split_custom_set(np.stack([n[:,0],-n[:,2],n[:,1]],1).tolist())
for o in list(sc.objects):bpy.data.objects.remove(o)
ob=bpy.data.objects.new('m',me);sc.collection.objects.link(ob);M=bpy.data.materials.new('m');M.use_nodes=True;nt=M.node_tree;b=next(x for x in nt.nodes if x.type=='BSDF_PRINCIPLED');b.inputs['Base Color'].default_value=(.5,.5,.52,1);b.inputs['Roughness'].default_value=.35;im=next(i for i in bpy.data.images if i.size[0]==2048);t=nt.nodes.new('ShaderNodeTexImage');t.image=im;im.colorspace_settings.name='Non-Color';nm=nt.nodes.new('ShaderNodeNormalMap');nt.links.new(t.outputs[0],nm.inputs[1]);nt.links.new(nm.outputs[0],b.inputs['Normal']);me.materials.append(M)
w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True;bg=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND');bg.inputs[0].default_value=(.6,.65,.7,1);bg.inputs[1].default_value=.7
for loc,e in(((-5,-4,6),600),((5,3,6),400),((0,-8,2),200),((0,8,2),200)):
    l=bpy.data.lights.new('a','AREA');l.size=2;l.energy=e;o=bpy.data.objects.new('a',l);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,.6))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
sc.render.engine='CYCLES';sc.cycles.samples=12;sc.cycles.use_denoising=True;sc.render.threads_mode='FIXED';sc.render.threads=13;sc.view_settings.view_transform='Standard';sc.render.image_settings.file_format='JPEG'
def kutu(ad,k,arka):
    u0,v0,w,h,a=k;a=np.radians(a);c,s_=np.cos(a),np.sin(a);um=u0+w/2 if not arka else u0-w/2;ym=v0-h/2;r=1.6;x=um*c+r*s_;oz=-um*s_+r*c;z=-oz if arka else oz;n=(s_,0,-c if arka else c);loc=(x+n[0]*4,ym,z+n[2]*4);B_=lambda q:(q[0],-q[2],q[1]);cc=bpy.data.cameras.new(ad);cc.type='ORTHO';cc.ortho_scale=max(w,h);o=bpy.data.objects.new(ad,cc);sc.collection.objects.link(o);o.location=B_(loc);o.rotation_euler=(Vector(B_((x,ym,z)))-Vector(B_(loc))).to_track_quat('-Z','Y').to_euler();sc.camera=o;sc.render.resolution_x,sc.render.resolution_y=int(w*2000),int(h*2000);sc.render.filepath=S+ad+'.jpg';bpy.ops.render.render(write_still=True)
def cek(ad,loc,hed,gen,yuk):
    c=bpy.data.cameras.new(ad);c.type='ORTHO';c.ortho_scale=max(gen,yuk);o=bpy.data.objects.new(ad,c);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(hed)-Vector(loc)).to_track_quat('-Z','Y').to_euler();sc.camera=o;sc.render.resolution_x,sc.render.resolution_y=int(gen*400),int(yuk*400);sc.render.filepath=S+ad+'.jpg';bpy.ops.render.render(write_still=True)
def teker(zo, za, ya, tr):
    U = UV.copy(); sil = np.zeros(len(P), bool)
    for a, ad2 in ((zo, 'ön'), (za, 'arka')):
        for s in (1, -1):
            m = (np.hypot(P[..., 2] - a, P[..., 1] - ya).max(1) < tr * 1.06) & ((P[..., 0] * s).min(1) > .52); q = P[m].reshape(-1, 3)
            if not len(q): print('teker', ad2, s, 'bulunamadı'); continue
            k = q[np.hypot(q[:, 2] - a, q[:, 1] - ya) > tr * .93]; e = np.linalg.eigh(np.cov((k - k.mean(0)).T))[1][:, 0]; print('teker', ad2, 'sol' if s > 0 else 'sağ', 'üçgen', m.sum(), 'merkez', ((q.min(0) + q.max(0)) / 2).round(3), 'x', q[:, 0].min().round(3), q[:, 0].max().round(3), 'sapma', np.degrees(np.arccos(min(1, abs(e[0])))).round(1), 'derece, yarıçap', (np.ptp(q[:, 1]) / 2).round(3)); sil |= m & (not (a == zo and s == 1))
    a = np.linalg.norm(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0]), axis=1) / 2; e, f = U[:, 1] - U[:, 0], U[:, 2] - U[:, 0]; print('doku piksel/m', np.median(np.sqrt(np.abs(e[:, 0] * f[:, 1] - e[:, 1] * f[:, 0]) / 2 * R * R / np.maximum(a, 1e-9))).round())
    U[sil] = 0; T = konum(P, U)[1]; n = R // 8; f = ~(T >= 0).reshape(n, 8, n, 8).any((1, 3))
    for _ in range(6):  # en büyük boş dikdörtgenler (sol ön teker dışındaki tekerler boşaltılmış sayılır)
        h = np.zeros(n, int); en = (0,)
        for y in range(n):
            h = np.where(f[y], h + 1, 0); st = []
            for x in range(n + 1):
                c = h[x] if x < n else 0; s = x
                while st and st[-1][1] >= c:
                    s, q = st.pop(); al = q * (x - s)
                    if min(q, x - s) >= 8 and al > en[0]: en = (al, s, y - q + 1, x - s, q)
                st.append((s, c))
        if not en[0]: break
        _, x, y, w, q = en; print('boş doku', x * 8, y * 8, 'boy', w * 8, q * 8); f[y:y + q, x:x + w] = False
if len(A) == 3:
    _, H, L = np.ptp(P.reshape(-1, 3), axis=0); g = max(4.8, round(L + .2, 1)); h = max(1.6, round(H + .1, 1)); o = h / 2 - .025
    cek('v_yan', (-10, 0, o), (0, 0, o), g, h); cek('v_sol', (10, 0, o), (0, 0, o), g, h); cek('v_on', (0, -10, o), (0, 0, o), 2.4, h); cek('v_arka', (0, 10, o), (0, 0, o), 2.4, h); cek('v_ust', (0, 0, 10), (0, 0, 0), 2.4, g)
    print('piksel: yan z=(u-%d)/400  y=%.4f-v/400 ; ön x=(u-480)/400 ; üst v: z=(v-%d)/400' % (g * 200, o + h / 2, g * 200))
for t in A[3:]:
    k = t.split(':'); v = tuple(map(float, k[-1].split(',')))
    if len(k) == 1: teker(*v)
    else: kutu('l_' + k[0], v, k[0] == 'ar')
print('çıktı', S)
