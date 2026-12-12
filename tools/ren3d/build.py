"""Build the editable Ren rig and the village's GLB with Blender 5.3."""
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector
import bpy

here=Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
# Work in the game's Y-up space. Convert once at the Blender boundary.
def xyz(p): return (p[0],-p[2],p[1])
def mat(name,c):
    m=bpy.data.materials.new(name)
    m.diffuse_color=tuple((i/255)**2.2 for i in bytes.fromhex(c))+(1,)
    if not m.use_nodes:m.use_nodes=True
    shader=m.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value=m.diffuse_color
    shader.inputs["Roughness"].default_value=.68
    return m
navy=mat('Indigo','22253a')
ink=mat('Ink','101322')
linen=mat('Linen','cdb28a')
edge=mat('Binding','76604d')
pants=mat('Hakama','655247')
leather=mat('Leather','864c34')
sash=mat('Sash','55312a')
red=mat('Crimson','ce102c')
wine=mat('Crimson folds','910922')
hair=mat('Hair','131526')
glint=mat('Hair sheen','292c44')
skin=mat('Face','c98964')
white=mat('Eyes','dbded8')
iris=mat('Iris','354252')
gold=mat('Brass','b48b51')
canvas=mat('Canvas','8f7557')

rig=bpy.data.armatures.new('Ren skeleton')
actor=bpy.data.objects.new('Ren',rig)
scene.collection.objects.link(actor)
bpy.context.view_layer.objects.active=actor
actor.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
def bone(name,p,q,parent=None):
    b=rig.edit_bones.new(name)
    b.head=xyz(p);b.tail=xyz(q)
    if parent:b.parent=rig.edit_bones[parent]
bone('Pelvis',(0,.945,0),(0,1.055,0))
bone('Spine',(0,1.055,0),(0,1.42,0),'Pelvis')
bone('Head',(0,1.51,0),(0,1.735,0),'Spine')
bone('Ponytail',(0,1.73,.092),(0,1.77,.27),'Head')
for s,L in [(-1,'L'),(1,'R')]:
    bone('Thigh'+L,(s*.091,.945,0),(s*.091,.5,0),'Pelvis')
    bone('Calf'+L,(s*.091,.5,0),(s*.091,.08,0),'Thigh'+L)
    bone('Foot'+L,(s*.091,.08,0),(s*.091,.04,-.18),'Calf'+L)
    bone('Arm'+L,(s*.203,1.421,0),(s*.203,1.113,0),'Spine')
    bone('Forearm'+L,(s*.203,1.113,0),(s*.203,.857,0),'Arm'+L)
    bone('Hand'+L,(s*.203,.857,0),(s*.203,.71,0),'Forearm'+L)
bpy.ops.object.mode_set(mode='OBJECT')
rig.display_type='OCTAHEDRAL'
actor.show_in_front=False
def blend(a,b,y,h):
    def weight(p):
        t=min(1,max(0,(y+h-p[1])/(2*h)))
        t=t*t*(3-2*t)
        return {a:1-t,b:t}
    return weight

# Each control ring has its own width, depth and center. Subdivision and
# continuous skin weights carry the surface through bending joints.
def surface(name,material,rows,weights,sub=1):
    n=len(rows[0]);m=len(rows)
    vertices=sum(rows,[])
    faces=[]
    for j in range(m-1):
        for i in range(n):
            a=j*n+i;b=j*n+(i+1)%n
            faces.append((a,a+n,b+n,b))
    geo=bpy.data.meshes.new(name)
    geo.from_pydata(list(map(xyz,vertices)),[],faces)
    geo.update()
    uv=geo.uv_layers.new()
    for poly in geo.polygons:
        poly.use_smooth=True
        for k,li in enumerate(poly.loop_indices):
            row,col=divmod(geo.loops[li].vertex_index,n)
            uv.data[li].uv=((col or (n if k>=2 else 0))/n,1-row/(m-1))
    obj=bpy.data.objects.new(name,geo)
    scene.collection.objects.link(obj);obj.parent=actor
    obj.data.materials.append(material)
    for i,v in enumerate(vertices):
        for b,w in ({weights:1} if isinstance(weights,str) else weights(v)).items():
            if w>0:
                group=obj.vertex_groups.get(b) or obj.vertex_groups.new(name=b)
                group.add([i],w,'REPLACE')
    if sub:
        mod=obj.modifiers.new('Tailoring','SUBSURF');mod.levels=mod.render_levels=sub
    obj.modifiers.new('Pose','ARMATURE').object=actor
    return obj

