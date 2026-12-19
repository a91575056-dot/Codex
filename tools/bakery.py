"""MIEZ. Parametric confectionery, authored in metres (+Z = street).

blender -b -t 2 --factory-startup --python tools/bakery.py
PREVIEW=1 also renders a Cycles lighting check in scratch/shop3.
Requires Blender 4.3 with NumPy and Pillow. All meshes and maps are procedural.
"""

from math import cos, sin, pi, tau, sqrt, radians
from pathlib import Path
import json
import os
import random
import struct

import bpy
from mathutils import Vector as V
import numpy as np
from PIL import Image

random.seed(43)
R = random.uniform
pick = random.choice
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
out = Path('scratch/shop3').resolve()
out.mkdir(exist_ok=True, parents=True)
Path('art').mkdir(exist_ok=True)
Path('public/v3').mkdir(exist_ok=True, parents=True)
cache={}
images={}
palette={}
batches={}
batch='atelier'
OAK='99512d'
WALNUT='65341f'
TRIM='bb8150'
SAND='efd4a5'
IVORY='fff1d4'
PAINT='173c33'
GREEN='245545'
BLACK='282c31'
BRASS='edac55'
COPPER='d17742'
STEEL='a19d91'
WHITE='fffbee'
INK='100d0b'

def linear(hexcode):
    if isinstance(hexcode,tuple): return hexcode
    if hexcode not in cache:
        cache[hexcode]=tuple(((int(hexcode[k:k+2],16)/255+.055)/1.055)**2.4 for k in (0,2,4))
    return cache[hexcode]

def tone(c,amt):
    return tuple(min(1,t*amt) for t in linear(c))

def maps():
    rng=np.random.default_rng(552)
    size=256
    def n(a,b):
        arr=rng.standard_normal((a,b)).astype(np.float32)
        return np.array(Image.fromarray(arr).resize((size,size),Image.Resampling.BICUBIC))
    u,v=np.meshgrid(np.arange(size),np.arange(size))
    vein=v+4*np.sin(u/33+v/41)+n(8,4)*3+n(32,12)*1.3
    for name,grain in [('oak',219+np.sin(vein*1.3)*9+np.sin(vein*.3)*18+n(150,12)*13+n(256,256)*4),
                       ('stone',238+n(12,6)*6+n(56,15)*6+n(256,256)*6+np.minimum(0,n(90,66)+1)*27),
                       ('crust',227+n(8,8)*23+n(88,88)*14+n(256,256)*18)]:
        path=out/(name+'.jpg')
        Image.fromarray(np.clip(grain,0,255).astype('uint8')).convert('RGB').save(path,quality=86)
        im=bpy.data.images.load(str(path))
        im.pack()
        images[name]=im

def shader(name,rough=.55,metal=0,emission=None,alpha=1):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    nodes=m.node_tree.nodes
    bs=nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(1,1,1,1)
    bs.inputs['Metallic'].default_value=metal
    bs.inputs['Roughness'].default_value=rough
    if name in images:
        im=nodes.new('ShaderNodeTexImage')
        im.image=images[name]; im.location=(-670,320)
        m.node_tree.links.new(im.outputs[0],bs.inputs['Base Color'])
    if emission:
        bs.inputs['Emission Color'].default_value=(*linear(emission),1)
        bs.inputs['Emission Strength'].default_value=1.25
    if alpha<1:
        m.surface_render_method='BLENDED'
        bs.inputs['Alpha'].default_value=alpha
        m.use_backface_culling=False
    else:
        # A single folded surface per leaf. Reversed duplicate faces sharing
        # vertices are invalid topology and Blender silently drops one side.
        m.use_backface_culling=name!='leaf'
    palette[name]=m

maps()
shader('oak',.43)
shader('stone',.56)
shader('crust',.88)
shader('enamel',.31)
shader('metal',.28,.61)
shader('porcelain',.66)
shader('leaf',.78)
shader('glazing',.12,.25,alpha=.13)
shader('filament',.3,emission='ffbb62')
shader('hearth',.42,emission='ff4b08')
shader('sky',.72,emission='587986')

