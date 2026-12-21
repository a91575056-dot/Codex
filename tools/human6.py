"""Build the Miez workforce asset with Blender 4.3.2, including skeletal clips.

Run from the project root with: blender -b -t 4 --factory-startup -P tools/human6.py
PREVIEW=1 additionally renders a clothed lighting study to scratch/people6/.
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
from math import sin, cos, radians, pi, sqrt, degrees, atan2, acos
from pathlib import Path
from urllib.request import urlopen
from mathutils import Euler, Matrix, Vector

OUT=Path('scratch/people6')
OUT.mkdir(exist_ok=True,parents=True)
Path('art').mkdir(exist_ok=True)
Path('public/v6').mkdir(exist_ok=True,parents=True)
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
    bone('Grip'+side,(sign*.249,.795,.009),'Hand'+side)
    bone('Thigh'+side,(sign*.092,.902,0),'Root')
    bone('Knee'+side,(sign*.092,.508,.008),'Thigh'+side)
    bone('Foot'+side,(sign*.092,.093,0),'Knee'+side)

# Facial anchors use the source mesh landmarks, in metres.
bone('Jaw',(0,1.59,.05),'Head')
for sign,side in ((-1,'R'),(1,'L')):
    socket=(sign*.03213,1.6346,.10506)
    bone('Eye'+side,socket,'Head')
    bone('Lid'+side,socket,'Head')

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
 'Locks':'32251f','Curls':'2b201d','Bob':'442d22','Frames':'493327',
 'Scarf':'b84325','Jersey':'405a6c','Stitch':'c4b9a7','Watch':'bb9659','Canvas':'365249',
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
def neck(p):
    x,y,z=p
    if y<1.535:return blend('Chest','Head',(y-1.459)/.071)
    if y<1.566 and z>.073:
        return blend('Head','Jaw',min((1.566-y)/.006,(z-.073)/.044))
    if 1.634<y<1.649 and z>.108:
        w=max(0,min(1,(y-1.634)/.004,(1.649-y)/.008,(.017-abs(abs(x)-.032))/.006))
        return blend('Head','Lid'+('R' if x<0 else 'L'),w)
    return 'Head'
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
    orb('Iris',(eye[0],eye[1]+.0005,eye[2]+.0131),(.0052,.0052,.0027),'Eye'+k,12,6)
    orb('Hair',(eye[0],eye[1]+.0004,eye[2]+.0155),(.0028,.0028,.00105),'Eye'+k,9,4)
    orb('Spec',(eye[0]-.0013,eye[1]+.0028,eye[2]+.0167),(.0012,.001,.0008),'Eye'+k,6,4)
    def surface(x,y):
        samples=[q for q in verts[:13380] if q.y>6 and q.z>.84]
        near=sorted(samples,key=lambda p:(p.x-x)**2+(p.y-y)**2)[:4]
        return sum(p.z for p in near)/4
    brow=[(.125,7.451),(.181,7.475),(.32,7.508),(.447,7.506),(.531,7.453),(.58,7.428)]
    tube('Hair',[headpos((x*s,y,surface(x*s,y)+.022)) for x,y in brow],[.0011,.0027,.0031,.0025,.0015,.00035],'Head')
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
    region([list(reversed(f)) for f in selected],handmap,lambda p: blend('Hand'+k,'Grip'+k,(.812-p[1])/.037))
    # Waterline above the sclera, wider at the outer edge.
    tube('Hair',[(eye[0]+s*x,eye[1]+y,eye[2]+z) for x,y,z in [
        (-.012,.002,.008),(-.006,.0055,.013),(.002,.0064,.014),(.008,.005,.012),(.014,.001,.006)]],
        [.0005,.0008,.0012,.001,.0004],'Lid'+k,5)
    # Eyelid shell follows the lash line over the eye on a blink.
    lid=[]
    for j in range(4):
        span=j/3
        curve=[]
        for i in range(-5,6):
            u=i/5
            x=.013*u
            y=.006*(1-u*u)+.001+span*.007
            z=.01575*sqrt(max(.04,1-(x/.0157)**2-(y/.0157)**2))
            curve.append((eye[0]+x,eye[1]+y,eye[2]+z))
        lid.append(curve)
    grid('Skin',lid,'Lid'+k,wrap=False)
    tube('Skin',[(eye[0]+.011*t,eye[1]-.004+.002*t*t,eye[2]+.0145-.005*t*t)
                 for t in (-1,-.5,0,.5,1)],[.0003,.0009,.001,.0008,.0003],'Head',5)

    # Eyewear is a detachable part.
    curve=[(eye[0]+.025*sin(i*pi/9),eye[1]+.019*cos(i*pi/9),.126-.005*s*sin(i*pi/9)) for i in range(19)]
    tube('Frames',curve,.00195,'Head')
    tube('Frames',[(s*.058,1.64,.12),(s*.074,1.641,.114),(s*.082,1.641,.012)],.0019,'Head')
tube('Frames',[(-.009,1.638,.127),(0,1.641,.132),(.009,1.638,.127)],.0018,'Head')
for y0 in [6.566,6.614]:
    track=[]
    for i in range(-4,5):
        x=.055*i
        y=y0+.049*(x/.22)**2+.007*sin(i*.85)
        track.append(headpos((x,y,surface(x,y)+.024)))
    tube('Lips',track,[.001,.0018,.0028,.003,.003,.003,.0028,.0018,.001],'Jaw' if y0<6.6 else 'Head')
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
# Curving ridges taper across the cap, following the spiral of the crown.
for i in range(0,40,2):
    tube('Hair',[rows[j][(i+j//3)%40] for j in range(1,12,2)],
         [.0007,.0024,.0034,.003,.002,.0004],'Head',5)
# Alternative groom meshes fit the same hairline.
for i in range(13):
    # Asymmetric, swept quiff with a low temple and a visible part.
    f=(i-6)/6
    x=.064*f
    edge=1.673+.015*f-.015*f*f+.005*cos(i*1.7)
    tube('Locks',[(x,edge,.125-.032*f*f),
                 (x-.014,edge+.022,.129-.035*f*f),
                 (x-.021,1.735-.043*f*f+.008*f,.111-.03*f*f),
                 (x-.012,1.767-.032*f*f+.008*f,.066),
                 (x+.005,1.751-.035*f*f,.018)],
                 [.001,.009,.011,.011,.003],'Head',7)
for layer in range(3):
    count=17-layer*4
    for i in range(count):
        a=2*pi*(i+layer*.46)/count
        h=1.688+.041*layer+.014*cos(a)
        r=.087-layer*.022
        scale=.028+.005*cos(11*a)
        orb('Curls',(sin(a)*r,h,.034+cos(a)*r*1.24),(scale,.034,scale*1.25),'Head',7,4,a)
for i in range(21):
    a=(1.06+i*(2*pi-2.12)/20)
    side=sin(a)
    h=1.495+.06*abs(side)+.016*cos(3*a)
    tube('Bob',[(.079*side,h,.022+.119*cos(a)),(.094*side,h+.034,.02+.124*cos(a)),
        (.097*side,1.622,.026+.122*cos(a)),(.09*side,1.69,.034+.12*cos(a)),
        (.06*side,1.751,.044+.071*cos(a)),(.013*side,1.779,.044+.015*cos(a))],
        [.006,.013,.017,.018,.018,.008],'Head',6)

for s in (-1,1):
    tube('Hair',[(s*.078,1.61,.071),(s*.074,1.646,.08),(s*.069,1.693,.08),
                 (s*.061,1.728,.042),(s*.048,1.704,-.01)],
                 [.002,.01,.016,.013,.006],'Head',8)
orb('Bun',(0,1.639,-.088),(.067,.059,.064),'Head',16,10)
orb('Bun',(0,1.668,-.058),(.052,.05,.045),'Head',12,7)
for s in [-1,1]:
    track=[(.064*s,1.63,.082),(.066*s,1.594,.093),(.058*s,1.564,.099),
            (.041*s,1.546,.111),(.020*s,1.536,.124),(-.003*s,1.533,.13)]
    tube('Beard',track,[.005,.007,.008,.01,.011,.01],neck,9)
    tube('Beard',[(0,1.576,.14),(.012*s,1.574,.139),(.021*s,1.571,.134),(.025*s,1.565,.13)],
         [.001,.0045,.004,.0007],'Head',8)
    for i in range(16):
        u=i/15
        y=1.543+.038*u*u+.001*sin(i*6.1)
        x=s*(.004+u*.052)
        z=.135-.032*u*u
        tube('Beard',[(x,y+.006+cos(i*2)*.001,z-.002),(x,y,z),(x*.92,y-.01,z-.005)],
             [.0002,.0034,.0006],neck,5)
# Shirt torso, spread collar, placket and cuffs.
rings('Shirt',[(.947,0,0,.151,.119),(.972,0,0,.158,.128),
 (1.007,0,.002,.165,.124),(1.043,0,.005,.144,.115),(1.105,0,.004,.151,.114),
 (1.24,0,.001,.172,.118),(1.321,0,.005,.19,.127),(1.362,0,0,.203,.118),
 (1.402,0,-.009,.205,.105),(1.437,0,-.009,.177,.094),
 (1.466,0,-.012,.115,.070),(1.488,0,.003,.07,.061)],lambda p:torso(p[1]),20,fold=.025)
rings('Shirt',[(1.452,0,0,.074,.079),(1.505,0,.002,.069,.062),(1.51,0,.002,.065,.06)],'Chest',20,cap=False)
for s in (-1,1):
    points=[(x*s,y,z) for x,y,z in [(.006,1.484,.081),(.051,1.502,.046),(.088,1.46,.056),(.042,1.428,.109)]]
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
def apron(p):
    x,y,z=p
    if y>.963:return torso(y)
    # Hem carries a fraction of the leading leg motion.
    return blend('Root','Thigh'+('R' if x<0 else 'L'),min(.48,(.963-y)*2.85)*min(1,abs(x)/.056))
panel('Bib',[(.808,.153,.194,.031),(.823,.156,.19,.033),(.903,.164,.164,.040),
 (.98,.165,.155,.054),(1.076,.136,.138,.048),(1.21,.123,.142,.043),
 (1.359,.108,.151,.026),(1.367,.108,.151,.026)],bind=apron,variation=.003)
panel('Bib',[(1.08,.079,.146,.013),(1.16,.078,.157,.012),(1.166,.077,.157,.012)])
panel('Strap',[(1.155,.078,.159,.012),(1.166,.078,.159,.012)])
for s in [-1,1]:
    track=[(x*s,y,z) for x,y,z in [(.092,1.344,.141),(.092,1.37,.14),(.093,1.419,.105),
    (.089,1.461,.060),(.085,1.476,.02),(.082,1.474,-.05),(.096,1.435,-.101),
    (.106,1.354,-.105),(.139,1.227,-.071),(.159,1.006,-.047)]]
    tube('Strap',track,.011,lambda p:torso(p[1]),6)
    orb('Foil',(s*.092,1.345,.15),(.007,.007,.005),'Chest',7,4)
# Woven tape, apron piping, two stitched pleats and tie at the back.
for side in (1,-1):
    tube('Strap',[(side*.107,1.361,.127),(side*.121,1.21,.101),
        (side*.136,1.076,.092),(side*.163,.99,.104),(side*.165,.9,.126),(side*.156,.822,.157)],.0036,apron)
    tube('Bib',[(side*.149,1.004,-.06),(side*.071,1.012,-.129),(0,1.01,-.146)],.012,'Root',6)
    tube('Bib',[(0,1.011,-.15),(side*.068,1.019,-.162),(side*.088,.994,-.156),
        (side*.056,.984,-.157),(0,1.01,-.15),(side*.035,.918,-.153),
        (side*.061,.84,-.151)],[.008,.011,.011,.009,.009,.012,.008],'Root',5)
    tube('Shirt',[(side*.02,1.47,.079),(side*.04,1.419,.112),(side*.088,1.462,.055)],
        [.002,.002,.001],'Chest',5)
    for k in (0,1):
        rings('Shirt',[(1.177+k*.029,side*.235,0,.063,.064),(1.18+k*.029,side*.235,0,.065,.067),
            (1.184+k*.029,side*.235,0,.063,.064)],lambda p:limb(p[1],'L' if side>0 else 'R'),14,False,fold=.024)
# Brass wheat pin and pocket welt. Attach to the same chest weights as the fabric.
tube('Foil',[(0,1.215,.148),(0,1.253,.152),(0,1.292,.154)],.0019,lambda p:torso(p[1]))
for side in (1,-1):
    for k in range(3):
        y=1.231+.016*k
        tube('Foil',[(0,y,.152),(side*.011,y+.007,.153),(side*.017,y+.017,.154)],
             [.001,.005,.0005],lambda p:torso(p[1]))
    tube('Strap',[(side*.079,1.159,.147),(side*.079,1.085,.135),(0,1.08,.148)],.002,lambda p:torso(p[1]))
rings('Bib',[(.98,0,0,.171,.144),(1.017,0,0,.172,.145)],'Root',22,False)

for s,k in ((-1,'R'),(1,'L')):
    def forearm(p):return limb(p[1],k)
    def fromleg(p):return leg(p[1],k)
    rings('Shirt',[(1.112,s*.238,0,.048,.055),(1.148,s*.233,0,.055,.058),
        (1.192,s*.234,-.002,.063,.063),(1.258,s*.227,0,.060,.072),
        (1.341,s*.217,-.001,.067,.078),(1.386,s*.204,0,.072,.08),
        (1.434,s*.183,-.005,.07,.067),(1.448,s*.161,-.01,.042,.045),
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
    # Sculpt heel collar, welt, seam above the toe box.
    shoe('Stitch',[(.024,.062,.0625,.13),(.029,.062,.0625,.13)])
    shoe('Leather',[(.101,-.011,.056,.055),(.135,-.014,.058,.055),(.143,-.013,.055,.052)])
    tube('Stitch',[(s*.092+dx,y,z) for dx,y,z in [(-.051,.065,.127),(-.029,.071,.143),(0,.073,.148),(.029,.071,.143),(.051,.065,.127)]],.0019,'Foot'+k,5)
    for j in range(4):
        y=.101-.009*j
        z=.096+.010*j
        tube('Stitch',[(-.036+s*.092,y-.005,z),(.092*s,y+.003,z+.009),(.036+s*.092,y-.005,z)],.003,'Foot'+k,5)

# Modular knitted clothing, cross-body satchel, scarf and wristwatch.
rings('Scarf',[(1.377,0,.022,.125,.129),(1.395,0,.012,.144,.147),(1.434,0,.018,.151,.138),
  (1.474,0,.003,.126,.125),(1.492,0,.005,.107,.101),(1.51,0,.011,.093,.090)],'Chest',20,fold=.055)
tube('Scarf',[(.087,1.435,.124),(.066,1.372,.146),(.078,1.3,.155),(.093,1.25,.134),(.104,1.203,.123)],
    [.036,.034,.036,.037,.033],lambda p:torso(p[1]),9)
rings('Jersey',[(.919,0,0,.173,.14),(.963,0,0,.182,.146),(1.03,0,.008,.181,.14),
 (1.19,0,.002,.196,.148),(1.332,0,0,.221,.152),(1.401,0,-.002,.205,.142),
 (1.441,0,-.012,.176,.111),(1.479,0,0,.1,.097),(1.50,0,.01,.083,.081)],
 lambda p:torso(p[1]),22,fold=.024)
for s,k in ((-1,'R'),(1,'L')):
    rings('Jersey',[(.867,s*.249,.004,.038,.047),(.908,s*.249,.004,.042,.051),(.925,s*.249,.002,.052,.055),
      (1.027,s*.244,.002,.058,.065),(1.092,s*.24,-.001,.076,.071),
      (1.174,s*.236,0,.077,.074),(1.265,s*.227,0,.074,.083),
      (1.342,s*.22,-.003,.077,.088),(1.386,s*.204,0,.085,.088),(1.431,s*.185,-.005,.078,.082),
      (1.438,s*.17,0,.062,.065)],lambda p:limb(p[1],k),14,fold=.025)
tube('Canvas',[(-.12,1.382,.119),(-.084,1.46,.097),(-.074,1.488,-.036),(-.074,1.443,-.125),
    (.061,1.221,-.15),(.168,1.02,-.094),(.193,.99,.001),(.177,1.042,.108),
    (.093,1.175,.147),(-.02,1.32,.159),(-.102,1.41,.142)],.012,lambda p:torso(p[1]))
rings('Canvas',[(.81,.172,0,.052,.097),(.825,.178,.002,.069,.114),
    (.955,.178,.002,.063,.119),(.979,.173,0,.058,.118)],'Root',12)
rings('Watch',[(.886,.248,.006,.031,.04),(.91,.248,.006,.031,.04)],'ElbowL',14)
orb('Watch',(.281,.898,.006),(.008,.019,.019),'ElbowL',10,6)
# One deformable geometry per surface. Clean double points before reducing the
# dense source landmarks. Use smooth joints and four or fewer influences.
for key,(positions,polygons,weights) in batches.items():
    data=bpy.data.meshes.new(key)
    data.from_pydata(positions,[],polygons)
    if data.validate(): raise ValueError('Invalid surface: '+key)
    obj=bpy.data.objects.new(key,data)
    scene.collection.objects.link(obj)
    data.materials.append(materials[key])
    tags={n:obj.vertex_groups.new(name=n) for n in bones}
    for i,table in enumerate(weights):
        for n,weight in table.items(): tags[n].add([i],weight,'REPLACE')
    for p in data.polygons: p.use_smooth=True
    if key=='Skin':
        mod=obj.modifiers.new('Mobile face and hand topology','DECIMATE')
        mod.ratio=.546
        bpy.context.view_layer.objects.active=obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    mod=obj.modifiers.new('Skin','ARMATURE'); mod.object=rig

def animate(clip,n):
    rig.animation_data_create()
    action=bpy.data.actions.new(clip)
    rig.animation_data.action=action
    action.use_fake_user=True
    for frame in range(0,n+1):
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
        # Solve the ankle trajectory analytically in the sagittal plane.
        # The planted foot sweeps backwards at constant speed. A cubic
        # swing restores its lead with matching velocity at heel strike.
        gait=clip in ('walk','run')
        step=.67 if not running else 1.116
        contact=.31 if running else .5
        stance_offset=(-.029-.044*cos(phase)**2) if gait else -.005
        if running:stance_offset=-.078-.038*sin(2*phase)
        if clip=='mix':stance_offset=-.018-.006*push
        if clip=='bake':stance_offset=-.017-.018*push
        root=rig.pose.bones['Root']
        root.location=(.005*a if locomotion else 0,stance_offset,0)
        root.keyframe_insert('location',frame=frame,group='Root')
        pose('Root')
        lean={'mix':6+3*push,'bake':4+7*push,'serve':3+5*push}.get(clip,8 if running else 0)
        pose('Spine',lean+(.45*a if clip=='idle' else 0),3*a*strength-8*push*turning,1.45*a*strength)
        pose('Chest',1.2+.62*c,5*a*strength+(-6*push if clip=='serve' else 0)-10*push*turning,0)
        headYaw={'idle':7*a+3*sin(phase*2),'serve':9*a,'bake':-7*push,'look':34*a,'talk':-7*a,'cheer':5*c}.get(clip,3*c-16*push*turning)
        nod={'serve':4*a,'mix':3*push,'talk':5*sin(phase*2),'cheer':-10*push,'look':2*a}.get(clip,0)
        pose('Head',-3+1.5*sin(phase+.8)+(14 if work else 0)+nod,-2*a*strength+headYaw,1.8*a)
        # Short saccades lead head turns. Upper lids close on the rest beat.
        blink=max(0,1-abs(frame-.67*n)/2.6) if clip in ('idle','look','talk','serve') else 0
        syllable=(.54+.46*sin(phase*4))*(.5-.5*cos(phase))
        pose('Jaw',4*syllable if clip=='talk' else 3.7*push if clip=='cheer' else 0)
        for s,side in ((1,'L'),(-1,'R')):
            pose('Eye'+side, (5*push if work else -1.7*c), (6 if clip=='look' else 3)*sin(phase+.9)+s*-.5)
            pose('Lid'+side,39*blink)
            u=(frame/n+(0 if s==1 else .5))%1
            stride=-s*c
            z=0;lift=0;ankle=0
            if gait:
                v=max(0,(u-contact)/(1-contact))
                z=2*step*(contact*.5-u+v*v*(3-2*v))
                lift=(.154 if running else .068)*sin(pi*v)**2
                ankle= -8*max(0,1-u/.13) if v==0 else 24*sin(pi*v*2)*sin(pi*v)-8*v
            elif turning:
                z=-.055*stride
                lift=.035*max(0,s*a)
            theta=radians(ankle)
            # Distance from ankle to the lower of sole toe and heel.
            floor=.093*cos(theta)+(.189 if ankle>=0 else -.062)*sin(theta)
            dy=.902+stance_offset-floor-lift
            l1=sqrt(.394**2+.008**2);l2=sqrt(.415**2+.008**2)
            flex=acos(max(-1,min(1,(dy*dy+z*z-l1*l1-l2*l2)/(2*l1*l2))))
            thigh=-atan2(z,dy)-atan2(l2*sin(flex),l1+l2*cos(flex))
            upperLeg=degrees(thigh+atan2(.008,.394))
            knee=degrees(flex-atan2(.008,.394)-atan2(.008,.415))
            pose('Thigh'+side,upperLeg)
            pose('Knee'+side,knee)
            pose('Foot'+side,ankle-upperLeg-knee,-2*s)
            upper=-18*stride*strength+4+1.5*c
            lower=-13-8*strength+4*stride
            if running:upper+=17;lower=-65-8*stride
            spread=3
            twist=0
            wrist=0
            if clip=='mix':
                upper=-28-19*push+1.5*a*s;lower=-62+18*push
                spread=6;twist=-13*s;wrist=10
            if clip=='bake':
                upper=-16-35*push;lower=-76+40*push
                spread=3;twist=-17*s;wrist=16
            if clip=='serve':
                upper=-18-(41 if s==-1 else 16)*push
                lower=-63+(31 if s==-1 else 9)*push
                spread=4;twist=-20*s;wrist=8
            if clip=='talk':
                upper=-8-13*push
                lower=-52-36*push+14*s*a+6*sin(phase*2+s)
                spread=6+5*push;twist=-12*s-8*a;wrist=-9+13*c-4*s*sin(2*phase)
            if clip=='look': lower=-19+3*a
            if clip=='cheer':
                upper=-12-77*push
                lower=-27-42*push
                spread=6+23*push;twist=-10*s;wrist=6
            pose('Grip'+side,0,0,-s*(43 if work else 31 if running else 12))
            pose('Shoulder'+side,upper,twist,s*spread)
            pose('Elbow'+side,lower)
            pose('Hand'+side,wrist)
    for curve in action.fcurves:
        for f in curve.keyframe_points: f.interpolation='LINEAR'
    return action

clips={k:animate(k,n) for k,n in [('idle',68),('walk',24),('run',16),('mix',22),('bake',38),('serve',30),('turn',20),('talk',46),('look',62),('cheer',34)]}
rig.animation_data.action=clips['idle']
scene.frame_start=0;scene.frame_end=68;scene.frame_set(0)
for tag in ('Bun','Curls','Bob','Frames','Jersey','Scarf','Canvas'):
    bpy.data.objects[tag].hide_set(True)
    bpy.data.objects[tag].hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=str(Path('art/human6.blend').resolve()),compress=True)
for tag in batches:
    bpy.data.objects[tag].hide_set(False)
    bpy.data.objects[tag].hide_render=False
bpy.ops.export_scene.gltf(filepath=str(Path('public/v6/human.glb').resolve()),export_format='GLB',
 export_animations=True,export_animation_mode='ACTIONS',export_frame_step=1,export_optimize_animation_size=True,
 export_yup=True,export_skins=True,export_normals=True,export_materials='EXPORT',export_texcoords=False)

# Use a second export of the very same rig. Reduce surfaces in bind space,
# ahead of the armature. Reload the pristine source for optional beauty renders.
for tag in batches:
    obj=bpy.data.objects[tag]
    mod=obj.modifiers.new('Street LOD','DECIMATE')
    mod.ratio=.18 if tag=='Skin' else .36 if len(obj.data.polygons)>80 else .65
    bpy.context.view_layer.objects.active=obj
    bpy.ops.object.modifier_move_up(modifier=mod.name)
    bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.ops.export_scene.gltf(filepath=str(Path('public/v6/street.glb').resolve()),export_format='GLB',
 export_animations=False,export_yup=True,export_skins=True,export_normals=True,
 export_materials='EXPORT',export_texcoords=False)

if os.environ.get('PREVIEW'):
    bpy.ops.wm.open_mainfile(filepath=str(Path('art/human6.blend').resolve()))
    scene=bpy.context.scene
    clips={action.name:action for action in bpy.data.actions}
    rig=next(o for o in scene.objects if o.type=='ARMATURE')
    for n in ('Bun','Beard','Locks','Curls','Bob','Frames','Jersey','Scarf','Canvas','Watch','Strap','Foil','Bib'):
        bpy.data.objects[n].hide_render=n not in os.environ.get('STYLE','Beard,Locks,Strap,Foil,Bib,Watch').split(',')
    scene.render.engine='CYCLES'
    scene.cycles.samples=24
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