def form(name,material,b,x,profile,fold=0,tilt=0,n=24,sub=1):
    rows=[]
    for j,(y,w,d,*offset) in enumerate(profile):
        z=offset[0] if offset else 0
        row=[]
        for i in range(n):
            a=i*2*pi/n
            r=1+fold*(sin(7*a+4*y)+.45*cos(11*a-y*8))
            row.append((x+w*r*sin(a),y+tilt*sin(a+.28*j)+fold*.13*sin(a*3+j),z+d*r*cos(a)))
        rows.append(row)
    return surface(name,material,rows,b,sub)

def oval(name,ma,b,x,y,z,w,h,d):
    return form(name,ma,b,x,[(y+h*cos(t*pi/10),max(.0002,w*sin(t*pi/10)),max(.0002,d*sin(t*pi/10)),z) for t in range(11)],n=16,sub=0)

def strand(name,ma,b,points,n=8):
    rows=[]
    side=Vector((1,0,0))
    for j,(*point,r) in enumerate(points):
        tangent=(Vector(points[min(len(points)-1,j+1)][:3])-Vector(points[max(j-1,0)][:3])).normalized()
        if abs(tangent.dot(side))>.99:side=Vector((0,1,0))
        normal=tangent.cross(side).normalized()
        side=normal.cross(tangent).normalized()
        rows.append([tuple(Vector(point)+r*(side*sin(i*2*pi/n)+normal*cos(i*2*pi/n))) for i in range(n)])
    return surface(name,ma,rows,b)

core=blend('Spine','Pelvis',1.06,.105)
form('Wrap tunic',linen,core,0,[
 (1.535,.052,.057),(1.51,.095,.08),(1.454,.212,.101),
 (1.414,.224,.124,-.008),(1.352,.205,.14,-.012),(1.277,.177,.116),
 (1.208,.151,.101),(1.169,.155,.105),(1.15,.163,.109),
 (1.138,.148,.099),(1.121,.158,.108),(1.076,.139,.099),(1.01,.142,.104)],.022,n=40)
form('Under collar',ink,'Spine',0,[(1.6,.068,.068),(1.5,.074,.079),(1.436,.13,.09)])
for i in range(3):
    y=1.11-i*.034
    form('Obi',leather if i==1 else sash,core,0,[(y+.023,.15,.11),(y+.021,.16,.12),(y-.016,.165,.12),(y-.025,.149,.108)],.009,.008*(-1)**i)
form('Split coat',pants,'Pelvis',0,[(1.04,.146,.106),(.99,.165,.125),(.943,.203,.149),(.9,.215,.158),(.873,.221,.16)],.036,.023)
form('Jacket skirt',canvas,'Pelvis',0,[(1.053,.155,.118),(.998,.18,.133),(.972,.193,.143),(.933,.214,.162),(.921,.219,.162)],.044,-.019)
form('Waist piping',edge,'Pelvis',0,[(1.051,.16,.119),(1.041,.171,.129),(1.031,.169,.127)],.01,.004)
for s in [-1,1]:
    # Cloth binding follows the curve of the back and chest.
    strand('Crossed binding',edge,core,[(s*.129,1.477,.066,.014),(s*.102,1.413,.103,.018),(s*.04,1.342,.132,.017),(-s*.03,1.277,.121,.017),(-s*.1,1.21,.084,.017),(-s*.14,1.133,.05,.017)],10)
    strand('Collar trim',edge,'Spine',[(s*.105,1.485,-.074,.014),(s*.074,1.426,-.131,.014),(0,1.319,-.153,.012),(-s*.119,1.16,-.076,.009)])
oval('Knot',sash,'Pelvis',.128,1.063,.081,.047,.041,.041)
for i in range(2):
    strand('Sash end',leather,'Pelvis',[(.134,1.06,.089,.021),(.16,.999,.103,.022),(.176+i*.034,.933,.087,.021),(.178+i*.04,.812+i*.058,.081,.013)])
for i in range(3):
    y=1.477+.031*i
    form('Folded scarf',red if i!=1 else wine,'Spine',0,[(y+.034,.106,.096),(y+.021,.144,.122),(y-.003,.143,.134),(y-.023,.128,.111),(y-.03,.098,.082)],.02,.017*(-1)**i)

