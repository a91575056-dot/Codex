"""Build the Miez workforce asset with Blender 4.3.2, including skeletal clips.

Run from the project root with: blender -b -t 4 --factory-startup -P tools/human.py
PREVIEW=1 additionally renders a clothed lighting study to scratch/people3/.
A pinned CC0 MakeHuman mesh supplies facial and hand anatomy. Only these
regions are kept. Garment cuts, shoes, features, hairstyles and rig are
generated in this script.
Source header of hm08 base.obj:
"This asset was explicitly released as CC0 in september 2020."
Copyright (C) 2020 Data Collection AB, Joel Palmius and Jonas Hauquier.
https://creativecommons.org/publicdomain/zero/1.0/
The versioned MakeHuman URL (uri below) and SHA-256 pin ensure the same input. Dimensions below are in metres, Y up, +Z forward.
"""

import bpy
import os
import hashlib
from math import sin, cos, radians, pi, sqrt
from pathlib import Path
from urllib.request import urlopen
from mathutils import Euler, Matrix, Vector

OUT=Path('scratch/people3')
OUT.mkdir(exist_ok=True,parents=True)
Path('art').mkdir(exist_ok=True)
Path('public/v3').mkdir(exist_ok=True,parents=True)
source=OUT/'base.obj'
uri=('https://raw.githubusercontent.com/makehumancommunity/makehuman/'
     'a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj')
if not source.exists():
    with urlopen(uri, timeout=40) as response:
        source.write_bytes(response.read())
if hashlib.sha256(source.read_bytes()).hexdigest()!='8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c':
    raise RuntimeError('Unexpected revision of CC0 hm08 base')

bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=24
scene.render.film_transparent=True
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Studio')
scene.world.color=(.32,.32,.34)
bones={}
def bone(name,xyz,parent=None):
    bones[name]=(xyz,parent)

bone('Root',(0,.94,0))
bone('Spine',(0,.998,0),'Root')
bone('Chest',(0,1.24,0),'Spine')
bone('Head',(0,1.488,.003),'Chest')
for sign,side in ((-1,'R'),(1,'L')):
    bone('Shoulder'+side,(sign*.194,1.416,0),'Chest')
    bone('Elbow'+side,(sign*.237,1.118,0),'Shoulder'+side)
    bone('Hand'+side,(sign*.249,.867,.004),'Elbow'+side)
    bone('Thigh'+side,(sign*.092,.902,0),'Root')
    bone('Knee'+side,(sign*.092,.508,.008),'Thigh'+side)
    bone('Foot'+side,(sign*.092,.093,0),'Knee'+side)

def b(xyz):return (xyz[0],-xyz[2],xyz[1])
rigdata=bpy.data.armatures.new('CrewRig')
rig=bpy.data.objects.new('CrewRig',rigdata)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig
rig.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for name,(loc,parent) in bones.items():
    bb=rigdata.edit_bones.new(name)
    bb.head=b(loc)
    bb.tail=Vector(bb.head)+Vector((0,0,.085))
    if parent: bb.parent=rigdata.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
rig.select_set(False)

def linear(hexvalue):
    f=int(hexvalue,16)/255
    return f/12.92 if f<=.04045 else ((f+.055)/1.055)**2.4
def rgb(h):return tuple(linear(h[i:i+2]) for i in [0,2,4])+(1,)
materials={}
def material(name,h,rough=.74,metal=0.):
    m=bpy.data.materials.new(name)
    m.diffuse_color=rgb(h)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=m.diffuse_color
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    materials[name]=m
for name,h in {
 'Skin':'c58967','Lips':'95524a','Iris':'392d27','White':'d3ccc2',
 'Hair':'34241d','Bun':'34241d','Beard':'38261c','Shirt':'eee4ce',
 'Pants':'303844','Leather':'5e3620','Rubber':'272321','Bib':'375450',
 'Strap':'995125','Foil':'eec578','Spec':'f9e9cf'
}.items():material(name,h,.38 if name in ('Iris','White','Leather','Foil') else .77,.55 if name=='Foil' else 0)

def blend(a,other,amt):
    if amt<=0:return {a:1}
    if amt>=1:return {other:1}
    return {a:1-amt,other:amt}
def torso(y):
    if y<1.2:return blend('Root','Spine',(y-.945)/.162)
    return blend('Spine','Chest',(y-1.20)/.124)