class Batch:
    def __init__(self):
        self.verts=[];self.faces=[];self.uv=[];self.col=[];self.mat=[];self.smooth=[]
    def append(self,pts,faces,c,m,uv,smooth):
        idx=len(self.verts)
        self.verts.extend((p[0],-p[2],p[1]) for p in pts)
        self.uv.extend(uv or [(p[0]+p[2],p[1]*1.5+p[2]*.8) for p in pts])
        if isinstance(c,list):self.col.extend(c)
        else:self.col.extend([linear(c)]*len(pts))
        for f in faces:
            self.faces.append(tuple(idx+i for i in f))
            self.mat.append(m)
            self.smooth.append(smooth)

def emit(pts,faces,c,m='porcelain',uv=None,smooth=False):
    if batch not in batches:batches[batch]=Batch()
    batches[batch].append(pts,faces,c,m,uv,smooth)

def box(x,y,z,w,h,d,c,m='porcelain',e=0):
    """Caps and optional edge chamfers on tabletops and cabinetry."""
    a,b,k=w/2,h/2,d/2
    if e:
        f=min(e,a*.62,b*.8,k*.62)
        path=[(-1,-1,0,1),(-1,-1,1,0), (1,-1,-1,0),(1,-1,0,1),
              (1,1,0,-1),(1,1,-1,0),(-1,1,1,0),(-1,1,0,-1)]
        pts=[]
        for yy,cut in [(-b,f*.86),(-b+f,0),(b-f,0),(b,f*.86)]:
            for sx,sz,dx,dz in path:
                pts.append((x+sx*(a-cut)+dx*(f-cut),y+yy,z+sz*(k-cut)+dz*(f-cut)))
        faces=[(i+8*j,i+8*j+8,(i+1)%8+8*j+8,(i+1)%8+8*j) for i in range(8) for j in range(3)]
        faces+= [tuple(range(8)),tuple(range(31,23,-1))]
    else:
        pts=[(x+a*i,y+b*j,z+k*l) for j in (-1,1) for l in (-1,1) for i in (-1,1)]
        faces=[(0,1,3,2),(4,6,7,5),(1,5,7,3),(0,2,6,4),(0,4,5,1),(2,3,7,6)]
    uv=None
    if m=='oak':
        uv=[((px-pz)*.68,py*1.15+((px if d>w else pz)*1.4)) for px,py,pz in pts]
        if h>w and h>d:uv=[(py*.82,(px-pz)*1.2) for px,py,pz in pts]
    if m=='stone':uv=[(px*.77,pz*.84+py*.94) for px,py,pz in pts]
    emit(pts,faces,c,m,uv)

def lathe(p,profile,c,m='porcelain',n=12,axis=(0,1,0),u=(1,0,0),angle=0,smooth=True,rough=0):
    """Each profile entry gives axial offset and two radii in the transverse plane."""
    p=V(p);axis=V(axis).normalized()
    v=axis.cross(V(u)).normalized()
    if v.length<.001:v=axis.cross(V((0,0,1))).normalized()
    u=v.cross(axis)
    ca=cos(angle);sa=sin(angle)
    u,v=u*ca+v*sa,v*ca-u*sa
    pts=[];faces=[];uv=[];col=[]
    for j,pr in enumerate(profile):
        y,a=pr[:2];b=a if len(pr)==2 else pr[2]
        for i in range(n):
            t=i*tau/n
            dx,dz=a*cos(t),b*sin(t)
            if rough:
                dx*=1+R(-rough,rough);dz*=1+R(-rough,rough)
            pts.append(p+axis*y+u*dx+v*dz)
            uv.append((dx*2.5+y,dz*2.5+y))
            col.append(tone(c,(.74+.26*min(1,j/2))*R(.91,1.04) if rough else 1))
            if j:
                k=(j-1)*n+i;l=(j-1)*n+(i+1)%n
                faces.append((k,l,l+n,k+n))
    faces.extend([tuple(range(n-1,-1,-1)),tuple(range(len(pts)-n,len(pts)))])
    emit(pts,faces,col,m,uv,smooth)

def cyl(x,y,z,r,h,c,m='porcelain',n=12):
    lathe((x,y,z),[(-h*.5,r),(h*.5,r)],c,m,n,smooth=False)

def bar(p,q,r,c=BRASS,m='metal',n=8):
    a,b=V(p),V(q)
    lathe(p,[(0,r),((b-a).length,r)],c,m,n,b-a,smooth=False)

