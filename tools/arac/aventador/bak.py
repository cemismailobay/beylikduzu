# blender -b --factory-startup -P bak.py -- ag.npz çıktı FQPA|x,y,z,hx,hy,hz,mm [gri]
import bpy, sys, os, numpy as np, json; B0 = os.path.dirname(os.path.abspath(__file__)); RX = 'rx7' in sys.argv; B0 += '/../rx7' * RX; a = sys.argv[sys.argv.index('--') + 1:]; D = np.load(a[0]); C = dict(zip('FLS' if RX else 'FQPA', np.array(json.load(open(B0 + '/cam.json'))['C'])))
from mathutils import Matrix, Vector
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.view_settings.view_transform = 'Standard'; sc.cycles.max_bounces = 4
RK = dict(krom=(.7, .7, .72), egzoz=(.35, .33, .3), perde=(.012, .012, .013), cizgi=(.3,.3,.32), lastik=(.01,.01,.01), govde=(.05, .052, .058) if 'gri' not in a else (.4, .42, .45), ayna=(.05, .052, .058) if 'gri' not in a else (.4, .42, .45), far=(.5, .7, .9), stop=(.6, .03, .03), siyah=(.012, .012, .013), koyu=(.003, .003, .003), karbon=(.03, .03, .032), izgara=(.05, .05, .055), metal=(.5, .5, .52), metalK=(.1, .1, .1), altin=(.6, .4, .1), turuncu=(.9, .2, .02), kirmizi=(.6, .01, .02), cam=(.02, .05, .08), arka_cam=(.02, .04, .045), on_cam=(.02, .04, .045), yan_cam=(.02, .04, .045), panjur=(.015, .03, .032))
Y = lambda v: np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)
for m in sorted(set(D['M'])):
    k = D['M'] == m; P = Y(D['P'][k]).reshape(-1, 3); N = Y(D['N'][k]).reshape(-1, 3); me = bpy.data.meshes.new(m); me.from_pydata(P.tolist(), [], np.arange(len(P)).reshape(-1, 3).tolist()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.normals_split_custom_set(N.tolist()); o = bpy.data.objects.new(m, me); sc.collection.objects.link(o)
    mt = bpy.data.materials.new(m); mt.use_nodes = True; b = mt.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*RK.get(m, (1, 0, 1)), 1); b.inputs['Roughness'].default_value = .38 if m in ('govde', 'ayna') else .15 if 'cam' in m else .4; me.materials.append(mt)
for x, z, r, w in (((.735, 1.2125, .318, .235), (.735, -1.2125, .318, .265)) if RX else ((.86, 1.35, .33, .255), (.838, -1.35, .3545, .335))):
    for s in (1, -1):
        bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=w, location=(s * x, -z, r), rotation=(0, np.pi / 2, 0), vertices=48); mt = bpy.data.materials.get('las') or bpy.data.materials.new('las'); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.01, .01, .01, 1); bpy.context.object.data.materials.append(mt)
bpy.ops.mesh.primitive_plane_add(size=60); mt = bpy.data.materials.new('yer'); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.12, .115, .11, 1); bpy.context.object.data.materials.append(mt)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .85, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
s = bpy.data.lights.new('s', 'SUN'); s.energy = 3; s.angle = .02; so = bpy.data.objects.new('s', s); so.rotation_euler = (.7, .5, .3); sc.collection.objects.link(so)
for i, k in enumerate(a[2:]):
    if k in ('gri', 'rx7'): continue
    cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); sc.collection.objects.link(co); sc.camera = co; cd.sensor_width = 36
    if k in C:
        from_ = C[k]; yaw, pit, rol = from_[3:6]; c, s_ = np.cos, np.sin; f = np.array([c(pit) * s_(yaw), s_(pit), c(pit) * c(yaw)]); r = np.array([-c(yaw), 0, s_(yaw)]); u = np.cross(r, f); r, u = r * c(rol) + u * s_(rol), u * c(rol) - r * s_(rol); pos = from_[:3]; cd.lens = np.exp(from_[6]) * 1000 / 1920 * 36
        if RX: cd.lens = np.exp(from_[6]) * 1000 / 1440 * 36; cd.shift_x = -from_[7] * 100 / 1440; cd.shift_y = from_[8] * 100 / 1440
        bx = dict(F=(130, 320, 1840, 1160), Q=(450, 640, 1490, 1030), P=(640, 630, 1290, 1070), A=(620, 655, 1290, 1060)).get(k, (0, 0, 1, 1)); sc.render.use_border = sc.render.use_crop_to_border = True; sc.render.border_min_x, sc.render.border_max_x, sc.render.border_min_y, sc.render.border_max_y = bx[0] / 1920, bx[2] / 1920, 1 - bx[3] / 1280, 1 - bx[1] / 1280; yz = 60 if k == 'F' else 110; sc.render.resolution_percentage = yz
        sc.render.resolution_x, sc.render.resolution_y = 1920, 1280
        if RX: sc.render.use_border = False; sc.render.resolution_percentage = 70; sc.render.resolution_x, sc.render.resolution_y = 1440, 1080
    else:
        v = np.array(list(map(float, k.split(',')))); pos = v[:3]; f = v[3:6] - pos; f /= np.linalg.norm(f); r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r); u = np.cross(r, f); cd.lens = v[6]; sc.render.use_border = False; sc.render.resolution_percentage = 100; sc.render.resolution_x, sc.render.resolution_y = 1200, 700
    M = Matrix.Identity(4)
    for j, q in enumerate((r, u, -f, pos)):
        q = (q[0], -q[2], q[1])
        for t in range(3): M[t][j] = q[t]
    co.matrix_world = M; sc.render.filepath = f'{a[1]}_{k if k in C else i}.png'; bpy.ops.render.render(write_still=True)