def limb(y,side):
    if y>1.35:return blend('Shoulder'+side,'Chest',(y-1.387)/.138)
    return blend('Elbow'+side,'Shoulder'+side,(y-1.058)/.112)
def leg(y,side):
    if y>.78:return blend('Thigh'+side,'Root',(y-.838)/.136)
    if y<.23:return blend('Foot'+side,'Knee'+side,(y-.09)/.10)
    return blend('Knee'+side,'Thigh'+side,(y-.45)/.115)
batches={}
def mesh(key,points,polys,skin,reverse=False):
    verts,faces,weight=batches.setdefault(key,([],[],[]))
    off=len(verts)
    for q in points:
        verts.append(b(q))
        bind=skin(q) if callable(skin) else skin
        weight.append({bind:1} if isinstance(bind,str) else bind)
    faces.extend([tuple(i+off for i in (reversed(f) if reverse else f)) for f in polys])
def grid(name,rows,bind,wrap=True,cap=False,reverse=False):
    n=len(rows[0])
    verts=[q for r in rows for q in r]
    faces=[]
    for j in range(len(rows)-1):
        for i in range(n if wrap else n-1):
            a=j*n+i;c=j*n+(i+1)%n
            faces.append((a,c,c+n,a+n))
    if cap:
        faces.append(tuple(reversed(range(n))))
        faces.append(tuple(range(len(verts)-n,len(verts))))
    mesh(name,verts,faces,bind,reverse)
def rings(name,profiles,bind,n=14,cap=True,fold=0,rot=0):
    rows=[]
    for k,(y,x,z,w,d) in enumerate(profiles):
        row=[]
        for i in range(n):
            a=i*2*pi/n
            f=1+fold*(.8*sin(5*a+k*.2)+.4*cos(a*3-k))
            dx,dz=sin(a)*w*f,cos(a)*d*f
            row.append((x+cos(rot)*dx+sin(rot)*dz,y,z+cos(rot)*dz-sin(rot)*dx))
        rows.append(row)
    grid(name,rows,bind,cap=cap)
def orb(name,center,size,bind,n=9,m=6,rot=0):
    x,y,z=center;w,h,d=size
    rings(name,[(y+h*sin(a),x,z,w*cos(a),d*cos(a)) for a in [-1.51+i*3.02/m for i in range(m+1)]],bind,n=n,rot=rot)
def ribbon(name,track,width,bind):
    rows=[]
    for i,q in enumerate(track):
        v=Vector(track[min(i+1,len(track)-1)])-Vector(track[max(0,i-1)])
        side=Vector((v.y,-v.x,0)).normalized()*(width*.5)
        rows.append((Vector(q)-side,Vector(q)+side))
    grid(name,rows,bind,wrap=False)
def tube(name,track,radii,bind,n=6):
    rows=[]
    for i,p in enumerate(track):
        v=(Vector(track[min(i+1,len(track)-1)])-Vector(track[max(0,i-1)])).normalized()
        u=Vector((0,0,1)).cross(v)
        if u.length<.0001:u=Vector((1,0,0))
        u.normalize()
        w=v.cross(u)
        r=radii[i] if isinstance(radii,list) else radii
        rows.append([Vector(p)+r*(u*cos(j*2*pi/n)+w*sin(j*2*pi/n)) for j in range(n)])
    grid(name,rows,bind,cap=True)

# Facial anatomy and hands. Assume body group faces use an outward winding.
verts=[]
faces=[]
body=False
for line in source.read_text().splitlines():
    if line.startswith('v '):verts.append(Vector(tuple(map(float,line.split()[1:4]))))
    if line.startswith('g '):body=line.strip()=='g body'
    if body and line.startswith('f '):faces.append([int(t.split('/')[0])-1 for t in line.split()[1:]])
def headpos(v):
    x,y,z=v
    return (x*.105, y*.100+.906,(z-.22)*.102)
def neck(p):return blend('Chest','Head',(p[1]-1.459)/.071)
def region(selected,mapper,bind):
    index={};points=[];skinfaces=[]
    for f in selected:
        for i in f:
            if i not in index:
                index[i]=len(points);points.append(mapper(verts[i]))
        skinfaces.append([index[i] for i in f])
    mesh('Skin',points,skinfaces,bind)