def oval(x,y,z,w,h,d,c,m='porcelain',a=0,n=10):
    lathe((x,y,z),[(-h*.96,w*.22,d*.22),(-h*.3,w*.96,d*.96),(h*.35,w*.94,d*.94),(h*.95,w*.26,d*.26)],c,m,n,angle=a)

def arc(x,y,z,r,start,end,width,c=BRASS,m='metal',steps=12,left=False):
    def at(t,k):
        return (x,y+k*sin(t),z+k*cos(t)) if left else (x+k*cos(t),y+k*sin(t),z)
    for i in range(steps):
        a=start+(end-start)*i/steps;b=a+(end-start)/steps
        ring=[at(a,r),at(a,r+width),at(b,r+width),at(b,r)]
        emit(ring,[(3,2,1,0) if left else (0,1,2,3)],c,m)

def archwindow(x,y,z,w,left):
    """Dark metal fanlight with stone archivolt and radiating muntins."""
    r=w*.5; sill=.93
    def at(a,b,k=0):
        return (x+k,b,z+a) if left else (x+a,b,z+k)
    def beam(a,b,c,d,k,wid=.025,col=BLACK):
        bar(at(a,b,k),at(c,d,k),wid,col,'metal')
    def slab(a,b,k,sw,sh,sd,col,mat):
        box(*at(a,b,k),*( (sd,sh,sw) if left else (sw,sh,sd)),col,mat)
    # Translucent daylight effect with a cooler sky above the warm panes.
    glazing=[at(-r,sill),at(r,sill),at(r,y),at(-r,y)]
    emit(glazing,[(3,2,1,0) if left else (0,1,2,3)],
         [linear('bac5ae')]*2+[linear('7ca4ad')]*2,'sky')
    for i in range(18):
        t=pi*i/18;u=t+pi/18
        emit([at(0,y),at(r*cos(t),y+r*sin(t)),at(r*cos(u),y+r*sin(u))],[(0,2,1) if left else (0,1,2)],'7ca4ad','sky')
    arc(*at(0,y,.016),r-.035,0,pi,.12,TRIM,'oak',18,left)
    arc(*at(0,y,.022),r-.054,0,pi,.061,BLACK,'metal',18,left)
    for i in (-1,1):slab(i*(r+.025),(sill+y)/2,.012,.12,y-sill,.045,OAK,'oak')
    for i in (-1,0,1):beam(i*(r-.025),sill,i*(r-.025),y,.041,.028)
    for i in range(1,6):
        t=pi*i/6
        beam(0,y,r*cos(t),y+r*sin(t),.042,.018)
    for level in (sill,(sill+y)*.5,y):beam(-r,level,r,level,.04)
    slab(0,sill,.044,w+.31,.10,.34,TRIM,'oak')

def sign(text,p,width,c=BRASS,mat='metal'):
    data=bpy.data.curves.new('carved letters','FONT')
    data.body=text;data.align_x='CENTER';data.align_y='CENTER'
    data.space_character=1.22;data.resolution_u=3;data.extrude=.014
    f=Path('/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf')
    if f.exists():data.font=bpy.data.fonts.load(str(f))
    ob=bpy.data.objects.new('carved letters',data)
    sc.collection.objects.link(ob)
    bpy.context.view_layer.update()
    mesh=ob.to_mesh()
    scale=width/ob.dimensions.x
    pts=[(p[0]+v.co.x*scale,p[1]+v.co.y*scale,p[2]+v.co.z*scale) for v in mesh.vertices]
    emit(pts,[tuple(face.vertices) for face in mesh.polygons],c,mat)
    ob.to_mesh_clear();bpy.data.objects.remove(ob,do_unlink=True)

def plant(x,y,z,s):
    lathe((x,y,z),[(0,.11*s),(.21*s,.15*s),(.24*s,.16*s),(.27*s,.16*s)],pick(['ac5738','dfc59d',PAINT]),'enamel',10)
    cyl(x,y+.268*s,z,.145*s,.012*s,WALNUT,'oak',10)
    for i in range(14):
        a=tau*i/14
        tip=R(.16,.35)*s
        base=V((x,y+.25*s,z))
        leaf=V((cos(a)*tip,R(.17,.62)*s,sin(a)*tip))
        side=V((sin(a)*.065*s,0,-cos(a)*.065*s))
        mid=base+leaf*.57+V((0,.05*s,0))
        pts=[base,mid-side,base+leaf,mid+side,mid+V((0,.047*s,0))]
        emit(pts,[(j,(j+1)%4,4) for j in range(4)],pick(['496b27','316040','558438','738a41']),'leaf')

