# AMG 5 cift kollu jant + lastik -> assets/cars/jant.glb (sonra: py tools/karakter/paketle.py assets/cars/jant.glb)
# Depo kokunden: "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" -b -P tools/arac/jant.py -- [gorsel klasor]
# Oyun ekseni: aks x boyunca, lastik dis yaricapi R=0.33, genislik 0.25 (oyun wheelGeo olcegine gore boyar). Iki yuz ayni (sag/sol tekerde ayna yok).
import bpy, bmesh, math, sys, os
from mathutils import Vector
KOK = '.'
ARG = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c)
MT = {'lastik': '#151516', 'yanak': '#1d1d1f', 'siyah': '#141518', 'cilali': '#c4c8cd', 'gobek': '#1b1c1f', 'krom': '#d0d4d8', 'disk': '#4a4d51', 'kaliper': '#2b2d31', 'ic': '#0b0b0c'}
AD = list(MT)
for ad, h in MT.items():
    m = bpy.data.materials.new(ad); r = lin(h); m.diffuse_color = (r[0], r[1], r[2], 1); m.use_nodes = True
    [n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0].inputs['Base Color'].default_value = (r[0], r[1], r[2], 1)
def V(x, y, z): return Vector((x, -z, y))
R, TW, RR = .33, .25, .224   # lastik, genislik, jant dudagi yaricapi
def ekle(bm, t, mat):
    bmesh.ops.recalc_face_normals(t, faces=t.faces)
    for f in t.faces: f.material_index = AD.index(mat)
    me = bpy.data.meshes.new('g'); t.to_mesh(me); t.free(); bm.from_mesh(me); bpy.data.meshes.remove(me)
def torna(bm, prof, mat, seg=48, kapa=False):  # prof: [(x, r)] aks boyunca (x) yaricap (r); y-z duzleminde doner
    t = bmesh.new(); RS = [[t.verts.new(V(x, r * math.cos(i / seg * math.tau), r * math.sin(i / seg * math.tau))) for i in range(seg)] for x, r in prof]
    for a, b in zip(RS, RS[1:]):
        for i in range(seg): t.faces.new((a[i], a[(i + 1) % seg], b[(i + 1) % seg], b[i]))
    if kapa: t.faces.new(RS[0]); t.faces.new(RS[-1])
    ekle(bm, t, mat)
def kol(bm, a, w0, w1, r0, r1, x0, x1, mat, kal=.022, cuk=.012, ofs=0):  # a: aci; hubdan (r0) dudaga (r1) incelen kol; dis yuz x0->x1 (ice cukur)
    t = bmesh.new(); L = []
    for k in range(6):
        u = k / 5; r = r0 + (r1 - r0) * u; w = w0 + (w1 - w0) * u; xf = x0 + (x1 - x0) * u - cuk * math.sin(u * math.pi)
        c, s = math.cos(a), math.sin(a); n = (-s, c)
        L.append([V(xx, r * c + n[0] * (ofs + ww), r * s + n[1] * (ofs + ww)) for xx, ww in ((xf, -w / 2), (xf, w / 2), (xf - kal, w / 2 * 1.08), (xf - kal, -w / 2 * 1.08))])
    R2 = [[t.verts.new(p) for p in q] for q in L]
    for p, q in zip(R2, R2[1:]):
        for i in range(4): t.faces.new((p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]))
    t.faces.new(R2[0]); t.faces.new(R2[-1]); ekle(bm, t, mat)
    return L
def yuz(bm, L, mat, e=.0015):  # kolun dis yuzunu parlak serit olarak (biraz disari)
    t = bmesh.new(); vs = [(t.verts.new(q[0] + V(e, 0, 0) - V(0, 0, 0)), t.verts.new(q[1] + V(e, 0, 0) - V(0, 0, 0))) for q in L]
    for (a, b), (c, d) in zip(vs, vs[1:]): t.faces.new((a, b, d, c))
    ekle(bm, t, mat)