region([f for f in faces if all(verts[i].y>5.66 and abs(verts[i].x)<.96 for i in f)],headpos,neck)
# Lip volume, brows and eyes follow hm08's own landmarks.
for s,k in ((-1,'R'),(1,'L')):
    eye=headpos(Vector((s*.306,7.286,1.25)))
    orb('White',eye,(.0149,.0146,.0147),'Head',12,8)
    orb('Iris',(eye[0],eye[1]+.0005,eye[2]+.0131),(.0063,.0063,.0028),'Head',12,6)
    orb('Spec',(eye[0]-.0013,eye[1]+.0028,eye[2]+.0158),(.0012,.001,.0008),'Head',6,4)
    def surface(x,y):
        samples=[q for q in verts[:13380] if q.y>6 and q.z>.84]
        near=sorted(samples,key=lambda p:(p.x-x)**2+(p.y-y)**2)[:4]
        return sum(p.z for p in near)/4
    brow=[(.125,7.451),(.181,7.475),(.32,7.508),(.447,7.506),(.531,7.453),(.58,7.428)]
    tube('Hair',[headpos((x*s,y,surface(x*s,y)+.022)) for x,y in brow],[.0016,.0036,.004,.0037,.0021,.0006],'Head')
    cx=Vector((s*4.31185,2.4518125,1.75655))
    axis=Vector((s*.25,-.55,.86)).normalized()
    side=Vector((s,0,0))
    side=(side-side.dot(axis)*axis).normalized()
    front=side.cross(axis).normalized()
    def handmap(v):
        a=v-cx
        return (s*(.249+a.dot(side)*.087),.871-a.dot(axis)*.099,.004+s*a.dot(front)*.09)
    selected=[f for f in faces if all(verts[i].x*s>3.62 and (verts[i]-cx).dot(axis)>-.34 for i in f)]
    # Hand map local vectors are reflected on one axis.
    region([list(reversed(f)) for f in selected],handmap,'Hand'+k)
for y0 in [6.566,6.614]:
    track=[]
    for i in range(-4,5):
        x=.055*i
        y=y0+.04*(x/.22)**2
        track.append(headpos((x,y,surface(x,y)+.024)))
    tube('Lips',track,[.001,.0018,.0028,.003,.003,.003,.0028,.0018,.001],'Head')
# Sculpted hair cap, directional locks, optional long bun and beard.
rows=[]
for j in range(13):
    row=[]
    for i in range(40):
        a=i*2*pi/40
        f=cos(a)
        lower=1.631+.052*max(0,f)**.8-.076*max(0,-f)**1.5+.004*sin(2*a)+.003*cos(3*a)
        y=lower+(1.785-lower)*sin(pi*.495*j/12)
        r=sqrt(max(.0001,1.-((y-1.648)/.137)**2))
        dx=.09*r*(1+.036*sin(8*a+j*.38)+.02*sin(3*a))
        dz=.117*r*(1+.05*cos(6*a+j*.25))
        row.append((dx*sin(a),y,.036+dz*f))
    rows.append(row)
grid('Hair',rows,'Head',cap=True)
for i in range(8):
    x=-.056+i*.015
    tube('Hair',[(x,1.683-.006*abs(i-3),.14-.0038*(i-3)**2),
                 (x-.005,1.697,.142-.0038*(i-3)**2),
                 (x+.01,1.74,.117-.0035*(i-3)**2),
                 (x+.025,1.766,.06-.003*(i-3)**2),
                 (x+.029,1.75,.008)],[.004,.014,.017,.016,.004],'Head',8)
for s in (-1,1):
    tube('Hair',[(s*.078,1.61,.071),(s*.074,1.646,.08),(s*.069,1.693,.08),
                 (s*.061,1.728,.042),(s*.048,1.704,-.01)],
                 [.002,.01,.016,.013,.006],'Head',8)
orb('Bun',(0,1.639,-.088),(.067,.059,.064),'Head',16,10)
orb('Bun',(0,1.668,-.058),(.052,.05,.045),'Head',12,7)
for s in [-1,1]:
    track=[(.064*s,1.63,.082),(.061*s,1.587,.086),(.055*s,1.562,.095),
            (.045*s,1.546,.105),(.020*s,1.537,.127),(0,1.536,.135)]
    tube('Beard',track,[.006,.011,.013,.013,.014,.013],'Head',8)
    tube('Beard',[(0,1.582,.140),(.012*s,1.578,.14),(.023*s,1.573,.136),(.034*s,1.556,.12)],[.003,.006,.005,.005],'Head')