def bread(x,y,z,length,width,h,a=0,kind=0):
    color=pick(['de8130','ba6225','dc8d38','f0a84c','eb9b3c'])
    ca,sa=cos(a),sin(a)
    def local(u,v,k):
        return (x+u*ca-v*sa,y+k,z+u*sa+v*ca)
    if kind==1:
        for j in (-2,-1,0,1,2):
            t=abs(j)
            oval(*local(j*length*.147,t*t*width*.067,h*(.54-t*.055)),length*.128,h*(.54-t*.072),width*(.5-t*.098),tone(color,.95-.07*(j%2)),'crust',a+j*.19,7)
        return
    if kind==2:
        lathe((x,y,z),[(0,width*.37),(.65*h,width*.47),(.78*h,width*.46)],'cd903c','crust',9)
        oval(x,y+.86*h,z,width*.37,h*.29,width*.37,IVORY,'enamel',0,7)
        oval(x,y+1.19*h,z,width*.2,width*.17,width*.2,'c82b2d','enamel',0,7)
        return
    u=length*.5;v=width*.5
    lathe((x,y,z),[(0,.83*u,.76*v),(.25*h,u,v),(.71*h,.88*u,.83*v),(.94*h,.61*u,.49*v),(h,.23*u,.20*v)],color,'crust',10,angle=-a,rough=.05)
    for j in (-1,0,1):
        t=u*j*.39
        q=h*(.994-.046*abs(j))
        pts=[local(t-u*.132,-v*.46,q-.10*h),local(t-u*.12,v*.10,q),local(t+u*.165,v*.43,q-.08*h),local(t+u*.10,-v*.22,q)]
        emit(pts,[(0,1,2,3)],'ffe5a7','crust')

def tray(x,y,z,w,d):
    box(x,y,z,w,.025,d,WALNUT,'oak')
    box(x,y+.015,z,w-.03,.009,d-.03,'e0bc7c','oak')
    for t in (-1,1):box(x,y+.03,z+t*(d*.5-.012),w,.036,.018,TRIM,'oak')
    return y+.023

# Travertine floor with irregular veining and contrasting mitred corner inlays.
batch='floor'
box(0,-.105,0,10,.18,8,'967c66','stone')
for iz in range(8):
    for ix in range(10):
        x,z=ix-4.5,iz-3.5
        box(x,-.019,z,.992,.038,.992,tone('dfc9a9',R(.87,1.06)),'stone')
        if ix>0 and iz>0:
            emit([(x-.5+cos(k*pi/2)*.06,.002,z-.5+sin(k*pi/2)*.06) for k in range(4)],[(0,3,2,1)],'776854','stone')
for x in [-4.84,4.84]:box(x,.002,0,.026,.003,8,BRASS,'metal')
for z in [-3.84,3.84]:box(0,.002,z,9.68,.003,.026,BRASS,'metal')

batch='back'
box(0,1.75,-4.08,10.15,3.5,.16,'e6c59e','stone')
box(0,.42,-3.96,10,.84,.08,PAINT,'enamel')
for y,d,h,c in [(3.44,.24,.12,WALNUT),(3.33,.18,.075,TRIM),(.9,.12,.1,TRIM),(.10,.12,.2,WALNUT)]:
    box(0,y,-3.95,10.12,h,d,c,'oak')
for x in (-4.88,-2.69,.44,1.94,4.88):
    box(x,1.72,-3.925,.172,3.32,.165,OAK,'oak',.015)
    box(x,3.17,-3.86,.26,.26,.25,WALNUT,'oak')
archwindow(-3.8,2.27,-3.974,1.68,False)
archwindow(1.17,2.57,-3.974,1.1,False)
box(3.43,2.76,-3.87,2.38,.7,.095,PAINT,'enamel',.025)
for y in (2.45,3.07):box(3.43,y,-3.812,2.3,.012,.012,BRASS,'metal')
sign('F Ă I N Ă',(3.43,2.77,-3.803),1.37)
batch='left'
box(-5.08,1.75,0,.16,3.5,8,'efdbb7','stone')
box(-4.96,.43,0,.1,.86,8,PAINT,'enamel')
for y,d,h,c in [(3.44,.24,.12,WALNUT),(3.33,.18,.075,TRIM),(.9,.12,.1,TRIM),(.10,.12,.2,WALNUT)]:
    box(-4.95,y,0,d,h,8,c,'oak')
