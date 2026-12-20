# Menudeki kiyafet resimleri (assets/ui/kiyafet/*.webp): kiyafet.py'nin kurdugu sahneyi ceker.
# blender --python tools/karakter/kiyafet.py --python tools/karakter/gorsel.py
# Tisort ve kot acik renk cekilir; menu secilen rengi ustune carpar (tek resim, her renk).
import bpy, math
from mathutils import Matrix, Vector
s = bpy.context.scene; s.render.engine = 'BLENDER_EEVEE'; s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = 360; s.render.image_settings.file_format = 'WEBP'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.quality = 88; s.view_settings.view_transform = 'Standard'
for o in list(bpy.data.objects):
    if o.name.startswith('cek_'): bpy.data.objects.remove(o)
def isik(ad, yer, guc, boy):
    l = bpy.data.lights.new('cek_' + ad, 'AREA'); l.energy = guc; l.size = boy; o = bpy.data.objects.new('cek_' + ad, l); s.collection.objects.link(o); o.location = yer; o.rotation_euler = (Vector((0, 0, 1.1)) - Vector(yer)).to_track_quat('-Z', 'Y').to_euler()
isik('on', (-1.6, -2.4, 2.4), 60, 1.6); isik('yan', (2.2, -1.2, 1.4), 28, 1.2); isik('arka', (.6, 2.4, 2.2), 60, 1)
c = bpy.data.cameras.new('cek_kam'); c.type = 'ORTHO'; kam = bpy.data.objects.new('cek_kam', c); s.collection.objects.link(kam); s.camera = kam
def renk(ad, r, g, b, p=None):
    n = [x for x in bpy.data.materials[ad].node_tree.nodes if x.type == 'BSDF_PRINCIPLED'][0]; n.inputs['Base Color'].default_value = (r, g, b, 1)
    if p: n.inputs['Roughness'].default_value = p
renk('tisort', .78, .78, .78); renk('kot', .62, .62, .62); renk('dikis', .95, .95, .95); renk('ust', .014, .014, .017, .55)
DUR = {o: o.hide_render for o in bpy.data.objects if o.type in ('MESH', 'ARMATURE')}
for on, ek in (('', 'e'), ('k_', 'k')):
    arm = bpy.data.objects[on + 'bomber'].parent; arm.animation_data_clear()
    for b in arm.pose.bones: b.matrix_basis = Matrix()
    bpy.context.view_layer.update()
    for t, i in (('l', 1), ('r', -1)):  # kollar asagi
        b = arm.pose.bones['upperarm_' + t]; m = b.matrix.copy(); b.matrix = Matrix.Translation(m.translation) @ Matrix.Rotation(math.radians(62) * i, 4, 'Y') @ Matrix.Translation(-m.translation) @ m
    for ad, gor, z, boy in (('bomber', ('bomber', 'ic'), 1.2, 1.04), ('tisort', ('tisort',), 1.17, .92), ('kot', ('kot',), .52, 1.06)):
        for o in DUR: o.hide_render = True
        for g in gor: bpy.data.objects[on + g].hide_render = False; bpy.data.objects[on + g].hide_set(False)
        c.ortho_scale = boy; kam.location = (0, -4, z); kam.rotation_euler = (math.pi / 2, 0, 0); s.render.filepath = KOK + '/assets/ui/kiyafet/' + ad + '_' + ek + '.webp'; bpy.ops.render.render(write_still=True)
for o in DUR: o.hide_render = DUR[o]