# Shirt torso, spread collar, placket and cuffs.
rings('Shirt',[(.947,0,0,.151,.119),(.972,0,0,.158,.128),
 (1.007,0,.002,.165,.124),(1.043,0,.005,.144,.115),(1.105,0,.004,.151,.114),
 (1.24,0,.001,.172,.118),(1.321,0,.005,.19,.127),(1.362,0,0,.203,.118),
 (1.412,0,-.009,.223,.105),(1.451,0,-.009,.198,.089),
 (1.466,0,-.012,.115,.070),(1.488,0,.003,.07,.061)],lambda p:torso(p[1]),20,fold=.025)
rings('Shirt',[(1.452,0,0,.074,.079),(1.505,0,.002,.069,.062),(1.51,0,.002,.065,.06)],'Chest',20,cap=False)
for s in (-1,1):
    points=[(x*s,y,z) for x,y,z in [(.006,1.484,.081),(.051,1.517,.046),(.088,1.46,.056),(.042,1.411,.115)]]
    mesh('Shirt',points,[(0,1,2,3)],'Chest',reverse=s>0)
for h,z in [(1.428,.103),(1.368,.127),(1.298,.136),(1.21,.124),(1.126,.124)]:
    orb('Leather',(0,h,z),(.005,.005,.003),torso(h),7,4)
# High-waist tailored trousers and optional bib apron.
rings('Pants',[(.826,0,-.004,.125,.076),(.856,0,-.005,.158,.102),
 (.893,0,-.011,.175,.122),(.964,0,-.008,.161,.123),(.994,0,-.004,.159,.127)],'Root',20)
rings('Leather',[(.963,0,-.002,.163,.133),(.997,0,-.002,.164,.132)],'Root',20,False)
def panel(name,profiles,n=13,bind=None,variation=0):
    rows=[]
    for i,(y,w,depth,drop) in enumerate(profiles):
        row=[]
        for j in range(n):
            f=(2*j/(n-1)-1)
            v=(w*f,y,depth-drop*f*f+variation*sin(4*pi*f+.4*i))
            row.append(v)
        rows.append(row)
    grid(name,rows,bind or (lambda p:torso(p[1])),wrap=False)
panel('Bib',[(.795,.155,.173,.061),(.814,.158,.172,.064),(.903,.164,.158,.070),
 (.98,.165,.15,.066),(1.076,.136,.138,.048),(1.21,.123,.142,.043),
 (1.359,.108,.151,.026),(1.367,.108,.151,.026)],variation=.003)
panel('Bib',[(1.08,.079,.146,.013),(1.16,.078,.157,.012),(1.166,.077,.157,.012)])
panel('Strap',[(1.155,.078,.159,.012),(1.166,.078,.159,.012)])
for s in [-1,1]:
    track=[(x*s,y,z) for x,y,z in [(.092,1.344,.141),(.092,1.37,.14),(.093,1.419,.105),
    (.089,1.462,.070),(.085,1.488,.02),(.082,1.488,-.05),(.096,1.445,-.105),
    (.106,1.354,-.117),(.145,1.227,-.087),(.162,1.006,-.048)]]
    tube('Strap',track,.011,'Chest',6)
    orb('Foil',(s*.092,1.345,.15),(.007,.007,.005),'Chest',7,4)
rings('Bib',[(.98,0,0,.171,.144),(1.017,0,0,.172,.145)],'Root',22,False)