for z in (-3.84,-1.285,1.285,3.84):
    box(-4.935,1.75,z,.175,3.45,.152,OAK,'oak',.02)
    box(-4.88,3.21,z,.25,.22,.22,WALNUT,'oak')
for z in (-2.56,0,2.56):archwindow(-4.978,2.16,z,1.97,True)
for z in (-3.18,-1.94,.54,2.9):plant(-4.80,1,z,.59)
# Narrow banquette and brass-backed stools.
for z in (1.32,2.88):
    cyl(-4.54,.733,z,.355,.073,TRIM,'oak',20)
    cyl(-4.54,.35,z,.049,.69,BLACK,'metal')
    cyl(-4.54,.034,z,.215,.046,BLACK,'metal')
    plant(-4.54,.775,z,.38)
    for side in (-.52,.52):
        for signx in (-1,1):
            for signz in (-1,1):
                bar((-4.50+signx*.124,.415,z+side+signz*.11),(-4.50+signx*.156,0,z+side+signz*.14),.019,OAK,'oak')
        cyl(-4.50,.448,z+side,.181,.068,'933a1e','enamel',14)
plant(-4.55,.01,-1.85,1.8)
plant(-4.55,.01,-2.38,1.2)

# A pair of brass-trimmed deck ovens, wiring and thermometers.
batch='oven'
cx=-1.1
box(cx,.14,-3.39,2.4,.28,1.03,BLACK,'metal')
box(cx,1.19,-3.39,2.59,1.87,1.17,'333534','enamel',.050)
for x in (-2.3,.1):
    box(x,1.18,-2.79,.06,1.74,.032,STEEL,'metal',.009)
for row,y in enumerate((.665,1.45)):
    x=cx-.21
    box(x,y,-2.783,1.86,.68,.094,'938778','metal',.041)
    box(x,y,-2.73,1.726,.54,.059,'211c1b','enamel',.033)
    box(x,y,-2.699,1.565,.392,.038,'77341a','hearth',.026)
    for i in range(4):
        bread(x-.55+.36*i,y-.16,-2.65,.293,.12,.102)
    for j in range(3):box(x,y-.125+.06*j,-2.60,1.575,.008,.02,'542820','metal')
    for s in (-1,1):
        bar((x+s*.74,y+.256,-2.798),(x+s*.74,y+.256,-2.596),.033,STEEL)
    bar((x-.78,y+.256,-2.595),(x+.78,y+.256,-2.595),.031,BRASS)
    for i in range(2):
        px=cx+.944
        py=y+.013+.16*i
        bar((px,py,-2.84),(px,py,-2.737),.065,STEEL,'metal',12)
        box(px,py+.024,-2.733,.011,.05,.014,BLACK)
    for i in range(3):
        bar((cx+.868+i*.08,y-.191,-2.823),(cx+.868+i*.08,y-.191,-2.763),.022,WHITE,'filament')
for i in range(25):box(cx-1.02+i*.085,1.958,-2.79,.035,.11,.022,INK)
for x in (-1.8,-.41):cyl(x,2.62,-3.58,.15,1.44,STEEL,'metal',16)
box(cx,2.566,-3.34,2.71,.79,1.28,PAINT,'enamel',.044)
for y in (2.239,2.89):box(cx,y,-2.686,2.57,.035,.022,BRASS,'metal')
sign('MIEZ',(cx,2.56,-2.68),1.485)
plant(-2.19,2.97,-3.46,.59)

batch='fixtures'
# Hanging pans on the wall by the oven.
bar((-2.8,2.59,-3.59),(-4.76,2.59,-3.59),.025)
for i in range(4):
    x=-3.04-.46*i;y=2.07+R(-.18,.03)
    bar((x,y,-3.54),(x,2.63,-3.54),.025,COPPER)
    lathe((x,y,-3.59),[(0,.195),(.117,.189),(.145,.155)],COPPER,'metal',16,axis=(0,0,1))
    bar((x,y,-3.43),(x,y,-3.415),.11,'f6a654','metal',14)
