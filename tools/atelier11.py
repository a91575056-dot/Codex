"""Blender 4.3.2 • blender -b --factory-startup --python-exit-code 1 -P tools/atelier11.py"""
from pathlib import Path
import bpy,math,random
from math import pi
root=Path(__file__).resolve().parents[1]
random.seed(19)
bpy.ops.wm.read_factory_settings(use_empty=True)
# Pieces are authored in shop coordinates, +z faces the counter.
cream='ffe3aa'; jade='14605a'; oak='a85528'; metal='374752'; brass='d69b48'; red='ac392a'
m=bpy.data.materials.new('Enamel')
m.use_nodes=True
n=m.node_tree.nodes.new('ShaderNodeVertexColor');n.layer_name='Color'
shader=m.node_tree.nodes['Principled BSDF']
m.node_tree.links.new(n.outputs[0],shader.inputs['Base Color'])
shader.inputs['Roughness'].default_value=.43
parts=[]
def finish(x,y,z,c):
 o=bpy.context.object
 o.location=(x,-z,y)
 o.data.materials.append(m)
 attr=o.data.color_attributes.new(name='Color',type='BYTE_COLOR',domain='CORNER')
 col=[int(c[i:i+2],16)/255 for i in (0,2,4)]+[1]
 for v in attr.data:v.color_srgb=col
 o.data.color_attributes.active_color=attr
 parts.append(o)
 return o
def box(x,y,z,w,h,d,c,r=.025):
 bpy.ops.mesh.primitive_cube_add(size=1)
 o=bpy.context.object;o.dimensions=(w,d,h)
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 if r:
  b=o.modifiers.new('Soft edge','BEVEL');b.width=min(r,w*.4,h*.4,d*.4);b.segments=1 if r<.04 else 2
  bpy.ops.object.modifier_apply(modifier=b.name)
 return finish(x,y,z,c)
def cyl(x,y,z,r,h,c,front=False):
 bpy.ops.mesh.primitive_cylinder_add(vertices=12,radius=r,depth=h)
 o=finish(x,y,z,c)
 if front:o.rotation_euler.x=pi/2
 return o
def orb(x,y,z,w,h,d,c):
 bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1 if w<.14 or h>.3 else 2,radius=1)
 o=finish(x,y,z,c);o.scale=(w,d,h)
 for f in o.data.polygons:f.use_smooth=True
 return o
def save(name):
 bpy.ops.object.select_all(action='DESELECT')
 for o in parts:o.select_set(True)
 bpy.context.view_layer.objects.active=parts[0]
 bpy.ops.object.join()
 o=bpy.context.object
 bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
 o.name=name
 parts.clear()
def base(c):
 box(0,.43,0,1.75,.84,1,c,.065)
 box(0,.87,0,1.82,.1,1.05,cream)
 for x in (-.42,.42):
  box(x,.45,.51,.74,.64,.05,oak)
  box(x,.46,.54,.6,.49,.038,c)
  box(x,.63,.58,.19,.035,.06,brass)
base(jade)
for x in [-.57,0,.57]:
 cyl(x,1.39,0,.25,.93,cream);cyl(x,1.84,0,.275,.075,brass)
 for y in (1.14,1.6):cyl(x,y,0,.258,.055,jade)
 box(x,1.37,.255,.21,.23,.02,oak)
save('Store')
box(0,.043,0,.74,.1,.77,red,.05)
box(0,.43,-.22,.37,.78,.3,red,.1)
box(0,.8,0,.52,.27,.82,red,.12)
cyl(0,.61,.18,.04,.37,metal)
cyl(0,.8,.42,.088,.08,brass,True)
orb(0,.31,.13,.326,.245,.326,'c5bcb0')
cyl(0,.4,.13,.33,.055,'eee6d2')
save('Mixer')
box(0,1.04,0,1.84,2.08,1.14,jade,.13)
for y in [.52,1.34]:
 box(0,y,.565,1.67,.72,.14,brass,.065)
 box(0,y,.648,1.48,.51,.06,metal)
 box(0,y,.684,1.38,.34,.02,'9a4217')
 for x in [-.44,0,.44]:orb(x,y,.701,.18,.09,.025,'ffac43')
 box(0,y+.30,.72,1.09,.052,.095,cream)
for x in [-.64,-.42,.42,.64]:cyl(x,1.886,.591,.069,.09,cream,True)
save('Oven')
base(oak)
for x in [-.74,.74]:box(x,1.18,-.27,.08,.60,.08,brass)
box(0,1.49,-.27,1.63,.13,.37,red)
for i in range(7):cyl(-.57+i*.19,1.49,-.06,.035,.05,cream,True)
box(.5,1.17,0,.28,.42,.17,jade)
save('Sealer')
base(metal)
for j in range(10):
 o=cyl(j*.17-.77,.99,0,.078,.97,'a7bab8',True)
