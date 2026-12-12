"""Editable, player-only Moonfall costume props. All pivots use the palm origin."""
import bpy
from pathlib import Path
from math import sin, cos, pi
base=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
palette={}
for name,hexcode in dict(Moon='bbebff',Light='ecffff',Shadow='416499',Lacquer='201936',
                         Braid='c62143',Gilt='ffbb54',Silk='fff1c2',Ink='101224').items():
    m=bpy.data.materials.new(name)
    m.diffuse_color=tuple((b/255)**2.2 for b in bytes.fromhex(hexcode))+(1,)
    if not m.use_nodes:m.use_nodes=True
    shader=m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value=m.diffuse_color
    palette[name]=m

def part(name):
    global data,ob,verts,faces,colors
    data=bpy.data.meshes.new(name)
    ob=bpy.data.objects.new(name,data)
    bpy.context.scene.collection.objects.link(ob)
    verts,faces,colors=[],[],[]

def finish():
    data.from_pydata(verts,[],faces)
    names=list(dict.fromkeys(colors))
    for name in names:data.materials.append(palette[name])
    for poly,name in zip(data.polygons,colors):poly.material_index=names.index(name)
    data.update()

def face(points,color):
    faces.append(points)
    colors.append(color)

def loft(rows,shade):
    n=len(rows[0])
    a=len(verts)
    for row in rows:
        verts.extend((x,-z,y) for x,y,z in row)
    for j in range(len(rows)-1):
        for i in range(n):
            k=a+j*n+i
            l=a+j*n+(i+1)%n
            face([k,k+n,l+n,l],shade(i,j) if callable(shade) else shade)
    cap=shade(0,0) if callable(shade) else shade
    face(list(range(a,a+n)),cap)
    face(list(reversed(range(len(verts)-n,len(verts)))),cap)

def trim(y,h,r,color,x=0,z=0,ratio=1,n=16):
    loft([[(x+s*r*cos(i*2*pi/n),y+t*h,z+ratio*s*r*sin(i*2*pi/n)) for i in range(n)]
          for t,s in [(-.5,.89),(-.34,1),(.34,1),(.5,.89)]],color)

part('Moonfall')
trim(-.028,.314,.029,'Silk')
for i in range(9):
    y=-.162+i*.033
    for side in (-1,1):
        loft([[((.0305+side*.0005)*cos(a*pi/8),y+d+side*.021*cos(a*pi/8),.031*sin(a*pi/8))
               for a in range(16)] for d in (-.007,.007)],'Braid' if i in (0,8) else 'Ink')
trim(-.189,.027,.034,'Gilt')
trim(.115,.025,.036,'Gilt')
trim(.137,.023,.085,'Ink')
trim(.137,.012,.089,'Gilt')
for j in range(6):
    a=j*pi/3
    trim(.15,.01,.013,'Gilt',.059*cos(a),.059*sin(a),.7,8)
trim(.164,.039,.035,'Gilt',ratio=.55)
finish()

def arc(t):return -.093*t*t
part('Moonlight')
profile=[(-1,0),(-.64,-.72),(.48,-1),(.69,-.8),(1,0),(.69,.8),(.48,1),(-.64,.72)]
rows=[]
for j in range(33):
    t=j/32
    w=(1-.23*t)*min(1,.01+(1-t)*12)
    rows.append([(arc(t)+x*.033*w,.176+.994*t,z*.011*w) for x,z in profile])
loft(rows,lambda i,j:['Shadow','Moon','Light','Light','Light','Light','Moon','Shadow'][i])
finish()

part('Nightfall')
def band(lo,hi,r,color,n=1):
    rows=[]
    for j in range(n+1):
        t=lo+(hi-lo)*j/n
        rows.append([(arc(t)+r*cos(i*pi/8),.176+.994*t,.64*r*sin(i*pi/8)) for i in range(16)])
    loft(rows,color)
band(0,1.025,.044,'Lacquer',24)
for t in (0,.12,.19,.89,.985):band(t,t+.028,.048,'Gilt')
for j in range(10):band(.24+j*.033,.266+j*.033,.046,'Braid')
for j in range(3):
    t=.688+.046*j
    trim(.176+.994*t,.032,.013,'Gilt',arc(t),.029,ratio=.4,n=6)
finish()
bpy.ops.wm.save_as_mainfile(filepath=str(base/'Moonfall.blend'))
bpy.ops.export_scene.gltf(filepath=str(base.parents[1]/'src/village/moonfall.glb'),export_format='GLB',
    export_yup=True,export_animations=False)