# Independent cutaway for the two lamps over the workbench.
batch='pendants'
for x in (-3.28,-1.89):
    y,z=2.67,-.44
    bar((x,y+.07,z),(x,3.58,z),.010,BLACK)
    cyl(x,y+.13,z,.057,.182,BRASS,'metal')
    lathe((x,y,z),[(-.10,.237),(-.075,.24),(.054,.114),(.11,.058)],PAINT,'enamel',18)
    cyl(x,y-.108,z,.237,.017,BRASS,'metal',18)
    oval(x,y-.128,z,.136,.089,.136,IVORY,'filament',0,14)
box(-2.58,3.58,-.44,1.78,.065,.062,BLACK,'metal')

batch='storage'
# Four bays of pantry shelves, stoneware, kraft sacks and copper canisters.
for x in (2.055,3.30,4.549):
    for z in (-3.78,-3.04):
        box(x,1.158,z,.072,2.312,.069,WALNUT,'oak')
for i in range(4):
    sy=.174+i*.634
    box(3.30,sy,-3.403,2.64,.088,.93,OAK,'oak',.012)
    box(3.30,sy,-2.94,2.572,.032,.02,TRIM,'oak')
    if i==0:
        for x in [2.33,2.87,3.56,4.13]:
            h=R(.43,.51)
            lathe((x,sy+.041,-3.21),[(0,.19,.15),(.08,.237,.205),(.32,.207,.185),(h,.164,.065),(h+.051,.182,.045)],pick(['d3b089','ffda99','e3d3b5']),'stone',9,rough=.052)
            box(x,sy+.25,-3.01,.25,.099,.012,PAINT)
            box(x,sy+.252,-3.002,.179,.019,.008,SAND)
    elif i==1:
        for x in [2.646,3.943]:
            box(x,sy+.232,-3.345,1.01,.406,.704,'b2783d','oak',.014)
            box(x,sy+.227,-2.988,.376,.151,.025,SAND)
            for line in (0,.054):box(x,sy+.194+line,-2.974,.247,.019,.012,'67452c')
    elif i==2:
        for j in range(8):
            x=2.25+j*.289
            h=R(.195,.409)
            cyl(x,sy+.043+h*.5,-3.202,.121,h,pick([WHITE,'a45338',GREEN,'87562d']),'enamel')
            cyl(x,sy+.043+h,-3.202,.121,.047,BRASS,'metal')
            box(x,sy+.088+h*.4,-3.078,.124,.087,.008,SAND)
    else:
        plant(2.33,sy+.04,-3.23,.75)
        plant(4.29,sy+.044,-3.42,.73)
batch='workbench'
# Walnut butcher block with two green-painted pedestal cabinets.
for x in (-3.376,-1.832):
    box(x,.443,-.45,.746,.774,1.12,PAINT,'enamel',.025)
    box(x,.048,-.45,.671,.092,1.04,BLACK,'metal')
    for i in range(3):
        yy=.217+i*.233
        box(x,yy,.128,.687,.205,.036,GREEN,'enamel',.012)
        bar((x-.125,yy+.024,.172),(x+.125,yy+.024,.172),.018,BRASS)
box(-2.6,.157,-.45,2.32,.085,1.07,WALNUT,'oak')
box(-2.60,.879,-.45,2.5,.147,1.25,'bc8045','oak',.024)
box(-2.60,.952,-.45,2.459,.006,1.21,'c99661','oak')
# Electric spiral mixer.
x=-3.411;z=-.699
box(x,.994,z,.477,.091,.565,'b34d32','enamel',.032)
box(x,1.253,z-.184,.305,.526,.226,'ad4026','enamel',.042)
box(x,1.53,z,.356,.191,.658,'ba4d2a','enamel',.076)
box(x,1.514,z+.335,.215,.060,.018,STEEL,'metal')
cyl(x,1.373,z+.075,.028,.251,BLACK,'metal')
lathe((x,1.036,z+.074),[(0,.103),(.06,.139),(.155,.183),(.253,.199),(.266,.208)],'cfc4ac','metal',20)
cyl(x,1.297,z+.074,.182,.012,'fee9c5','crust')
# Folds of resting dough, wooden rolling pin, jars and a copper mixing bowl.
for i in range(3):oval(-2.10,.996,-.196-i*.245,.186,.068,.113,IVORY,'crust')
bar((-2.718,1.02,-.166),(-2.543,1.02,-.754),.062,TRIM,'oak')
bar((-2.753,1.02,-.049),(-2.506,1.02,-.879),.024,WALNUT,'oak')
for i in range(3):
    cyl(-3.611+i*.196,1.081,-.159,.079,.246,WHITE,'enamel')
    cyl(-3.611+i*.196,1.207,-.159,.084,.024,OAK,'oak')
