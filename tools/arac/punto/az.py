# oyun hali denemesi: kasa kac ucgene iner, sekli bozuluyor mu
import sys;sys.path.insert(0,'.');from ag import *
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;t=time.time();p,q,G=ag(.024)
def say(o):o.data.calc_loop_triangles();return len(o.data.loop_triangles)
o=nesne('kasa',p,q);n0=say(o);m=o.modifiers.new('d','DECIMATE');m.ratio=7000/n0;m.use_symmetry=True;m.symmetry_axis='X';bpy.context.view_layer.objects.active=o;o.select_set(True);bpy.ops.object.modifier_apply(modifier='d');me=o.data
v=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',v);v=v.reshape(-1,3);P=np.stack([v[:,0],-v[:,1],v[:,2]],1);F=lambda q:alan(np.abs(q[:,0]),q[:,1],q[:,2]);e=1e-3
f=F(P);print('kasa ucgen',n0,'->',say(o),'| yuzeyden sapma mm: ort %.1f, %%99 %.1f'%(np.abs(f).mean()*1000,np.percentile(np.abs(f),99)*1000))
C=np.array([np.mean([P[i] for i in g.vertices],0) for g in me.polygons]);print('ucgen ortasi sapma mm: ort %.1f, %%99 %.1f'%(np.abs(F(C)).mean()*1000,np.percentile(np.abs(F(C)),99)*1000))
N=np.stack([(F(P+d)-F(P-d)) for d in np.eye(3)*e],1);N=B(N/np.linalg.norm(N,axis=1)[:,None]);me.polygons.foreach_set('use_smooth',[True]*len(me.polygons));me.normals_split_custom_set_from_vertices(N.tolist())
k=bpy.data.objects.new('tel',me.copy());sc.collection.objects.link(k);k.data.materials.append(None);w=k.modifiers.new('w','WIREFRAME');w.thickness=.004;w.use_even_offset=False;k.color=(.05,.25,.7,1);k.hide_render=True
for L in(1.255,-1.255):
    for x in(-.71,.71):bpy.ops.mesh.primitive_cylinder_add(radius=.306,depth=.19,location=(x,-L,.306),rotation=(0,np.pi/2,0),vertices=40);bpy.context.object.color=(.08,.08,.09,1)
s=sc;s.render.engine='BLENDER_WORKBENCH';s.display.shading.light='STUDIO';s.display.shading.color_type='OBJECT';s.display.shading.show_cavity=False;s.view_settings.view_transform='Standard';o.color=(.75,.77,.8,1);s.camera=kamera('c1',(1600,1200));s.render.resolution_x,s.render.resolution_y=1600,1200;s.render.resolution_percentage=60;s.render.image_settings.file_format='JPEG'
import os
for i in(0,1):k.hide_render=not i;s.render.filepath=os.getcwd()+f'/az{i}.jpg';bpy.ops.render.render(write_still=True)
print('sure',round(time.time()-t))
