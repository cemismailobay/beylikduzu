# Menudeki kiyafet resimleri (assets/ui/kiyafet/*.webp): kiyafet.py'nin kurdugu sahneyi ceker.
# blender --python tools/karakter/kiyafet.py --python tools/karakter/gorsel.py
# Kumas acik renk cekilir; menu secilen rengi <ad>_m.webp maskesinin icinde ustune carpar (tek resim, her renk; dugme, fermuar, kravat boyanmaz).
import bpy, math
from mathutils import Matrix, Vector
KOK = '.'
CEK = ()  # bos: hepsi
s = bpy.context.scene; s.render.engine = 'BLENDER_EEVEE'; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = 360; s.render.image_settings.file_format = 'WEBP'; s.render.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Standard'
for o in list(bpy.data.objects):
    if o.name.startswith(('cek_', 'kop_')): bpy.data.objects.remove(o)
def isik(ad, yer, guc, boy):
    l = bpy.data.lights.new('cek_' + ad, 'AREA'); l.energy = guc; l.size = boy; o = bpy.data.objects.new('cek_' + ad, l); s.collection.objects.link(o); o.location = yer; o.rotation_euler = (Vector((0, 0, 1.1)) - Vector(yer)).to_track_quat('-Z', 'Y').to_euler()
isik('on', (-1.6, -2.4, 2.4), 60, 1.6); isik('yan', (2.2, -1.2, 1.4), 28, 1.2); isik('arka', (.6, 2.4, 2.2), 60, 1)
c = bpy.data.cameras.new('cek_kam'); c.type = 'ORTHO'; kam = bpy.data.objects.new('cek_kam', c); s.collection.objects.link(kam); s.camera = kam; kam.rotation_euler = (math.pi / 2, 0, 0)
def kod(ad): return [x for x in bpy.data.materials[ad].node_tree.nodes if x.type == 'BSDF_PRINCIPLED'][0]
def renk(ad, r, g, b, p=None):
    kod(ad).inputs['Base Color'].default_value = (r, g, b, 1)
    if p: kod(ad).inputs['Roughness'].default_value = p
def delik(ad, ac):  # maske cekimi: boyanmayan malzeme resimde delik acar
    T = bpy.data.materials[ad].node_tree; cik = [x for x in T.nodes if x.type == 'OUTPUT_MATERIAL'][0]; h = [x for x in T.nodes if x.type == 'HOLDOUT'] or [T.nodes.new('ShaderNodeHoldout')]
    T.links.new(h[0].outputs[0] if ac else kod(ad).outputs[0], cik.inputs[0])
SUSLER = ('fermuar', 'dugme', 'ip', 'mendil', 'kravat', 'kemer', 'corap')
DUR = {o: o.hide_render for o in bpy.data.objects if o.type in ('MESH', 'ARMATURE')}
UST = (1.2, 1.04)
ISLER = {'bomber': (('bomber', 'ic_tisort'), 'ust', UST), 'hirka': (('hirka', 'ic_tisort'), 'ust', (1.24, 1.04)), 'palto': (('palto', 'ic_kazak'), 'ust', (1.1, 1.24)), 'takim': (('takim', 'ic_gomlek', 'kravat', 'kumas'), 'takim', (.82, 1.84)), 'tisort': (('tisort',), 'tisort', (1.2, .9)), 'kazak': (('kazak',), 'tisort', UST), 'gomlek': (('gomlek',), 'tisort', UST), 'kot': (('kot',), 'kot', (.52, 1.06)), 'esofman': (('esofman',), 'kot', (.52, 1.06)), 'kumas': (('kumas',), 'kot', (.52, 1.06))}
for on, ek in (('', 'e'), ('k_', 'k')):
    arm = bpy.data.objects[on + 'ten'].parent; arm.animation_data_clear()
    for b in arm.pose.bones: b.matrix_basis = Matrix()
    bpy.context.view_layer.update()
    for t, i in (('l', 1), ('r', -1)):  # kollar asagi
        b = arm.pose.bones['upperarm_' + t]; m = b.matrix.copy(); b.matrix = Matrix.Translation(m.translation) @ Matrix.Rotation(math.radians(64) * i, 4, 'Y') @ Matrix.Translation(-m.translation) @ m
    for ad, (gor, boya, (z, boy)) in ISLER.items():
        if CEK and ad not in CEK: continue
        for o in DUR: o.hide_render = True
        for g in gor: bpy.data.objects[on + g].hide_render = False; bpy.data.objects[on + g].hide_set(False)
        renk('tisort', .78, .78, .78); renk('kot', .62, .62, .62); renk('dikis', .4, .4, .4)
        if ad == 'bomber': renk('ust', .014, .014, .017, .6); renk('rib', .01, .01, .012)
        else: renk('ust', .62, .62, .62, .9); renk('rib', *((.78, .78, .78, .45) if ad == 'takim' else (.45, .45, .45, .9)))
        c.ortho_scale = boy; kam.location = (0, -4, z); yol = KOK + '/assets/ui/kiyafet/' + ad + '_' + ek
        s.render.image_settings.quality = 88; s.render.filepath = yol + '.webp'; bpy.ops.render.render(write_still=True)
        if ad == 'bomber': continue
        kapa = SUSLER + (() if boya == 'takim' else {'ust': ('tisort',), 'tisort': (), 'kot': ()}[boya]) + (('tisort',) if boya == 'takim' else ())
        for a in kapa: delik(a, True)
        s.render.image_settings.quality = 60; s.render.filepath = yol + '_m.webp'; bpy.ops.render.render(write_still=True)
        for a in kapa: delik(a, False)
for o in DUR: o.hide_render = DUR[o]