lathe((-1.620,.959,-.755),[(0,.089),(.054,.127),(.17,.185),(.175,.162)],COPPER,'metal',15)
cyl(-1.620,1.118,-.755,.165,.01,'fde4b4','crust')
# Counter, pastry display and point of sale.
batch='shopfront'
box(-.4,.105,1.9,4.28,.21,.89,BLACK,'metal')
box(-.4,.478,1.9,4.383,.695,.952,WALNUT,'oak',.038)
for j in range(47):
    x=-2.50+.091*j
    box(x,.486,2.38,.073,.644,.031,tone(OAK,R(.83,1.35)),'oak')
box(-.4,.489,2.413,1.56,.492,.075,PAINT,'enamel',.029)
sign('MIEZ',(-.4,.49,2.454),1.116)
for y in (.157,.804):box(-.4,y,2.403,4.337,.033,.022,BRASS,'metal')
box(-.4,.853,1.9,4.4,.095,1.0,'f1dac2','stone',.02)
# Two tiers of handmade pastries, breads, croissants and fruit tartlets.
for i in range(4):
    x=-2.096+.812*i
    for row in range(2):
        z=2.122-row*.414
        if row:box(x,.959,z,.79,.112,.392,SAND,'oak')
        sy=tray(x,.921+row*.105,z,.777,.388)
        product=(i+row)%4
        count=[2,3,3,4][product]
        for j in range(count):
            for line in range(1 if product in (0,1) else 2):
                dx=x+((j+.5)/count-.5)*.736
                if product==0:bread(dx,sy,z,.342,.252,.198,.161)
                if product==1:bread(dx,sy,z,.353,.166,.126,1.11)
                if product==2:bread(dx,sy,z-.08+line*.16,.221,.126,.103,.065,1)
                if product==3:bread(dx,sy,z-.08+line*.16,.137,.13,.075,.01,2)
    box(x,.951,2.341,.256,.101,.019,INK)
    box(x,.96,2.354,.146,.016,.005,IVORY)
# Curved brass-and-glass cover.
curve=[(1.504,1.432),(2.07,1.432),(2.146,1.418),(2.214,1.39),(2.273,1.337),(2.321,1.261),(2.344,1.17),(2.344,.915)]
for x in (-2.532,-.897,.743):
    for (z,y),(v,b) in zip(curve,curve[1:]):
        bar((x,y,z),(x,b,v),.017,BRASS,'metal',6)
    bar((x,.89,1.509),(x,1.435,1.509),.021,BRASS)
for y,z in [(1.434,1.506),(1.431,2.07),(.91,2.346)]:
    bar((-2.53,y,z),(.742,y,z),.019,BRASS,'metal')
box(1.315,.954,1.842,.56,.099,.416,BLACK,'enamel',.025)
box(1.315,1.085,1.842,.105,.311,.104,STEEL,'metal')
box(1.315,1.214,1.85,.519,.315,.06,BLACK,'enamel',.021)
box(1.315,1.214,1.884,.462,.245,.015,PAINT,'enamel')
sign('MIEZ',(1.315,1.216,1.894),.295)
cyl(1.621,.957,2.162,.107,.054,BLACK,'metal')
oval(1.621,1,2.162,.098,.061,.098,BRASS,'metal')
cyl(1.621,1.069,2.162,.026,.043,BRASS,'metal')
batch='glass'
for (z,y),(v,b) in zip(curve,curve[1:]):
    emit([(-2.53,y,z),(.742,y,z),(.742,b,v),(-2.53,b,v)],[(0,3,2,1)],'b1e0dc','glazing')
for x in (-2.53,.742):
    pts=[(x,y,z) for z,y in curve]+[(x,.915,1.504)]
    emit(pts,[tuple(range(len(pts)))],'b1e0dc','glazing')

