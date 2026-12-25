# Kalıptaki renk ve ayrıntıyı hafif ağın dokusuna işler: blender -b -P tools/karakter/yeni_pisir.py -- <çalışma klasörü> [boyut]
import bpy, sys, os, time, numpy as np
A = sys.argv[sys.argv.index('--') + 1:]; IS = os.path.abspath(A[0]); BOY = int(A[1]) if len(A) > 1 else 2048; T0 = time.time()
bpy.ops.wm.open_mainfile(filepath=IS + '/govde.blend'); sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False; sc.render.bake.use_selected_to_active = True; sc.render.bake.margin = 12
HI = bpy.data.objects['kalip']; M = HI.data.materials[0]; NT = M.node_tree; bs = next(n for n in NT.nodes if n.type == 'BSDF_PRINCIPLED'); out = next(n for n in NT.nodes if n.type == 'OUTPUT_MATERIAL'); renk = bs.inputs['Base Color'].links[0].from_socket; em = NT.nodes.new('ShaderNodeEmission'); NT.links.new(renk, em.inputs[0])
bs.inputs['Metallic'].default_value = 0
for l in list(bs.inputs['Metallic'].links): NT.links.remove(l)
ge = NT.nodes.new('ShaderNodeNewGeometry'); ek = NT.nodes.new('ShaderNodeEmission'); NT.links.new(ge.outputs['Position'], ek.inputs[0])
for ad, uzak in (('kafa', .012), ('uzuv', .0035)):
    o = bpy.data.objects[ad]; m = bpy.data.materials.new('p_' + ad); m.use_nodes = True; o.data.materials.clear(); o.data.materials.append(m); t = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = t
    for q in bpy.data.objects: q.select_set(q in (HI, o))
    bpy.context.view_layer.objects.active = o; sc.render.bake.cage_extrusion = uzak; sc.render.bake.max_ray_distance = uzak * 2
    for tur in ('renk', 'normal', 'konum'):
        im = bpy.data.images.new(f'{ad}_{tur}', BOY, BOY, alpha=tur == 'konum', float_buffer=tur == 'konum'); im.colorspace_settings.name = 'sRGB' if tur == 'renk' else 'Non-Color'; t.image = im; NT.links.new({'renk': em, 'normal': bs, 'konum': ek}[tur].outputs[0], out.inputs[0])
        bpy.ops.object.bake(type='NORMAL' if tur == 'normal' else 'EMIT')
        if tur == 'konum': a = np.empty(BOY * BOY * 4, np.float32); im.pixels.foreach_get(a); np.save(f'{IS}/{ad}_konum.npy', a.reshape(BOY, BOY, 4)); continue
        im.filepath_raw = f'{IS}/{ad}_{tur}.png'; im.file_format = 'PNG'; im.save(); print('%5.1f sn' % (time.time() - T0), ad, tur, flush=True)
print('BITTI')