for s,L in [(-1,'L'),(1,'R')]:
    x=s*.091
    thigh,calf,foot='Thigh'+L,'Calf'+L,'Foot'+L
    def lower(v):
        if v[1]>.81:return blend('Pelvis',thigh,.957,.102)(v)
        if v[1]<.19:return blend(calf,foot,.079,.05)(v)
        return blend(thigh,calf,.5,.076)(v)
    form('Pleated trousers '+L,pants,lower,x,[
      (1.006,.053,.082),(.948,.091,.124),(.884,.107,.137,.012),
      (.811,.108,.132),(.734,.104,.12,-.013),(.665,.091,.11),(.645,.102,.117),(.62,.076,.092,-.014),
      (.599,.091,.104),(.568,.074,.084),(.543,.081,.079),
      (.511,.066,.068),(.476,.064,.066),(.453,.058,.055)],.064,.014,n=36)
    form('Knee wrap '+L,ink,lower,x,[(.537,.086,.099),(.526,.088,.101),(.483,.077,.085),(.451,.066,.069),(.434,.063,.067)],.012,.009)
    form('Knee edging '+L,edge,lower,x,[(.457,.067,.07),(.449,.069,.072),(.443,.065,.069)],.0,.008)
    form('Shin guard '+L,navy,lower,x,[(.592,.071,.071),(.522,.071,.077,-.007),
      (.488,.067,.073,-.006),(.447,.058,.06),(.38,.065,.074,.013),
      (.302,.056,.066,.014),(.208,.04,.048,.009),(.113,.034,.044),(.055,.04,.042)])
    for j,(y,r,z) in enumerate([(.41,.065,.01),(.358,.066,.012),(.307,.06,.014),(.256,.054,.012),(.205,.047,.01),(.155,.042,.005),(.108,.041,0)]):
        form('Puttee '+L,leather,calf,x,[(y+.034,r,r*1.13,z),(y+.029,r+.004,r*1.13+.005,z),
             (y-.027,r-.001,r*1.13-.002,z),(y-.033,r-.005,r*1.13-.007,z)],.01,.012*(-1)**j,n=16)
    form('Tabi '+L,ink,foot,x,[(.128,.032,.039),(.092,.044,.062,-.006),(.066,.048,.086,-.024),
       (.05,.056,.125,-.062),(.038,.057,.141,-.076),(.016,.056,.142,-.076),(.009,.049,.134,-.076)])
    form('Sole '+L,navy,foot,x,[(.024,.055,.142,-.076),(.018,.058,.145,-.076),
         (.001,.056,.143,-.076),(0,.001,.001,-.076)],n=24)
    x=s*.203
    arm,fore,hand='Arm'+L,'Forearm'+L,'Hand'+L
    def upper(v):
        if v[1]>1.28:return blend('Spine',arm,1.48,.082)(v)
        if v[1]<.96:return blend(fore,hand,.86,.05)(v)
        return blend(arm,fore,1.113,.06)(v)
    form('Fitted undershirt '+L,navy,upper,x,[(1.407,.03,.045),(1.377,.058,.069),
      (1.292,.055,.065),(1.236,.055,.068,-.004),(1.182,.046,.056),
      (1.131,.039,.046,.007),(1.106,.038,.043,.009),(1.047,.047,.056),
      (.97,.039,.047),(.87,.027,.034),(.823,.023,.031)])
    form('Sleeve '+L,linen,upper,x,[(1.469,.001,.001),(1.468,.036,.057),(1.454,.069,.09),
      (1.414,.083,.094),(1.363,.076,.084),(1.327,.065,.077),
      (1.302,.075,.082),(1.272,.071,.084),(1.261,.067,.08)],.04,.006)
    form('Shoulder mantle '+L,navy,upper,x,[(1.479,.001,.001),(1.468,.061,.076),
      (1.447,.081,.094),(1.409,.09,.104),(1.393,.091,.103)],.018,.006)
    form('Mantle seam '+L,edge,upper,x,[(1.404,.092,.104),(1.399,.094,.107),(1.39,.093,.105)],.009,.006)
    form('Bound sleeve '+L,edge,upper,x,[(1.282,.076,.088),(1.276,.077,.088),(1.26,.075,.086),(1.254,.07,.082)],.018,.006)
    form('Cuff '+L,ink,fore,x,[(.915,.04,.046),(.902,.043,.048),(.874,.038,.043),(.863,.034,.04)])
    form('Cuff piping '+L,gold,fore,x,[(.895,.043,.049),(.89,.043,.049),(.884,.042,.048)])
    for j,(y,r) in enumerate([(1.045,.052),(1.0,.049),(.956,.044),(.912,.038),(.873,.034)]):
        form('Wrist binding '+L,leather,fore,x,[(y+.031,r-.002,r*1.12),(y+.026,r+.002,r*1.12+.003),
            (y-.024,r-.003,r*1.12-.002),(y-.029,r-.006,r*1.12-.008)],.009,.01*(-1)**j,n=16)
    oval('Palm '+L,ink,hand,x,.813,0,.032,.061,.046)
    for j in range(4):
        z=-.031+j*.021
        tip=.746+abs(j-1)*.005 if L=='R' else .722+abs(j-1)*.009
        strand('Finger '+L,navy,hand,[(x,.801,z,.012),(x+s*.007,.77,z,.012),(x-s*.022,tip,z,.01),(x-s*.052,tip+.022,z,.01),(x-s*.044,tip+.046,z,.007)])
    strand('Thumb '+L,ink,hand,[(x,.838,-.023,.019),(x-s*.025,.79,-.05,.018),(x-s*.037,.773,-.037,.013)])