for z in [-.51,.51]:box(0,.99,z,1.82,.12,.06,brass)
save('Belt')
base(jade)
for x in [-.82,.82]:
 for z in [-.46,.46]:cyl(x,1.19,z,.034,.55,brass)
box(0,1.48,0,1.81,.08,1.01,oak)
for x in [-.55,0,.55]:
 for z in [-.21,.2]:
  orb(x,1.06,z,.21,.13,.15,'e18c39')
  for a in [-.06,.06]:box(x+a,1.18,z,.027,.03,.156,cream,.01)
save('Display')
for i,c in enumerate(['eece86','c96c26','914329']):
 orb(0,.115,0,.186,.126,.143,c)
 for a in [-.067,0,.067]:box(a,.235,0,.023,.026,.115,cream)
 save('Bread'+str(i))
box(0,.13,0,.38,.26,.32,'c88744');box(0,.14,0,.06,.285,.33,cream);box(0,.135,.168,.12,.1,.016,jade)
save('Parcel')
box(0,.18,0,1.55,.36,.57,oak,.055)
for i in range(11):
 x=random.uniform(-.66,.66)
 orb(x,random.uniform(.36,.74),random.uniform(-.15,.15),.25,.32,.24,random.choice(['316454','619046','84a94c']))
 for j in range(2):orb(x,.68+random.random()*.24,.16,.059,.068,.055,random.choice(['ed9c32','d86144','fff3be']))
save('Herbs')
for j in range(9):
 x=(j-4)*.2;c=cream if j%2 else red
 box(x,.0,.13,.202,.06,.76,c,.006).rotation_euler.x=.24
 box(x,-.16,.49,.201,.18,.044,c)
save('Canopy')
for s in [-1,1]:
 box(s*.77,1.21,0,.145,2.42,.26,cream)
for i in range(16):
 a=(i+.5)*pi/16
 box(.77*math.cos(a),2.4+.77*math.sin(a),0,.157,.16,.25,cream,.012).rotation_euler.y=-a
save('Arch')
# Terracotta dome, voussoirs and a bed of coals
box(0,.48,0,1.72,.96,1.14,oak,.085)
box(0,.91,.06,1.9,.14,1.38,cream,.04)
orb(0,.95,0,.88,.86,.64,'c55731')
orb(0,1.01,.49,.55,.52,.14,'482219')
for i in range(11):
 a=(i+.5)*pi/11
 box(.57*math.cos(a),1+.57*math.sin(a),.55,.16,.15,.29,cream if i!=5 else brass,.02).rotation_euler.y=-a
for j in range(7):
 orb((j-3)*.117,1.04,.625,.073,.11+.05*(j%3),.056,'ffae24' if j%2 else 'f7601b')
for j in range(5):box(.28*(j-2),.44,.61,.25,.66,.07,'90411f',.02)
box(.46,1.76,-.12,.34,.63,.37,red)
box(.46,2.07,-.12,.44,.12,.47,cream)
save('Hearth')
# Bonbon lacquer, recessed panels, scalloped linen and brass feet.
for paint,name in [('157e78','Lagoon'),('c14940','Paprika'),('656496','Plum')]:
 for x in [-.69,.69]:
  for z in [-.37,.37]:cyl(x,.1,z,.08,.2,brass)
 box(0,.51,0,1.7,.79,1,paint,.115)
 for x in [-.4,.4]:
  box(x,.51,.49,.75,.59,.065,brass,.032)
  box(x,.51,.526,.69,.53,.05,paint,.025)
  cyl(x,.66,.585,.052,.065,cream,True)
 box(0,.92,0,1.88,.14,1.14,'f2b260',.065)
 box(0,.984,.14,.68,.025,.77,cream,.01)
 for x in [-.285,.285]:box(x,1.0,.14,.035,.01,.76,red)
 save(name)
# Hand-shaped braided wreath
for i in range(16):
 a=i*pi/8
 orb(math.cos(a)*.39,math.sin(a)*.39,0,.093,.159,.094,'fca932' if i%2 else 'ffe797').rotation_euler.y=a+.52
save('Wreath')
cyl(0,.07,0,.157,.14,'fff4db')
for x,z in [(0,0),(.1,.05),(-.1,.05),(0,-.09)]:
 orb(x,.17,z,.137,.128,.14,'fff6df')
save('Toque')
# Citrus espaliers, lanterns and bunting
for i in range(6):
 x=random.uniform(-.8,.8);y=random.uniform(.24,.75)
 orb(x,y,0,.51,.47,.47,random.choice(['176158','3d925b','75ac53']))
 orb(x,y+.25,.32,.109,.12,.11,'ff9728')
save('Citrus')
for i in range(9):
 x=(i-4)*.225
 box(x,0,0,.23,.035,.054,oak)
 orb(x,-.11,.01,.112,.194,.047,cream if i%2 else red)
save('Valance')
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/atelier11.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(root/'src/v11/atelier.glb'),export_format='GLB',export_vertex_color='ACTIVE')
