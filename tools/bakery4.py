"""MIEZ. Parametric confectionery, authored in metres (+Z = street).

blender -b -t 2 --factory-startup --python tools/bakery4.py
PREVIEW=1 also renders a Cycles lighting check in scratch/shop4.
Requires Blender 4.3 with NumPy and Pillow. CC0 Poly Haven material sources documented in docs/RESEARCH_V4.md.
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
from PIL import Image, ImageDraw, ImageFont, ImageFilter

random.seed(43)
R = random.uniform
pick = random.choice
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
out = Path('scratch/shop4').resolve()
out.mkdir(exist_ok=True, parents=True)
Path('art').mkdir(exist_ok=True)
Path('public/v4').mkdir(exist_ok=True, parents=True)
cache={}
images={}
palette={}
batches={}
batch='atelier'
OAK='926347'
WALNUT='64402e'
TRIM='b88151'
SAND='efd4a5'
IVORY='fff1d4'
PAINT='173c33'
GREEN='245545'
BLACK='282c31'
BRASS='deb271'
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
    """Derive seamless albedos from the same CC0 scans used by the normal and ARM maps.
    Source checks keep export repeatable and guard against a replaced download."""
    import hashlib
    from urllib.request import urlopen
    def scan(collection, asset, digest):
        path=Path('scratch/surfaces')/(asset+'.jpg')
        if not path.exists():
            path.parent.mkdir(parents=True,exist_ok=True)
            url=f'https://raw.githubusercontent.com/zuujis-cc0/polyhaven-textures-{collection}/main/{asset}/1k/{asset}_diff_1k.jpg'
            data=urlopen(url,timeout=40).read()
        else: data=path.read_bytes()
        if hashlib.sha256(data).hexdigest()!=digest:
            raise ValueError('Wrong albedo hash '+asset)
        if not path.exists(): path.write_bytes(data)
        return Image.open(path).convert('L')
    def save(name,img,q=90):
        path=out/(name+'.jpg')
        img.convert('RGB').save(path,quality=q,subsampling=0)
        im=bpy.data.images.load(str(path)); im.pack()
        images[name]=im
    def grade(img,size,target,slope):
        lum=np.asarray(img.resize(size,Image.Resampling.LANCZOS),dtype=float)
        return Image.fromarray(np.clip((lum-lum.mean())*slope+target,0,255).astype('uint8'))
    wood=scan('wood','european_walnut_veneer_04','7550a170633834ca97776504b997031bcc4b0ac32f4729293fcc43c9b8c53fff')
    stone=scan('stone','granite_tile','9df48b66055588708d446e69f37ea6146b8d5d3df54cd1ff088ec688acdca95c')
    plaster=scan('concrete','beige_wall_001','72104704d0b9bd3713c5f6238971252b63eccf6e61263059c674caa8f3d0fa6d')
    save('oak',grade(wood,(512,512),202,1.22))
    save('stone',grade(plaster,(384,384),226,1.6))
    rng=np.random.default_rng(552)
    size=256
    def n(a,b):
        arr=rng.standard_normal((a,b)).astype(np.float32)
        return np.array(Image.fromarray(arr).resize((size,size),Image.Resampling.BICUBIC))
    crust=209+n(8,8)*19+n(69,69)*17+n(256,256)*21
    save('crust',Image.fromarray(np.clip(crust,0,255).astype('uint8')),88)
    # A continuous floor with hand-pressed inset diamonds, sweepable grout
    # and a polychrome tile border. No overlays on top of the floor.
    flag=grade(stone,(600,600),222,1.7).convert('RGB')
    m=Image.new('RGB',(1200,960))
    for u in (0,600):
        for v in (0,600):m.paste(flag,(u,v))
    d=ImageDraw.Draw(m,'RGBA')
    for i in range(11):
        d.line((120*i,0,120*i,960),(76,52,38,95),1)
        for j in range(9):
            x=120*i;y=120*j
            if not i:d.line((0,y,1200,y),(76,52,38,95),1)
            if not (i and j and i<10 and j<8):continue
            d.polygon([(x-10,y),(x,y-10),(x+10,y),(x,y+10)],fill=(63,78,72,220),outline=(154,123,85))
            d.polygon([(x-3,y),(x,y-3),(x+3,y),(x,y+3)],fill=(255,219,159))
    for i,w,c in [(10,6,(49,66,65)),(18,2,(191,149,88)),(22,2,(66,48,37)),(41,3,(54,67,62)),(46,1,(156,114,75))]:
        d.rectangle((i,i,1199-i,959-i),outline=c,width=w)
    for horizontal,limit in [(True,1200),(False,960)]:
        for i in range(31,limit-25,15):
            for edge in (32, (960 if horizontal else 1200)-32):
                x,y=(i,edge) if horizontal else (edge,i)
                d.polygon([(x-7,y),(x,y-7),(x+7,y),(x,y+7)],fill=(70,88,83,215) if i%2 else (172,116,68,215))
    save('mosaic',m.resize((960,768),Image.Resampling.LANCZOS),73)
    # Frosted transoms: a softly diffused rear courtyard with distant buildings.
    rng2=random.Random(109)
    w,h=768,384
    sky=Image.new('RGB',(w,h))
    d=ImageDraw.Draw(sky)
    for i in range(h):d.line((0,i,w,i),tuple(int(a+(b-a)*i/h) for a,b in zip((116,161,184),(248,235,189))))
    for i in range(-1,10):
        x=i*89
        y=rng2.randrange(95,196)
        d.rectangle((x,y,x+90,h),fill=rng2.choice(['#deb59a','#e8d0ae','#beb9a5','#e3c398']))
        d.rectangle((x-2,y-3,x+92,y+2),fill='#897e69')
        for j in range(3):
            for k in range(4):
                dx=x+7+28*j;dy=y+13+k*53
                d.rectangle((dx-1,dy-1,dx+18,dy+32),fill='#efdeb9')
                d.rectangle((dx,dy,dx+16,dy+30),fill='#777f76')
                d.line((dx+8,dy,dx+8,dy+30),fill='#dfcaaa')
    for i in range(13):
        x,y=rng2.randrange(768),rng2.randrange(117,352)
        d.line((x,y,x+12,384),fill='#897560',width=6)
        for k in range(53):
            dx=x+rng2.gauss(0,25);dy=y+rng2.gauss(0,36)
            r=rng2.randrange(4,17)
            d.ellipse((dx-r,dy-r,dx+r,dy+r),fill=rng2.choice(['#899065','#697759','#aab46c','#ac9d58','#b1b87b','#d4ca8c']))
    sky=sky.filter(ImageFilter.GaussianBlur(3.8))
    d=ImageDraw.Draw(sky,'RGBA')
    for x in range(-100,950,174):
        d.line((x,0,x-192,h),fill=(255,245,229,40),width=27)
        d.line((x+26,0,x-166,h),fill=(255,245,229,30),width=5)
    save('sky',sky)
    # Printed chalkboard, stamped flour bags and product cards share one atlas.
    card=Image.new('RGB',(1024,512),'#162e2c')
    pen=ImageDraw.Draw(card)
    def title(x,y,text,size,ink='#f4d29c',face='Serif-Bold',anchor='mm'):
        fonts=Path(os.getenv('MIEZ_FONTS','/usr/share/fonts/truetype/dejavu'))
        font=ImageFont.truetype(str(fonts/('DejaVu'+face+'.ttf')),size)
        pen.text((x,y),text,font=font,fill=ink,anchor=anchor)
    cream='#ffedc8';ochre='#dca86b'
    pen.rectangle((9,8,1015,261),outline=ochre,width=3)
    title(510,75,'PÂINE   &   PATISERIE',60)
    pen.line((285,121,739,121),fill=ochre,width=2)
    for x,txt in [(180,'MAIA'),(502,'CROISSANT'),(830,'BRIOȘĂ')]:
        title(x,182,txt,31,cream,'Sans-Bold')
    for x in (333,673):pen.ellipse((x-6,175,x+6,187),fill=ochre)
    for i,t in enumerate(('MAIA','BAGHETĂ','CROISSANT','BRIOȘĂ')):
        title(i*256+128,339,t,34,cream,'Sans-Bold')
    pen.rectangle((0,395,1023,511),fill='#ddc59a')
    for i,t in enumerate(('FĂINĂ','MOARA','MIEZ','UNT')):
        x=i*256
        pen.rectangle((x+9,402,x+245,504),outline='#6a4f35',width=4)
        title(x+128,451,t,40,'#332c24')
    save('labels',card,86)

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
    if name=='lacquer':bs.inputs['Base Color'].default_value=(*linear(PAINT),1)
    palette[name]=m

maps()
shader('oak',.43)
shader('stone',.56)
shader('crust',.88)
shader('enamel',.39)
shader('metal',.37,.71)
shader('porcelain',.66)
shader('leaf',.78)
shader('glazing',.12,.25,alpha=.13)
shader('filament',.3,emission='ffbb62')
shader('hearth',.49,emission='ff5805')
shader('sky',.29)
shader('labels',.72)
shader('mosaic',.57)
shader('lacquer',.48,.04)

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
    if m=='stone':uv=[((pz if d>w else px)*.77,py*.94+(.84*px if d>w else pz*.84)) for px,py,pz in pts]
    if c==PAINT and m=='enamel':
        m='lacquer'
        c=WHITE
    emit(pts,faces,c,m,uv)

def label(x,y,z,w,h,row=0,i=0):
    u0,u1=(0,1024) if row==0 else (i*256+2,i*256+254)
    v0,v1=[(0,269),(284,386),(395,511)][row]
    pts=[(x+a*w*.5,y+b*h*.5,z) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    uv=[(u/1024,1-v/512) for u,v in [(u0,v1),(u1,v1),(u1,v0),(u0,v0)]]
    emit(pts,[(0,1,2,3)],WHITE,'labels',uv)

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
    # Each pane sees a distinct region of the garden behind the frosted glass.
    def view(pts,faces):
        offset=((z if left else x)+5)*.069
        uv=[(max(.005,min(.995,offset+((p[2]-z) if left else (p[0]-x))*.188)),.025+.94*(p[1]-sill)/(y+r-sill)) for p in pts]
        emit(pts,faces,'fffbef','sky',uv)
    glazing=[at(-r,sill),at(r,sill),at(r,y),at(-r,y)]
    view(glazing,[(3,2,1,0) if left else (0,1,2,3)])
    for i in range(18):
        t=pi*i/18;u=t+pi/18
        view([at(0,y),at(r*cos(t),y+r*sin(t)),at(r*cos(u),y+r*sin(u))],[(0,2,1) if left else (0,1,2)])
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
    f=Path(os.getenv('MIEZ_FONTS','/usr/share/fonts/truetype/dejavu'))/'DejaVuSerif-Bold.ttf'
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
    for i in range(13):
        a=tau*i/13
        tip=R(.19,.37)*s
        base=V((x,y+.25*s,z))
        leaf=V((cos(a)*tip,R(.16,.63)*s,sin(a)*tip))
        side=V((sin(a)*.059*s,0,-cos(a)*.059*s))
        pts=[];faces=[];col=[]
        c=pick(['31572d','39714b','638636','647a35','526b39'])
        for j,f in enumerate((.0,.37,.74,1)):
            mid=base+leaf*f+V((0,s*.135*sin(f*pi),0))
            w=(.11,1,.87,.032)[j]
            pts.extend((mid-side*w,mid+V((0,.025*w*s,0)),mid+side*w))
            col.extend((tone(c,.66+f*.19),tone(c,1+f*.42),tone(c,.77+f*.18)))
            if j:
                for k in range(2):
                    n=(j-1)*3+k;faces.append((n,n+1,n+4,n+3))
        emit(pts,faces,col,'leaf',smooth=True)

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
    if kind==3:
        # Folded pain au chocolat with visible dark filling.
        box(x,y+h*.48,z,length,h*.92,width,'bd6227','crust',.038)
        for side in (-1,1):
            oval(x+side*.029,y+h*.71,z,length*.31,h*.33,width*.48,'cd7e2e','crust',0,8)
            bar((x+side*.029,y+h*.65,z+width*.44),(x+side*.029,y+h*.65,z+width*.54),.014,'412316','crust',7)
        return
    if kind==4:
        box(x,y+h*.5,z,length,h,width,'572615','crust',.009)
        for i in range(3):
            oval(x+R(-.038,.038),y+h,z+R(-.029,.029),.015,.007,.01,'e7b282','crust',R(-1,1),6)
        return
    if kind==2:
        lathe((x,y,z),[(0,width*.37),(.65*h,width*.47),(.78*h,width*.46)],'cd903c','crust',9)
        oval(x,y+.86*h,z,width*.37,h*.29,width*.37,'fad38f','crust',0,9)
        oval(x,y+1.19*h,z,width*.2,width*.17,width*.2,'a0191e','enamel',0,9)
        return
    # Scoring is part of the bread surface itself. An actual depressed
    # section catches a highlight, with no second skin to flicker in zoom.
    u=length*.5;v=width*.5
    slices=[-.99,-.83,-.56,-.46,-.365,-.10,0,.10,.365,.46,.56,.83,.99]
    pts=[];faces=[];col=[];uv=[]
    n=9
    for j,t in enumerate(slices):
        radius=(1-t*t)**.34
        for i in range(n):
            th=(i/(n-1)-.5)*3.7
            lateral=sin(th)*radius
            score=j in (3,6,9) and 1<i<n-2
            across=(t+.185*lateral*(1-t*t))*.99
            elev=.055+(.225+.72*cos(th))*radius
            if score:elev-=.081
            pts.append(local(across*u,lateral*v,h*elev*R(.97,1.035)))
            uv.append((t*.46,th*.27))
            shade=color if elev<.72 else 'bd5e1c'
            if score:shade='ffdb85'
            col.append(tone(shade,R(.81,1.06)))
            if j:
                k=(j-1)*n+i;l=(j-1)*n+(i+1)%n
                faces.append((k,l,l+n,k+n))
    faces.extend([tuple(range(n-1,-1,-1)),tuple(range(len(pts)-n,len(pts)))])
    emit(pts,faces,col,'crust',uv,True)

def tray(x,y,z,w,d):
    box(x,y,z,w,.025,d,WALNUT,'oak')
    box(x,y+.015,z,w-.03,.009,d-.03,'e0bc7c','oak')
    for t in (-1,1):box(x,y+.03,z+t*(d*.5-.012),w-.008,.036,.018,TRIM,'oak')
    return y+.023

# The same 10 by 8 metre play area without overlapping brass and grout.
batch='floor'
emit([(-5,0,4),(5,0,4),(5,0,-4),(-5,0,-4)],[(0,1,2,3)],'ede0cd','mosaic',[(0,0),(1,0),(1,1),(0,1)])
box(0,-.104,0,10,.18,8,'6d5546','stone')

batch='back'
box(0,1.75,-4.08,10.15,3.5,.16,'e6c59e','stone')
# Individual boards butt against the corner, with the skirting below
# wainscoting. All trims end at the wall face and never inside the plaster.
trim_sections=[(3.44,.17,.12,WALNUT),(3.33,.14,.075,TRIM),(.9,.11,.1,TRIM),(.10,.11,.2,WALNUT)]
box(0,.525,-3.96,10,.65,.08,PAINT,'enamel')
for y,d,h,c in trim_sections:
    box(0,y,-4+d/2,10,h,d,c,'oak')
for x in (-4.88,-2.69,.44,1.94,4.88):
    box(x,1.72,-3.925,.172,3.32,.165,OAK,'oak',.015)
    box(x,3.17,-3.86,.26,.26,.25,WALNUT,'oak')
archwindow(-3.8,2.27,-3.974,1.68,False)
archwindow(1.17,2.57,-3.974,1.1,False)
box(3.43,2.76,-3.87,2.38,.7,.095,PAINT,'enamel',.025)
for y in (2.45,3.07):box(3.43,y,-3.812,2.3,.012,.012,BRASS,'metal')
label(3.43,2.76,-3.814,2.32,.64)
batch='left'
box(-5.08,1.75,0,.16,3.5,8,'efdbb7','stone')
box(-4.96,.525,.04,.08,.65,7.92,PAINT,'enamel')
for y,d,h,c in trim_sections:
    box(-5+d/2,y,d/2,d,h,8-d,c,'oak')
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
box(cx,.14,-3.37,2.4,.28,1.00,BLACK,'metal')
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
            label(x,sy+.25,-3.008,.27,.141,2,0)
    elif i==1:
        for x in [2.646,3.943]:
            box(x,sy+.232,-3.345,1.01,.406,.704,'b2783d','oak',.014)
            label(x,sy+.227,-2.984,.314,.14,2,1)
    elif i==2:
        for j in range(8):
            x=2.25+j*.289
            h=R(.195,.409)
            cyl(x,sy+.043+h*.5,-3.202,.121,h,pick([WHITE,'a45338',GREEN,'87562d']),'enamel')
            cyl(x,sy+.043+h+.012,-3.202,.128,.047,BRASS,'metal')
            label(x,sy+.088+h*.4,-3.074,.145,.069,2,2)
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
box(-2.60,.951,-.45,2.459,.009,1.21,'c99661','oak')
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
for i in range(3):
    lathe((-2.10,.954,-.196-i*.245),[(0,.155,.101),(.033,.18,.106),(.076,.138,.081),(.09,.068,.037)],'ffecbe','crust',12,rough=.03)
for i in range(22):
    x=R(-2.4,-1.89);z=R(-.81,-.04)
    if abs(x+2.1)>.212 or z>-.085:cyl(x,.957,z,R(.003,.013),.002,'f7e6c7','crust',5)

bar((-2.718,1.02,-.166),(-2.543,1.02,-.754),.062,TRIM,'oak')
bar((-2.753,1.02,-.049),(-2.506,1.02,-.879),.024,WALNUT,'oak')
for i in range(3):
    cyl(-3.611+i*.196,1.081,-.159,.079,.246,WHITE,'enamel')
    cyl(-3.611+i*.196,1.207,-.159,.084,.024,OAK,'oak')
lathe((-1.620,.959,-.755),[(0,.089),(.054,.127),(.17,.185),(.175,.162)],COPPER,'metal',15)
cyl(-1.620,1.136,-.755,.154,.007,'fde4b4','crust')
bar((-1.66,1.125,-.76),(-1.77,1.31,-.83),.015,OAK,'oak')
# Stainless controls and side vent for the mixer.
bar((-3.411,1.512,-.366),(-3.411,1.512,-.337),.034,'2c3535','metal',14)
for i in range(6):box(-3.227,1.537,-.94+i*.043,.017,.069,.018,INK,'metal')
for i in range(2):bar((-3.47+i*.116,1.515,-.36),(-3.47+i*.116,1.515,-.341),.014,BRASS,'metal')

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
        product=(3,2,4,5)[i] if row else i
        count=[2,3,3,4,3,4][product]
        for j in range(count):
            for line in range(1 if product in (0,1,4) else 2):
                dx=x+((j+.5)/count-.5)*.736
                if product==0:bread(dx,sy,z,.342,.252,.198,.161)
                if product==1:bread(dx,sy,z,.353,.166,.126,1.11)
                if product==2:bread(dx,sy,z-.08+line*.16,.221,.126,.103,.065,1)
                if product==3:bread(dx,sy,z-.08+line*.16,.137,.13,.075,.01,2)
                if product==4:bread(dx,sy,z,.16,.18,.098,.02,3)
                if product==5:bread(dx,sy,z-.08+line*.16,.131,.13,.067,.01,4)
    box(x,.951,2.341,.256,.101,.019,INK)
    label(x,.965,2.358,.247,.082,1,i)
# Curved brass-and-glass cover.
curve=[(1.504,1.432),(2.07,1.432),(2.146,1.418),(2.214,1.39),(2.273,1.337),(2.321,1.261),(2.344,1.17),(2.344,.915)]
for x in (-2.532,-.897,.743):
    for (z,y),(v,b) in zip(curve,curve[1:]):
        bar((x,y,z),(x,b,v),.017,BRASS,'metal',6)
    bar((x,.89,1.509),(x,1.435,1.509),.021,BRASS)
for y,z in [(1.434,1.506),(1.431,2.07),(.91,2.346)]:
    bar((-2.53,y,z),(.742,y,z),.019,BRASS,'metal')
box(1.315,.954,1.842,.56,.099,.416,BLACK,'enamel',.025)
box(1.315,1.061,1.795,.105,.218,.095,STEEL,'metal')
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
def audit_panels():
    """Find same-facing coplanar overlaps of rectangular faces at 10 µm precision.
    All batches are generated in bakery coordinates, with identity transforms."""
    groups={}
    for obj in sc.objects:
        if obj.type!='MESH': continue
        coords=[tuple(round(x,5) for x in v.co) for v in obj.data.vertices]
        for face in obj.data.polygons:
            if len(face.vertices)!=4: continue
            points=[coords[i] for i in face.vertices]
            spans=[sorted({p[j] for p in points}) for j in range(3)]
            if sorted(map(len,spans))!=[1,2,2]: continue
            axis=next(j for j in range(3) if len(spans[j])==1)
            a,b=[span for span in spans if len(span)==2]
            key=(round(face.normal[axis]),axis,spans[axis][0])
            name=f'{obj.name}#{face.index}'
            panel=groups.setdefault(key,[])
            for c,d,other in panel:
                if min(a[1],c[1])>max(a[0],c[0]) and min(b[1],d[1])>max(b[0],d[0]):
                    raise ValueError(f'Overlapping coplanar panels {name} and {other} at {key}')
            panel.append((a,b,name))
    print('PANELS',sum(map(len,groups.values())),'rectangles with no overlaps')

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
    audit_panels()
    glb=Path('public/v4/bakery.glb').resolve()
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_vertex_color='ACTIVE',export_cameras=False,export_lights=False,export_animations=False,export_keep_originals=False)
    data=glb.read_bytes()
    j=json.loads(data[20:20+struct.unpack_from('<I',data,12)[0]])
    # Verify bytes inside the binary rather than assuming packed images
    # survived glTF export. Blender can substitute a 1 x 1 white texture.
    from io import BytesIO
    payload=28+struct.unpack_from('<I',data,12)[0]
    if len(j.get('images',[]))!=len(images): raise ValueError('Incomplete material set')
    for im in j['images']:
        v=j['bufferViews'][im['bufferView']]
        start=payload+v.get('byteOffset',0)
        pic=Image.open(BytesIO(data[start:start+v['byteLength']]))
        if min(pic.size)<256 or pic.size!=tuple(images[Path(im['name']).stem].size):
            raise ValueError(f'Missing image data in {im["name"]}')
        print('Texture',im['name'],pic.size)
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
            if name=='lacquer':continue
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
    bpy.ops.wm.save_as_mainfile(filepath=str(Path('art/bakery4.blend').resolve()),compress=True)
    if os.environ.get('PREVIEW'):
        sc.render.engine='CYCLES'
        sc.cycles.samples=int(os.getenv('SAMPLES','5'));sc.cycles.use_denoising=False
        sc.render.resolution_x=1140;sc.render.resolution_y=850
        sc.render.resolution_percentage=100
        sc.render.filepath=str(out/'check.png')
        bpy.ops.render.render(write_still=True)
save()