for s,k in ((-1,'R'),(1,'L')):
    def forearm(p):return limb(p[1],k)
    def fromleg(p):return leg(p[1],k)
    rings('Shirt',[(1.112,s*.238,0,.048,.055),(1.148,s*.233,0,.055,.058),
        (1.192,s*.234,-.002,.063,.063),(1.258,s*.227,0,.060,.072),
        (1.347,s*.222,-.001,.071,.079),(1.401,s*.211,0,.076,.082),
        (1.449,s*.192,-.005,.068,.068),(1.466,s*.179,-.01,.039,.044),
        (1.442,s*.167,-.012,.021,.032)],forearm,14,fold=.034)
    rings('Shirt',[(1.092,s*.237,0,.058,.056),(1.101,s*.237,0,.062,.063),
        (1.142,s*.236,0,.065,.062),(1.15,s*.236,0,.06,.059),
        (1.16,s*.236,0,.064,.065),(1.173,s*.236,0,.061,.061)],forearm,14,fold=.023)
    rings('Skin',[(.841,s*.249,.006,.025,.037),(.876,s*.249,.004,.0255,.034),
        (.927,s*.249,.003,.03,.036),(1.,s*.244,.002,.038,.044),
        (1.052,s*.242,0,.043,.048),(1.096,s*.24,-.001,.042,.045),
        (1.135,s*.236,0,.041,.043)],forearm,14)
    rings('Pants',[(.119,s*.092,-.01,.067,.069),(.137,s*.092,-.01,.067,.069),
        (.148,s*.093,-.006,.057,.056),(.164,s*.094,-.006,.060,.063),
        (.190,s*.095,-.004,.054,.065),(.275,s*.094,-.009,.053,.058),
        (.362,s*.092,-.016,.064,.067),(.444,s*.092,-.008,.064,.069),
        (.482,s*.092,.001,.064,.07),(.495,s*.092,.001,.068,.073),
        (.519,s*.092,.005,.068,.076),(.571,s*.092,.004,.073,.08),
        (.673,s*.092,0,.082,.087),(.798,s*.09,0,.09,.099),
        (.865,s*.086,-.005,.091,.112),(.903,s*.077,-.014,.088,.108),
        (.955,s*.076,-.012,.076,.098)],fromleg,16,fold=.024)
    # Shoe with separate outsole, shaped vamp, welt and criss-crossed laces.
    def shoe(name,levels):
        rows=[]
        for y,z,w,d in levels:
            row=[]
            for i in range(16):
                a=2*pi*i/16
                x=s*.092+sin(a)*w*(1+.15*cos(a))
                zz=z+(1 if cos(a)>=0 else -1)*abs(cos(a))**.68*d
                row.append((x,y,zz))
            rows.append(row)
        grid(name,rows,'Foot'+k,cap=True)
    shoe('Rubber',[(0,.062,.055,.125),(.007,.062,.061,.129),
        (.027,.062,.061,.129),(.033,.062,.058,.127)])
    shoe('Leather',[(.03,.062,.06,.128),(.055,.06,.059,.127),(.066,.056,.058,.118),
        (.084,.027,.055,.091),(.113,.006,.053,.067),(.142,-.006,.054,.055)])
    for j in range(3):
        y=.101-.009*j
        z=.096+.010*j
        tube('Rubber',[(-.036+s*.092,y-.005,z),(.092*s,y+.003,z+.009),(.036+s*.092,y-.005,z)],.003,'Foot'+k,5)

# One deformable geometry per surface. Clean double points before reducing the
# dense source landmarks. Use smooth joints and four or fewer influences.
for key,(positions,polygons,weights) in batches.items():
    data=bpy.data.meshes.new(key)
    data.from_pydata(positions,[],polygons)
    obj=bpy.data.objects.new(key,data)
    scene.collection.objects.link(obj)
    data.materials.append(materials[key])
    tags={n:obj.vertex_groups.new(name=n) for n in bones}
    for i,table in enumerate(weights):
        for n,weight in table.items(): tags[n].add([i],weight,'REPLACE')
    for p in data.polygons: p.use_smooth=True
    if key=='Skin':
        mod=obj.modifiers.new('Mobile face and hand topology','DECIMATE')
        mod.ratio=.445
        bpy.context.view_layer.objects.active=obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    mod=obj.modifiers.new('Skin','ARMATURE'); mod.object=rig; obj.parent=rig