def jant_yuzu(bm, sx):
    fx = sx * (TW / 2 - .035)   # jant yuzu
    for i in range(5):
        for d in (-1, 1):   # cift kol: paralel, aralari 1.4 cm
            a = i / 5 * math.tau + math.pi / 2
            L = kol(bm, a, .032, .028, .066, RR - .012, fx, fx - sx * .02, 'siyah', sx * .024, sx * .014, d * .023)
            yuz(bm, L, 'cilali', sx * .0012)
    torna(bm, [(fx - sx * .01, .045), (fx + sx * .004, .075), (fx + sx * .004, .04), (fx + sx * .01, .028), (fx + sx * .01, 0)], 'gobek', 32)   # gobek
    torna(bm, [(fx + sx * .011, .033), (fx + sx * .012, .029)], 'krom', 24)   # yildiz kapagi halkasi
    for k in range(3):
        a = math.pi / 2 + k * math.tau / 3; t = bmesh.new(); c = V(fx + sx * .013, 0, 0)
        p = [c, V(fx + sx * .013, .026 * math.cos(a - .25), .026 * math.sin(a - .25)) , V(fx + sx * .013, .028 * math.cos(a), .028 * math.sin(a)), V(fx + sx * .013, .026 * math.cos(a + .25), .026 * math.sin(a + .25))]
        t.faces.new([t.verts.new(q) for q in p]); ekle(bm, t, 'krom')
    for k in range(5):   # bijonlar
        a = k / 5 * math.tau + math.pi / 2 + math.pi / 5; y, z = .055 * math.cos(a), .055 * math.sin(a)
        torna(bm, [(fx - sx * .004, 0), (fx - sx * .004, .0001)], 'krom', 3) if False else None
        t = bmesh.new(); seg = 6; A = [t.verts.new(V(fx + sx * .002, y + .009 * math.cos(j / seg * math.tau), z + .009 * math.sin(j / seg * math.tau))) for j in range(seg)]
        B = [t.verts.new(V(fx + sx * .012, y + .007 * math.cos(j / seg * math.tau), z + .007 * math.sin(j / seg * math.tau))) for j in range(seg)]
        for j in range(seg): t.faces.new((A[j], A[(j + 1) % seg], B[(j + 1) % seg], B[j]))
        t.faces.new(B); ekle(bm, t, 'krom')
    torna(bm, [(fx - sx * .04, RR - .008), (fx + sx * .004, RR - .012), (fx + sx * .012, RR + .004), (fx + sx * .01, RR + .016), (fx - sx * .004, RR + .02)], 'cilali', 48)   # dudak (parlak)
    torna(bm, [(fx - sx * .03, RR - .03), (fx - sx * .005, RR - .016)], 'siyah', 48)   # dudak ici siyah kanal
b = bmesh.new()
# lastik: yuvarlak yanak, sirtta 4 oluk
P = [(-TW / 2 + .02, RR + .012), (-TW / 2 + .004, RR + .03), (-TW / 2, R - .07), (-TW / 2 + .006, R - .03), (-TW / 2 + .022, R - .006), (-TW / 2 + .04, R)]
for gx in (-.06, -.02, .02, .06): P += [(gx - .008, R), (gx - .006, R - .008), (gx + .006, R - .008), (gx + .008, R)]
P += [(x * -1, r) for x, r in reversed(P[:6])]
torna(b, P, 'lastik', 56)
torna(b, [(-TW / 2 + .004, R - .055), (-TW / 2 - .002, R - .045)], 'yanak', 56); torna(b, [(TW / 2 + .002, R - .045), (TW / 2 - .004, R - .055)], 'yanak', 56)   # yanak yazisi bandi
torna(b, [(-TW / 2 + .03, RR), (TW / 2 - .03, RR)], 'ic', 40)   # jant govdesi (ic)
torna(b, [(-.03, .17), (.03, .17)], 'disk', 36, True)   # fren diski
torna(b, [(-.035, .07), (.035, .07)], 'ic', 20, True)
for sx in (-1, 1): jant_yuzu(b, sx)
bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6)
me = bpy.data.meshes.new('jant_amg'); b.to_mesh(me); b.free(); o = bpy.data.objects.new('jant_amg', me); bpy.context.scene.collection.objects.link(o)
for a in AD: me.materials.append(bpy.data.materials[a])
for p in me.polygons: p.use_smooth = True
me.set_sharp_from_angle(angle=.6); print('jant_amg', sum(len(p.vertices) - 2 for p in me.polygons))
if ARG:
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'STUDIO'; sc.display.shading.color_type = 'MATERIAL'; sc.display.shading.show_cavity = True
    sc.render.resolution_x, sc.render.resolution_y = 900, 900
    cam = bpy.data.objects.new('kam', bpy.data.cameras.new('kam')); sc.collection.objects.link(cam); sc.camera = cam
    for ad, p in (('jant_yan', (1.4, 0, 0)), ('jant_aci', (1.0, .25, .9))):
        cam.location = V(*p); cam.rotation_euler = (V(0, 0, 0) - V(*p)).to_track_quat('-Z', 'Y').to_euler(); cam.data.angle = math.radians(32)
        sc.render.filepath = os.path.join(ARG[0], ad + '.png'); bpy.ops.render.render(write_still=True)
else:
    o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=KOK + '/assets/cars/jant.glb', export_format='GLB', use_selection=True, export_animations=False, export_image_format='NONE', export_texcoords=False, export_yup=True, export_apply=True)