# Preserve contiguous material ranges to let GLTFLoader batch static parts.
def save():
    total=0
    for name,b in batches.items():
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(b.verts,[],b.faces)
        mesh.update()
        obs=bpy.data.objects.new(name,mesh)
        sc.collection.objects.link(obs)
        keys=list(dict.fromkeys(b.mat))
        for key in keys:mesh.materials.append(palette[key])
        mesh.polygons.foreach_set('material_index',[keys.index(key) for key in b.mat])
        mesh.polygons.foreach_set('use_smooth',b.smooth)
        col=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='POINT')
        col.data.foreach_set('color',np.array([(*c,1) for c in b.col],dtype=np.float32).ravel())
        mesh.color_attributes.active_color=col
        mesh.color_attributes.render_color_index=0
        uv=mesh.uv_layers.new(name='UVMap')
        uv.data.foreach_set('uv',np.array([b.uv[l.vertex_index] for l in mesh.loops],dtype=np.float32).ravel())
        mesh.update()
        if mesh.validate(verbose=True):
            raise ValueError(f'Invalid source topology in {name}')
        total+=sum(len(f)-2 for f in b.faces)
    print('TRIANGLES',total)
    glb=Path('public/v3/bakery.glb').resolve()
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_vertex_color='ACTIVE',export_cameras=False,export_lights=False,export_animations=False,export_keep_originals=True)
    data=glb.read_bytes()
    j=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
    print('EXPORT',len(data),'bytes',len(j['meshes']),'meshes',sum(len(m['primitives']) for m in j['meshes']),'draw groups')
    print(j['meshes'][0]['primitives'][0])
    print([m['name'] for m in j['materials']])
    # Prepare artist-facing nodes for live Blender inspection.
    for name,mat in palette.items():
        nodes=mat.node_tree.nodes;links=mat.node_tree.links
        bs=nodes.get('Principled BSDF')
        vert=nodes.new('ShaderNodeVertexColor')
        vert.layer_name='COLOR_0';vert.location=(-680,0)
        if name in images:
            mix=nodes.new('ShaderNodeMixRGB')
            mix.blend_type='MULTIPLY';mix.inputs[0].default_value=1;mix.location=(-330,280)
            links.new(vert.outputs[0],mix.inputs[1])
            links.new(nodes.get('Image Texture').outputs[0],mix.inputs[2])
            links.new(mix.outputs[0],bs.inputs['Base Color'])
        else:
            links.new(vert.outputs[0],bs.inputs['Base Color'])
    bpy.context.preferences.filepaths.save_version=0
    sc.world=bpy.data.worlds.new('Neutral interior')
    sc.world.use_nodes=True
    sc.world.node_tree.nodes['Background'].inputs[0].default_value=(.54,.59,.69,1)
    def point(item,target):
        item.rotation_euler=(V(target)-item.location).to_track_quat('-Z','Y').to_euler()
    def light(name,location,energy,size,color,kind='AREA'):
        data=bpy.data.lights.new(name,kind)
        data.energy=energy;data.color=color
        if kind=='AREA': data.shape='DISK';data.size=size
        ob=bpy.data.objects.new(name,data);sc.collection.objects.link(ob);ob.location=location;point(ob,(0,0,0))
    light('Sunlit windows',(-3.9,.1,4.2),570,4.5,(1,.83,.64))
    light('Street fill',(2,-5,5),430,4,(1,.95,.79))
    light('Kitchen fill',(1,2,4),230,3.0,(1,.82,.64))
    cam=bpy.data.cameras.new('Atelier preview')
    ob=bpy.data.objects.new('Atelier preview',cam);sc.collection.objects.link(ob)
    sc.camera=ob;ob.location=(5,-12,7.7)
    point(ob,(0,0,.77));cam.type='ORTHO';cam.ortho_scale=13.4
    bpy.ops.wm.save_as_mainfile(filepath=str(Path('art/bakery.blend').resolve()),compress=True)
    if os.environ.get('PREVIEW'):
        sc.render.engine='CYCLES'
        sc.cycles.samples=int(os.getenv('SAMPLES','5'));sc.cycles.use_denoising=False
        sc.render.resolution_x=1140;sc.render.resolution_y=850
        sc.render.resolution_percentage=100
        sc.render.filepath=str(out/'check.png')
        bpy.ops.render.render(write_still=True)
save()
