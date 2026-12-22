# blender -b punto.blend -P cek.py -- ornek olcek ad...
import bpy,sys,os,json,time,numpy as np;sys.path.insert(0,'.');sys.dont_write_bytecode=True
from ag import kamera;from mathutils import Vector
ar=sys.argv[sys.argv.index('--')+1:];ORN,OLC=int(ar[0]),float(ar[1]);sc=bpy.context.scene
def m(ad,c,r):
    M=bpy.data.materials.new(ad);M.use_nodes=True;b=next(n for n in M.node_tree.nodes if n.type=='BSDF_PRINCIPLED');b.inputs['Base Color'].default_value=(c,c,c*1.01,1);b.inputs['Roughness'].default_value=r;return M
# fon: zemin + kavisli duvar
pr=[(0,0),(9,0)]+[(15+6*np.sin(t),6-6*np.cos(t)) for t in np.linspace(0,np.pi/2,14)]+[(21,16)];n=96;V=[(r*np.cos(a),r*np.sin(a),z) for a in np.linspace(0,2*np.pi,n,False) for r,z in pr];k=len(pr);F=[(i*k+j,((i+1)%n)*k+j,((i+1)%n)*k+j+1,i*k+j+1) for i in range(n) for j in range(k-1)];me=bpy.data.meshes.new('fon');me.from_pydata(V,[],F);me.polygons.foreach_set('use_smooth',[True]*len(F));me.materials.append(m('zemin',.22,.42));sc.collection.objects.link(bpy.data.objects.new('fon',me))
w=bpy.data.worlds.new('d');sc.world=w;w.use_nodes=True;nt=w.node_tree;bg=next(n for n in nt.nodes if n.type=='BACKGROUND');tc=nt.nodes.new('ShaderNodeTexCoord');sx=nt.nodes.new('ShaderNodeSeparateXYZ');cr=nt.nodes.new('ShaderNodeValToRGB');nt.links.new(tc.outputs['Generated'],sx.inputs[0]);nt.links.new(sx.outputs[2],cr.inputs[0]);nt.links.new(cr.outputs[0],bg.inputs[0]);E=cr.color_ramp.elements;E[0].position=0;E[0].color=(.42,.44,.47,1);E[1].position=.5;E[1].color=(.62,.65,.7,1);bg.inputs[1].default_value=.5
def isik(loc,s,g,hed=(0,0,.6)):
    l=bpy.data.lights.new('a','AREA');l.shape='RECTANGLE';l.size,l.size_y=s;l.energy=g;o=bpy.data.objects.new('a',l);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(hed)-Vector(loc)).to_track_quat('-Z','Y').to_euler();o.visible_camera=False
isik((0,0,5),(2.2,7),260);isik((-6,-1,5.2),(1.4,8),330);isik((6,-1,5.2),(1.4,8),260);isik((-3,7,3),(6,1),150);isik((0,-8,3),(6,1),150)
def kam(ad,loc,hed,f):
    c=bpy.data.cameras.new(ad);c.lens=f;o=bpy.data.objects.new(ad,c);sc.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(hed)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
K=dict(c1=(lambda:kamera('c1',(1600,1200)),(1600,1200)),c2=(lambda:kamera('c2',(1600,1060)),(1600,1060)),yan=(lambda:kam('y',(-14,-.15,1.2),(0,-.15,.72),105),(1600,760)),on=(lambda:kam('o',(0,-13,1.3),(0,0,.72),170),(1300,1000)),arka=(lambda:kam('r',(0,13,1.3),(0,0,.72),170),(1300,1000)),sol=(lambda:kam('s',(4.2,-6.2,1.5),(.05,-.15,.66),58),(1600,1000)),ust=(lambda:kam('u',(-3.2,-5.4,4.2),(0,-.1,.6),50),(1600,1100)),far=(lambda:kam('f',(-1.9,-4.6,1.15),(-.5,-1.9,.62),70),(1500,1000)),stop=(lambda:kam('t',(-2.2,4.4,1.5),(-.45,1.6,.95),70),(1500,1000)))
sc.render.engine='CYCLES';sc.cycles.samples=ORN;sc.cycles.use_denoising=True;sc.cycles.max_bounces=6;sc.render.threads_mode='FIXED';sc.render.threads=13;sc.view_settings.view_transform='AgX';sc.view_settings.look=next((l for l in('AgX - Medium High Contrast','Medium High Contrast') if l in [i.identifier for i in bpy.types.ColorManagedViewSettings.bl_rna.properties['look'].enum_items]),'None') ;sc.view_settings.exposure=.3;sc.render.use_persistent_data=True;sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=92
for a in ar[2:]:
    t=time.time();f,wh=K[a];sc.camera=f();sc.render.resolution_x,sc.render.resolution_y=wh;sc.render.resolution_percentage=int(OLC*100);sc.render.filepath=os.getcwd()+f'/r_{a}.jpg';bpy.ops.render.render(write_still=True);print('cekim',a,round(time.time()-t,1))