def animate(clip,n):
    rig.animation_data_create()
    action=bpy.data.actions.new(clip)
    rig.animation_data.action=action
    action.use_fake_user=True
    for frame in range(0,n+1,2):
        phase=frame/n*2*pi
        a=sin(phase);c=cos(phase)
        locomotion=clip in ('walk','run','turn')
        running=clip=='run'
        turning=clip=='turn'
        strength=(1.32 if running else .52 if turning else 1) if locomotion else 0
        push=(1-c)*.5
        reach=sin(phase)*.5+.5
        work=clip in ('mix','bake','serve')
        def pose(bone,pitch=0,yaw=0,roll=0):
            b=rig.pose.bones[bone]
            b.rotation_mode='QUATERNION'
            b.rotation_quaternion=Euler((radians(pitch),radians(yaw),radians(roll)),'XYZ').to_quaternion()
            b.keyframe_insert('rotation_quaternion',frame=frame,group=bone)
        stance_offset=.005*a if not locomotion else .018*strength*sin(phase*2)
        if clip=='mix': stance_offset-=.029+.014*push
        if clip=='bake':stance_offset-=.016+.022*push
        if running:stance_offset-=.016
        root=rig.pose.bones['Root']
        root.location=(.016*c if locomotion else .002*a,stance_offset,0)
        root.keyframe_insert('location',frame=frame,group='Root')
        pose('Root',0,-5*a*strength,1.2*c*strength)
        lean={'mix':8+6*push,'bake':5+7*push,'serve':2+4*push}.get(clip,7 if running else 0)
        pose('Spine',lean+(.4*a if clip=='idle' else 0),4*a*strength-8*push*turning,0)
        pose('Chest',1.2+.62*c,6*a*strength+(-9*push if clip=='serve' else 0)-10*push*turning,0)
        pose('Head',-4+2*sin(phase+.8)+(14 if work else 0),-3*a*strength+4*c-16*push*turning,0)
        for s,side in ((1,'L'),(-1,'R')):
            stride=s*a
            # Positive pitch rotates the downward femur backward. The trailing
            # shin bends most between toe-off and swing, as stride changes sign.
            swing=max(0,-s*c)
            flex=(5+16*swing+max(0,stride)*8)*strength
            if running:flex+=(43*swing+10)
            if clip in ('mix','bake'):flex=8+8*push
            thigh=18*stride*strength-flex*.47
            pose('Thigh'+side,thigh,-3*s,s*(1+1.6*turning*push))
            pose('Knee'+side,flex)
            pose('Foot'+side,-thigh-flex+max(0,stride)*strength*10)
            upper=-18*stride*strength+4+1.5*c
            lower=-13-8*strength+4*stride
            if running:upper+=17;lower=-65-8*stride
            spread=3
            twist=0
            wrist=0
            if clip=='mix':
                upper=-18-20*push+3*a*s;lower=-69+38*push
                spread=6;twist=-29*s;wrist=17
            if clip=='bake':
                upper=-16-35*push+4*s;lower=-76+40*push
                spread=3;twist=-17*s;wrist=16
            if clip=='serve':
                upper=-18-(41 if s==-1 else 16)*push
                lower=-63+(31 if s==-1 else 9)*push
                spread=4;twist=-20*s;wrist=8
            pose('Shoulder'+side,upper,twist,s*spread)
            pose('Elbow'+side,lower)
            pose('Hand'+side,wrist)
    for curve in action.fcurves:
        for f in curve.keyframe_points: f.interpolation='LINEAR'
    return action

clips={k:animate(k,n) for k,n in [('idle',68),('walk',24),('run',16),('mix',22),('bake',38),('serve',30),('turn',20)]}
rig.animation_data.action=clips['idle']
scene.frame_start=0;scene.frame_end=68;scene.frame_set(0)
bpy.ops.wm.save_as_mainfile(filepath=str(Path('art/human.blend').resolve()),compress=True)
bpy.ops.export_scene.gltf(filepath=str(Path('public/v3/human.glb').resolve()),export_format='GLB',
 export_animations=True,export_animation_mode='ACTIONS',export_frame_step=2,export_optimize_animation_size=True,
 export_yup=True,export_skins=True,export_normals=True,export_materials='EXPORT',export_texcoords=False)

if os.environ.get('PREVIEW'):
    for n in ('Bun','Beard'):bpy.data.objects[n].hide_render=n!=os.environ.get('STYLE','Beard')
    scene.render.engine='CYCLES'
    scene.cycles.samples=12
    scene.cycles.use_denoising=False
    scene.render.resolution_x=500;scene.render.resolution_y=850
    scene.render.resolution_percentage=100
    def aim(o,tgt):o.rotation_euler=(Vector(tgt)-o.location).to_track_quat('-Z','Y').to_euler()
    def light(pos,energy,size):
        bpy.ops.object.light_add(type='AREA',location=pos)
        l=bpy.context.object; l.data.energy=energy;l.data.shape='DISK';l.data.size=size;aim(l,(0,0,1.18))
    light((-3,-4,3.8),530,4)
    light((3,-1,2.1),230,3)
    light((0,2,3.3),560,2)
    bpy.ops.object.camera_add(location=(1.9,-4.8,1.64))
    cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=1.99;aim(cam,(0,0,.91))
    for clip in os.environ.get('POSES','idle,mix,walk').split(','):
        rig.animation_data.action=clips.get(clip,clips['idle'])
        scene.frame_set({'mix':8,'bake':18,'walk':6,'run':5,'serve':15}.get(clip,0))
        if clip=='face':
            cam.data.ortho_scale=.52;cam.location=(.42,-3,1.7);aim(cam,(0,0,1.562))
        scene.render.filepath=str((OUT/(clip+'.png')).resolve())
        bpy.ops.render.render(write_still=True)