form('Head',skin,'Head',0,[(1.765,.006,.008),(1.74,.078,.083),(1.699,.094,.108),
    (1.665,.088,.105,-.01),(1.647,.089,.102,-.008),(1.628,.091,.104,-.013),(1.604,.077,.09,-.02),(1.551,.05,.063,-.032),(1.54,.012,.018,-.055)])
form('Face wrap',ink,'Head',0,[(1.636,.079,.105,-.022),(1.624,.087,.118,-.024),
    (1.59,.081,.112,-.025),(1.548,.061,.086,-.034),(1.535,.023,.057,-.04)],.012)
for s in [-1,1]:
    oval('Ear',skin,'Head',s*.088,1.635,-.009,.014,.034,.018)
    oval('Eye',white,'Head',s*.035,1.65,-.108,.019,.006,.007)
    strand('Upper lid',hair,'Head',[(s*.014,1.649,-.112,.001),(s*.031,1.656,-.116,.0025),(s*.051,1.654,-.107,.002),(s*.059,1.657,-.1,.001)])
    strand('Cheek fold',navy,'Head',[(s*.006,1.627,-.143,.002),(s*.037,1.612,-.141,.003),(s*.07,1.603,-.102,.002),(s*.081,1.607,-.063,.001)])
    oval('Iris',iris,'Head',s*.035,1.65,-.114,.006,.006,.002)
    strand('Brow',ink,'Head',[(s*.011,1.66,-.115,.003),(s*.042,1.667,-.112,.005),(s*.065,1.665,-.098,.002)])
oval('Nose bridge',skin,'Head',0,1.64,-.112,.012,.029,.012)
for side in (-1,1):
    for j in range(4):
        x=side*(.074+j*.004)
        strand('Loose temple strand',glint if j==2 else hair,'Head',[(x,1.724,-.05,.011),
            (x+side*.009,1.67,-.07+j*.01,.009),(x,1.621+j*.005,-.062,.006),
            (x-side*.018,1.577+j*.013,-.086,.0004)])
form('Swept hair',hair,'Head',0,[(1.792,.005,.005),(1.785,.06,.073),(1.747,.102,.123),
    (1.703,.107,.131),(1.675,.102,.132),(1.665,.097,.126)],.012)
oval('Nape',hair,'Head',0,1.648,.055,.096,.118,.076)
for i in range(18):
    a=2*pi*i/18
    x,z=sin(a),cos(a)
    strand('Fringe',glint if i%4==1 else hair,'Head',[(0,1.744,.103,.022),(x*.061,1.78,z*.07,.026),
        (x*.1,1.717,z*.125,.025),(x*.101+.014,1.682,z*.131,.021),
        (x*.093+.037,1.575+.017*sin(i*4) if z>-.62 else 1.67+.014*sin(i*4),z*.135,.001)])
oval('Hair tie',sash,'Head',0,1.731,.099,.051,.044,.046)
for i in range(17):
    u=(i-8)/8
    strand('Ponytail',glint if i%4==1 else hair,'Ponytail',[(0,1.726,.094,.018),
        (.04*u,1.791,.158,.032),(.067*u-.042,1.795-.05*u*u,.25,.036),
        (.074*u-.064,1.736-.068*u*u,.32+.026*sin(i),.021),
        (.063*u-.076,1.615+.034*sin(3*i),.34+.037*cos(i),.014),
        (.087*u-.061+.022*cos(i),1.478+.085*sin(3.5*i),.427+.048*cos(i),.0006)])

# Keep named bones, weights and editable modifiers in the source file.
bpy.ops.object.select_all(action='DESELECT')
actor.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(here/'Ren.blend'))
# Apply subdivision only in the game copy. Batch by material on export.
for ob in list(scene.objects):
    if ob.type!='MESH':continue
    bpy.context.view_layer.objects.active=ob
    if 'Tailoring' in ob.modifiers:bpy.ops.object.modifier_apply(modifier='Tailoring')
    ob.select_set(True)
actor.select_set(False)
bpy.ops.object.join()
bpy.context.object.name='Ren HD'
bpy.ops.export_scene.gltf(filepath=str(here.parents[1]/'src/village/ren.glb'),export_format='GLB',
    export_animations=False,export_yup=True,export_skins=True,export_texcoords=True)
