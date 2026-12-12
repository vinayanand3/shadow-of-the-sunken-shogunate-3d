"""Build the editable Ren rig and the village's GLB with Blender 5.3."""
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector
import bpy
import sys

profile=sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'Ren'
assert profile in ('Ren','Guard','Pilgrim','Scout','Ren3')
heavy=profile=='Guard'
robe=profile=='Pilgrim'
study=profile=='Ren3'
hero=profile=='Ren' or study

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
navy=mat('Indigo','2c2d41' if hero else '273956')
lacquer=mat('Night lacquer','202b43')
silk=mat('Silk','413e56' if hero else '40567b')
pale=mat('Silver thread','bec9ce')
cord=mat('Kumihimo','ac2830')
ink=mat('Ink','101322')
linen=mat('Linen','303041' if hero else 'cdb28a')
edge=mat('Binding','76604d')
pants=mat('Hakama','2c2a33' if hero else '655247')
leather=mat('Leather','864c34')
sash=mat('Sash','55312a')
red=mat('Crimson','ac3940' if hero else 'ce102c')
wine=mat('Crimson folds','672027' if hero else '910922')
hair=mat('Hair','211b20' if hero else '131526')
glint=mat('Hair sheen','292c44')
skin=mat('Face','c98964')
white=mat('Eyes','dbded8')
iris=mat('Iris','301e1b')
gold=mat('Brass','da9952')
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
bone('Lumbar',(0,1.055,0),(0,1.25,0),'Pelvis')
# Overlapping origins preserve the sockets for the scarf and scabbard.
bone('Spine',(0,1.055,0),(0,1.42,0),'Lumbar')
bone('Head',(0,1.51,0),(0,1.735,0),'Spine')
bone('Ponytail',(0,1.73,.092),(0,1.77,.27),'Head')
for s,L in [(-1,'L'),(1,'R')]:
    bone('Hem'+L,(s*.11,1.035,0),(s*.11,.68,0),'Pelvis')
    bone('Thigh'+L,(s*.091,.945,0),(s*.091,.5,0),'Pelvis')
    bone('Calf'+L,(s*.091,.5,0),(s*.091,.08,0),'Thigh'+L)
    bone('Foot'+L,(s*.091,.08,0),(s*.091,.04,-.18),'Calf'+L)
    bone('Arm'+L,(s*.203,1.421,0),(s*.203,1.113,0),'Spine')
    bone('Forearm'+L,(s*.203,1.113,0),(s*.203,.857,0),'Arm'+L)
    bone('Hand'+L,(s*.203,.857,0),(s*.203,.71,0),'Forearm'+L)
    if study:
        # Same downward local axes as the hands, so curls can be mirrored.
        for j in range(5):
            x=s*(.185 if j==4 else .203)
            z=-.043 if j==4 else -.032+j*.021
            y=.824 if j==4 else .785
            key='Digit'+L+str(j)
            bone(key,(x,y,z),(x,y-.037,z),'Hand'+L)
            bone(key+'Tip',(x,y-.037,z),(x,y-.078,z),key)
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
    if study:
        if name in ('Loose temple strand','Fringe','Flyaway','Coiled lock','Falling lock','Topknot','Cheek fold','Brow','Brow arch','Eye','Upper lid','Lower lid','Iris','Eye glint','Nose bridge','Face wrap','Knee shell'):
            return
        # Shift volume away from the waist, keep the upper arms full.
        if name.startswith(('Fitted undershirt','Sleeve ','Pleated trousers')):
            rows=[[(x,y+.005*sin(x*48+y*45+z*15),z+.004*sin(55*y+x*27)) for x,y,z in row] for row in rows]
        if name.startswith(('Paired lacing','Stud','Plate lip','Bound edge','Calf strap','Strap edge','Brow rim','Sash braid','Wrist binding','Puttee','Braid','Charm cap')):
            sub=0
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
    if study and name.startswith(('Collar','Lacing','Piping','Guard seam','Hair filament','Stitch','Welt','Glove finger','Split sole','Calf strap','Clasp')):
        sub=0
    if sub:
        mod=obj.modifiers.new('Tailoring','SUBSURF');mod.levels=mod.render_levels=sub
    obj.modifiers.new('Pose','ARMATURE').object=actor
    return obj

def form(name,material,b,x,profile,fold=0,tilt=0,n=24,sub=1):
    rows=[]
    for j,(y,w,d,*offset) in enumerate(profile):
        if hero and name.startswith('Pleated trousers') and .53<y<.81:
            w*=1.15
            d*=1.12
        if hero and name.startswith('Fitted undershirt') and 1.08<y<1.29:
            w*=1.17
            d*=1.16
            fold=.045
        z=offset[0] if offset else 0
        row=[]
        for i in range(n):
            a=i*2*pi/n
            r=1+fold*(sin(7*a+4*y)+.45*cos(11*a-y*8))
            peak=max(0,-cos(a))**18 if hero and name=='Face wrap' else 0
            row.append((x+w*r*sin(a),y+tilt*sin(a+.28*j)+fold*.13*sin(a*3+j)+peak*.009/(j+1),z+d*r*cos(a)-.004*peak))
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

def core(v):
    if v[1] < 1.13:return blend('Lumbar','Pelvis',1.05,.08)(v)
    return blend('Spine','Lumbar',1.24,.11)(v)
form('Wrap tunic',linen,core,0,[
 (1.535,.052,.057),(1.51,.095,.08),(1.454,.212,.101),
 (1.414,.211,.13,-.008),(1.352,.197,.143,-.012),(1.297,.175,.124),(1.254,.158,.114),
 (1.208,.148,.104),(1.169,.145,.105),(1.15,.149,.109),
 (1.138,.148,.099),(1.121,.158,.108),(1.076,.139,.099),(1.01,.142,.104)],.022,n=40)
form('Under collar',ink,'Spine',0,[(1.6,.068,.068),(1.5,.074,.079),(1.436,.13,.09)])
for i in range(3):
    y=1.11-i*.034
    form('Obi',leather if i==1 else sash,core,0,[(y+.023,.15,.11),(y+.021,.16,.12),(y-.016,.165,.12),(y-.025,.149,.108)],.009,.008*(-1)**i)
form('Trouser yoke',pants,'Pelvis',0,[(1.045,.146,.106),(.997,.161,.116),(.95,.174,.126),
    (.903,.162,.108),(.875,.132,.095),(.845,.077,.072),(.829,.019,.038),(.825,.001,.002)],.044,.005)
form('Jacket skirt',linen if robe else navy,'Pelvis',0,[(1.053,.155,.118),(.998,.174,.132),(.977,.182,.134),(.963,.175,.128)],.035,-.012)
form('Waist piping',edge,'Pelvis',0,[(1.051,.16,.119),(1.041,.171,.129),(1.031,.169,.127)],.01,.004)
for s in ([] if hero else [-1,1]):
    # Cloth binding follows the curve of the back and chest.
    strand('Crossed binding',edge,core,[(s*.129,1.477,.066,.014),(s*.102,1.413,.103,.018),(s*.04,1.342,.132,.017),(-s*.03,1.277,.121,.017),(-s*.1,1.21,.084,.017),(-s*.14,1.133,.05,.017)],10)

oval('Knot',sash,'Pelvis',.128,1.063,.081,.047,.041,.041)
for i in range(2):
    strand('Sash end',leather,'Pelvis',[(.134,1.06,.089,.021),(.16,.999,.103,.022),(.176+i*.034,.933,.087,.021),(.178+i*.04,.812+i*.058,.081,.013)])
for i in range(0 if hero else 3):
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
      (1.006,.053,.082),(.948,.091,.124),(.884,.099,.129,.012),
      (.811,.1,.119),(.734,.091,.11,-.013),(.665,.085,.099),(.645,.091,.11),(.62,.076,.092,-.014),
      (.599,.083,.096),(.568,.074,.084),(.543,.081,.079),
      (.511,.066,.068),(.476,.064,.066),(.453,.058,.055)],.064,.014,n=36)
    form('Knee wrap '+L,ink,lower,x,[(.537,.086,.099),(.526,.088,.101),(.483,.077,.085),(.451,.066,.069),(.434,.063,.067)],.012,.009)
    form('Knee edging '+L,edge,lower,x,[(.457,.067,.07),(.449,.069,.072),(.443,.065,.069)],.0,.008)
    form('Shin guard '+L,navy,lower,x,[(.592,.071,.071),(.522,.071,.077,-.007),
      (.488,.067,.073,-.006),(.447,.058,.06),(.39,.062,.074,.013),(.351,.061,.075,.018),
      (.302,.056,.066,.014),(.208,.04,.048,.009),(.113,.034,.044),(.055,.04,.042)])
    for j,(y,r,z) in enumerate([(.41,.065,.01),(.358,.066,.012),(.307,.06,.014),(.256,.054,.012),(.205,.047,.01),(.155,.042,.005),(.108,.041,0)]):
        form('Puttee '+L,navy if j%3 else leather,calf,x,[(y+.034,r,r*1.13,z),(y+.029,r+.004,r*1.13+.005,z),
             (y-.027,r-.001,r*1.13-.002,z),(y-.033,r-.005,r*1.13-.007,z)],.01,.012*(-1)**j,n=16)
    form('Tabi '+L,ink,foot,x,[(.128,.032,.039),(.092,.044,.062,-.006),(.066,.048,.086,-.024),
       (.05,.056,.125,-.062),(.038,.057,.141,-.076),(.016,.056,.142,-.076),(.009,.049,.134,-.076)])
    form('Sole '+L,navy,foot,x,[(.024,.055,.142,-.076),(.018,.058,.145,-.076),
         (.001,.056,.143,-.076),(0,.001,.001,-.076)],n=24)
    x=s*.203
    arm,fore,hand='Arm'+L,'Forearm'+L,'Hand'+L
    def upper(v):
        if v[1]>1.28:return blend('Spine',arm,1.442,.082)(v)
        if v[1]<.96:return blend(fore,hand,.86,.05)(v)
        return blend(arm,fore,1.113,.06)(v)
    form('Fitted undershirt '+L,ink,upper,x,[(1.407,.03,.045),(1.377,.058,.069),
      (1.292,.055,.065),(1.236,.062,.07,-.004),(1.182,.046,.056),
      (1.131,.047,.053,.007),(1.106,.04,.046,.009),(1.047,.05,.058),
      (.97,.039,.047),(.87,.027,.034),(.823,.024,.033)])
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
    if study:
        form('Fingerless glove',ink,hand,x,[(.872,.028,.034),(.85,.03,.034),(.82,.031,.046),(.789,.026,.047),(.773,.019,.04),(.771,.002,.035)],.012)
        for j in range(5):
            thumb=j==4
            z=-.043 if thumb else -.032+j*.021
            y=.824 if thumb else .785
            key='Digit'+L+str(j)
            length=[.081,.088,.083,.069,.07][j]
            def flex(v):
                if v[1]>y-.012:return blend(hand,key,y+.001,.013)(v)
                return blend(key,key+'Tip',y-.037,.011)(v)
            def digit(t,r):
                return (x-s*(.013+.031*t if thumb else .009*t*t),y-t*length,z+(-.013 if thumb else .002*(j-1))*t,r*(1.18 if thumb else 1))
            strand('Glove finger',ink,flex,[digit(-.18,.009),digit(0,.014),digit(.21,.013),digit(.3,.012),digit(.31,.011)])
            strand('Exposed finger',skin,flex,[digit(.2,.01),digit(.36,.01),digit(.47,.0105),digit(.55,.009),digit(.82,.009),digit(.96,.008),digit(1.02,.003),digit(1.02,.0003)])
        continue
    oval('Palm '+L,ink,hand,x,.813,0,.032,.061,.046)
    for j in range(4):
        z=-.031+j*.021
        tip=.746+abs(j-1)*.005 if hero or L=='R' else .722+abs(j-1)*.009
        strand('Finger '+L,navy,hand,[(x,.801,z,.012),(x+s*.007,.77,z,.012),(x-s*.022,tip,z,.01),(x-s*.052,tip+.022,z,.01),(x-s*.044,tip+.046,z,.007)])
    strand('Thumb '+L,ink,hand,[(x,.838,-.023,.019),(x-s*.025,.79,-.05,.018),(x-s*.037,.773,-.037,.013)])

form('Head',skin,'Head',0,[(1.765,.006,.008),(1.74,.078,.083),(1.699,.094,.108),
    (1.665,.088,.105,-.01),(1.647,.089,.102,-.008),(1.628,.091,.104,-.013),(1.604,.077,.09,-.02),(1.551,.05,.063,-.032),(1.54,.012,.018,-.055)])
form('Face wrap',ink,'Head',0,[(1.636,.079,.105,-.022),(1.624,.087,.118,-.024),
    (1.59,.081,.112,-.025),(1.548,.061,.086,-.034),(1.535,.023,.057,-.04)],.012)
for s in [-1,1]:
    oval('Ear',skin,'Head',s*.088,1.635,-.009,.014,.034,.018)
    oval('Eye',white,'Head',s*.035,1.65,-.108,.022,.008,.007)
    strand('Upper lid',hair,'Head',[(s*.014,1.649,-.112,.001),(s*.031,1.656,-.116,.0025),(s*.051,1.654,-.107,.002),(s*.059,1.657,-.1,.001)])
    strand('Cheek fold',navy,'Head',[(s*.006,1.627,-.143,.002),(s*.037,1.612,-.141,.003),(s*.07,1.603,-.102,.002),(s*.081,1.607,-.063,.001)])
    oval('Iris',iris,'Head',s*.035,1.65,-.114,.007,.007,.003)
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
for i in range(21):
    a=2*pi*i/21
    x,z=sin(a),cos(a)
    strand('Fringe',glint if i%4==1 else hair,'Head',[(0,1.744,.103,.022),(x*.061,1.78,z*.07,.026),
        (x*.1,1.717,z*.125,.025),(x*.101+.014,1.704,z*.125,.018),
        (x*.093+.037,1.575+.017*sin(i*4) if z>-.62 else 1.699+.01*sin(i*4),z*.135,.001)])
# Each coat half has its own swinging joint, pinned to the sash at its top.
# Sample a pleated surface around the hips with a vent front and back.
for side,L in [(-1,'L'),(1,'R')]:
    def hem(v):
        return blend('Pelvis','Hem'+L,.982,.046)(v)
    def cloth(u,v):
        a=.04+u*(2.92 if robe else 2.59)+v*(.102-(.12 if robe else .61)*u*u)
        fluting=.01*sin(23*a+v*2)*v+.004*sin(41*a)
        length=(.61 if robe else .355 if heavy else .31)+.113*cos(a)+.019*sin(4*a)
        if study:length=.397+.027*cos(a)
        elif hero:length*=1.11-.44*u*u+.08*side
        width=.171+.061*min(1,v*3)+v*(.082 if robe else .036)
        depth=.136+.049*min(1,v*4)+v*(.147 if robe else .064)
        return (side*sin(a)*(width+fluting),1.035-length*v,cos(a)*(depth+fluting)+v*v*.024)
    rows=[]
    for v in [0,.05,.18,.34,.58,.76,.94,1]:
        # Return on the inside to give the hem thickness.
        rim=[cloth(i/40,v) for i in range(41)]
        rows.append(rim+[(x*.969,y,z*.968) for x,y,z in reversed(rim)])
    surface('Split riding coat '+L,linen if robe else navy,rows,hem)
    for k,material in [(1,gold if heavy else pale),(.957,cord)]:
        strand('Woven hem '+L,material,hem,[(*cloth(i/40,k),.0045) for i in range(41)],5)
    for u in [.01,.08,.91,.99]:
        strand('Vertical braid '+L,gold if heavy else silk,hem,[(*cloth(u,i/10),.004) for i in range(11)],5)
    # Overlapping shoulder scales with inset borders, rigged to the upper arms.
    count=5 if heavy else 0
    for i in range(count):
        y=1.478-i*(.046 if heavy else .04)
        w=(.115 if heavy else .092)+.004*i
        x=side*(.205+.009*i)
        anchor=blend('Spine','Arm'+L,1.458,.064)
        form('Lacquered shoulder '+L,lacquer,anchor,x,[(y+.023,w*.36,w*.48),(y,w*.81,w*.93),
            (y-.031,w,w*1.14),(y-.045,w*1.03,w*1.15),(y-.05,w*.87,w)],.009,-side*.028)
        form('Gilt scale edge '+L,gold if i in (0,count-1) else cord,anchor,x,[(y-.035,w*1.02,w*1.15),
            (y-.041,w*1.045,w*1.17),(y-.047,w*1.01,w*1.13)],.006,-side*.028)
    for j in range(3):
        y=.386-j*.073
        strand('Greave ridge '+L,gold if j==0 else silk,'Calf'+L,[(side*.091,y,-.062,.003),
           (side*.126,y+.015,-.056,.005),(side*.152,y+.027,-.016,.003)])
    # Curved lapels and the harness are visible from either camera angle.
    if hero:continue
    if not heavy:
        # Asymmetric overlapping, flat bias-cut lapels.
        border=[]
        for j in range(18):
            t=j/17
            y=1.485-t*(.348 if side==1 else .213)
            x=side*(.115-t*(.243 if side==1 else .151))
            z=-.097-.069*sin(pi*t*(1 if side==1 else .64))+.017*(side<0)
            w=.031*(1-.23*t)
            border.append([(x-w,y,z+.008),(x-w,y,z-.004),(x,y,z-.006),(x+w,y,z-.004),(x+w,y,z+.008),(x,y,z+.013)])
        surface('Woven lapel '+L,silk, border,core)
        strand('Collar piping '+L,gold,core,[(*row[1],.0026) for row in border],5)
        for j in range(3):
            y=1.185+j*.04
            strand('Tunic gather '+L,navy,core,[(side*.15,y+.025,.013,.001),(side*.137,y+.014,-.062,.009),
               (side*.093,y,-.104,.007),(side*.04,y-.01,-.121,.0002)])
    strand('Braided harness '+L,leather,core,[(side*.14,1.478,.071,.02),(side*.109,1.409,.115,.022),
       (side*.043,1.35,.141,.021),(-side*.089,1.211,.101,.019),(-side*.139,1.117,.064,.016)])
    for j in range(4):
        oval('Harness stud',gold,core,side*(.129-.017*j),1.446-.025*j,.114+.011*j,.005,.005,.005)

if hero:
    for i in range(4):
        y=1.105-i*.024
        form('Indigo obi',navy if i%2 else silk,core,0,[(y+.016,.155,.12),(y+.011,.169,.129),(y-.012,.172,.132),(y-.018,.159,.122)],.011,.012*(-1)**i)
    for side in [-1,1]:
        oval('Belt knot',cord,'Pelvis',side*.037,1.071,.126,.043,.022,.019)
        strand('Trailing braid',cord,'Pelvis',[(side*.025,1.071,.14,.01),(side*.051,1.019,.152,.012),(side*.138,.985,.134,.009),(side*.184,.963,.091,.008)])

if heavy:
    # Cuirass follows the rib cage. Each lamella has a curved lower lip.
    for j in range(6):
        y=1.108+j*.058
        w=.161+j*.012
        d=.125+j*.006
        form('Lamellar shell',lacquer,core,0,[(y+.075,w*.97,d*.92),(y+.06,w,d),(y+.012,w*1.04,d*1.04),(y,w*1.02,d)],.01)
        form('Laced rim',gold if j in (0,5) else cord,core,0,[(y+.018,w*1.039,d*1.035),(y+.012,w*1.055,d*1.058),(y+.005,w*1.035,d*1.04)])
        for sign in [-1,1]:
            for k in [.33,.56]:
                oval('Brass rivet',gold,core,sign*k*w,y+.039,-d*(1-k*k)**.5-.003,.007,.007,.005)
    for j in range(4):
        y=1.665-.032*j
        w=.133+j*.011
        form('Neck lames',lacquer,'Head',0,[(y+.042,w*.91,w*.89,.06),(y+.015,w,w,.067),(y,w*1.02,w,.072)],.01)
    form('Helmet bowl',lacquer,'Head',0,[(1.86,.013,.014),(1.848,.064,.072),(1.811,.114,.128),(1.735,.133,.146),(1.68,.139,.156)],.021)
    for j in range(14):
        a=2*pi*j/14
        strand('Helmet ribs',gold if j%7==0 else silk,'Head',[(0,1.852,0,.006),(.108*sin(a),1.823,.119*cos(a),.006),(.137*sin(a),1.744,.153*cos(a),.005),(.141*sin(a),1.683,.157*cos(a),.004)])
    for side in [-1,1]:
        strand('Crescent crest',gold,'Head',[(0,1.701,-.164,.02),(side*.078,1.72,-.179,.027),(side*.155,1.794,-.175,.021),(side*.203,1.901,-.133,.012),(side*.197,1.985,-.084,.0003)])
    oval('Sun seal',gold,'Head',0,1.755,-.156,.044,.048,.011)

if robe:
    for j in range(29):
        a=j*2*pi/29
        oval('Prayer beads',gold if j%5==0 else leather,'Spine',.192*sin(a),1.397+.137*cos(a),.166*cos(a),.023,.023,.023)
    for side,L in [(-1,'L'),(1,'R')]:
        form('Bell sleeve '+L,linen,'Arm'+L,side*.203,[(1.405,.079,.09),(1.34,.088,.101),(1.252,.093,.115),(1.158,.116,.146),(1.147,.117,.152)],.051,.012)
        form('Sleeve brocade '+L,gold,'Arm'+L,side*.203,[(1.176,.116,.142),(1.161,.122,.154),(1.153,.12,.155)],.033,.012)

if profile=='Scout':
    form('Scout hood',ink,'Head',0,[(1.811,.006,.009),(1.799,.078,.112),(1.752,.132,.156),(1.692,.135,.159),(1.675,.115,.141)],.026)
    oval('Hood lining',navy,'Head',0,1.675,.076,.131,.144,.101)
    form('Hood binding',cord,'Head',0,[(1.702,.138,.163),(1.692,.139,.166),(1.683,.133,.156)],.014)
if hero:
    # Ren concept sheet. Thin folded surfaces keep the outline light at the joints.
    hide=mat('Chestnut','694837')
    trim=mat('Antique gold','c29a5a')
    graphite=mat('Blue steel','41465a')
    velvet=mat('Charcoal twill','242432')
    tarnish=mat('Oxide','806041')
    garnet=mat('Garnet','872f32')
    def patch(name,ma,b,f,n=12,m=5):
        rows=[]
        for j in range(m+1):
            row=[f(i/n,j/m) for i in range(n+1)]
            rows.append(row+[(x*.997,y-.001,z*.994) for x,y,z in reversed(row)])
        surface(name,ma,rows,b,0)
    def piping(name,ma,b,f,r=.002,n=14):
        strand(name,ma,b,[(*f(i/n),r) for i in range(n+1)],5)
    def jewel(x,y,z,r,ma=gold,b='Head'):
        oval('Stud',ma,b,x,y,z,r,r,r*.66)
    # A folded sash around the brow, with a convex inset plate.
    form('Head wrap',velvet,'Head',0,[(1.737,.108,.131),(1.724,.115,.141),
      (1.69,.116,.14),(1.669,.111,.136),(1.665,.097,.127)],.009,.003)
    def band(u,v):
        a=(u-.5)*1.38
        return (.116*sin(a),1.675+.047*v,-.146*cos(a))
    patch('Brow plate',tarnish,'Head',band,24)
    for j in (0,1):
        piping('Brow rim',trim,'Head',lambda u:band(u,j),.0023)
        for k in (.071,.929):jewel(*band(k,.16+.68*j),.003)
    for k in range(5):
        a=2*pi*k/5
        oval('Plum petal',gold,'Head',.011*sin(a),1.698+.011*cos(a),-.149,.0068,.007,.003)
    jewel(0,1.698,-.153,.004,ink)
    # Tied, swept hair and a few stray locks leave the eyes open.
    oval('Topknot',hair,'Ponytail',0,1.82,.094,.071,.057,.073)
    form('Hair cord',garnet,'Head',0,[(1.793,.057,.061,.089),(1.784,.062,.068,.091),(1.774,.057,.063,.086)],.02)
    for j in range(15):
        a=2*pi*j/15
        x,z=sin(a),cos(a)
        strand('Coiled lock',glint if j%4==1 else hair,'Ponytail',[(.042*x,1.783,.093+.052*z,.01),
           (.084*x,1.814,.094+.083*z,.016),(.056*x+.021*z,1.865,.092+.066*z,.013),
           (.018*x+.019*z,1.884+.008*z,.09+.021*z,.006),(-.057+.054*z,1.866+.034*x,.127+.048*z,.0005)])
    for s in [-1,1]:
        for j in range(3):
            strand('Falling lock',hair if j!=1 else glint,'Head',[(s*.023,1.76,-.078,.014),
              (s*(.059+.008*j),1.736,-.123,.017),(s*(.068+.01*j),1.694,-.128,.012),
              (s*(.069+.01*j),1.638,-.105,.009),(s*(.081+.017*j),1.587+j*.024,-.083,.003),
              (s*(.074+.023*j),1.545+j*.034,-.12,.0004)])
    for s in (-1,1):
        oval('Eye glint',white,'Head',s*.036,1.652,-.118,.0016,.0015,.001)
        strand('Lower lid',tarnish,'Head',[(s*.017,1.648,-.114,.0005),(s*.036,1.641,-.112,.0014),(s*.055,1.65,-.104,.0006)])
        strand('Brow arch',hair,'Head',[(s*.009,1.657,-.117,.002),(s*.033,1.666,-.118,.005),(s*.052,1.67,-.109,.004),(s*.067,1.668,-.098,.0004)])
        for i in range(4):
            strand('Flyaway',hair,'Ponytail',[(0,1.824,.081,.008),(s*.061,1.868,.099,.009),(s*(.076+.006*i),1.852+i*.008,.11+i*.005,.004),(s*(.083+.01*i),1.87-i*.014,.105+.014*i,.0003)])
    # Scarf layers slope toward a point under the chin.
    for j in range(4):
        def scarf(u,v):
            a=u*pi*2
            drop=(.075-j*.012)*max(0,-cos(a))**4
            r=.163-.014*j+.012*sin(v*pi)+.006*sin(a*4+j)
            return (r*sin(a),1.461+j*.026+.05*v-drop+.014*sin(a+j),r*cos(a)-.015)
        patch('Crimson cowl',garnet if j%2==0 else wine,'Spine',scarf,48,7)
        piping('Cowl fold',red,'Spine',lambda u:scarf(u,.93),.004,46)
    # Stitched leather X harness, tapered around the ribs.
    for sign in [-1,1]:
        for s in [-1,1]:
            def strap(u,v):
                x=s*(.139-.281*v)+(.027 if study else .041)*(u-.5)
                y=1.476-.314*v+s*.018*(u-.5)
                depth=.086+.063*sin(pi*v)+.009*sin(2*pi*v)-.034*v**5-.70*x*(u-.5)*.041
                if study:
                    y=1.476-.314*v-s*.021*(u-.5)
                    # Fit each side to the tunic cross section and tuck the ends in.
                    radius=.204-.052*v**2
                    curve=max(.04,1-(x/radius)**2)**.5
                    front=sign<0
                    depth=(.122+.033*sin(pi*v)+.02*sin(2*pi*v)-.015*v)*curve
                    depth+=.017 if front else .004
                    return (x,y,sign*(depth+.003*s))
                return (x,y,sign*(depth+(.021 if sign<0 else .004)+.004*s))
            patch('Chest strap',hide,core,strap,5,18)
            for i in (.05,.95):piping('Strap edge',ink,core,lambda v:strap(i,v),.002)
            for i in (.13,.33,.66,.86):jewel(*strap(.5,i),.005,trim,core)
        for k in (1,.75):
            def clasp(t):
                a=pi/2*int(t*4)
                return (.043*k*cos(a),1.331+.051*k*sin(a),sign*(.177 if sign<0 else .16))
            pts=[clasp(i/4) for i in range(5)]
            for i in range(4):
                strand('Diamond buckle',gold if k==1 else tarnish,core,[(*pts[i],.005),
                   (*tuple((a+b)/2 for a,b in zip(pts[i],pts[i+1])),.005),(*pts[i+1],.005)],6)
        jewel(0,1.331,sign*(.175 if sign<0 else .159),.019,trim,core)

    # Layered shoulder and skirt armor with contrasting lacquer, welt and ties.
    def tiles(label,b,fn,count,cols):
        for j in range(count):
            f=lambda u,v:fn(u,(j+v*1.08)/count)
            patch(label,graphite if j%2==0 else lacquer,b,f,16,4)
            piping('Plate lip',trim if j==count-1 else silk,b,lambda u:f(u,.98),.004)
            for u in cols:
                for off in (-.018,.018):
                    piping('Paired lacing',cord,b,lambda v:f(u+off,.19+.36*v),.003,3)
        for u in (.01,.99):piping('Bound edge',tarnish,b,lambda v:fn(u,v),.002)
    for s,L in [(-1,'L'),(1,'R')]:
        def shoulder(u,v):
            a=(u-.5)*2.54
            r=.101+.014*v+.005*cos(8*pi*v)
            return (s*(.207+r*cos(a)+.019*v),1.463-(.215 if study else .178)*v-.025*(1-cos(a)),.124*sin(a))
        anchor=blend('Spine','Arm'+L,1.44,.067)
        tiles('Shoulder lames',anchor,shoulder,5 if study else 4,[.14,.38,.62,.86])
        piping('Raised shoulder rim',gold,anchor,lambda u:shoulder(u,0),.009)
        def apron(u,v):
            a=.037+u*(2.72 if study else 2.53)-(.05 if study else .27)*v*u
            r=.207+.057*v+.006*cos(8*pi*v)
            return (s*r*sin(a),1.019-.224*v-.013*sin(pi*u),(.176+.077*v)*cos(a)+.015)
        tiles('Skirt lames','Hem'+L,apron,4,[.09,.3,.53,.77,.93])
        for j in range(6):
            def flap(u,v):
                a=.2+(j+.95*u)*.334
                return (s*(.246+.03*v)*sin(a),.829-.142*v,.22*cos(a)+.016)
            patch('Skirt guard',velvet if j%2 else lacquer,'Hem'+L,flap,6,4)
            piping('Skirt guard edge',garnet,'Hem'+L,lambda u:flap(u,1),.007,6)
        for j in range(3):
            y=.32-.067*j
            for sign in [-1,1]:
                def strap(u,v):
                    a=2*pi*u
                    r=.063-j*.007+.008*cos(a)**2
                    return (s*.091+r*sin(a),y+.042*sign*sin(a)+v*.015,.013+r*cos(a))
                patch('Calf strap',hide,'Calf'+L,strap,26,3)
        oval('Knee shell',graphite,'Calf'+L,s*.091,.498,-.087,.067,.053,.027)
        form('Bracer',graphite,'Forearm'+L,s*.203,[(1.071,.054,.063),(1.055,.059,.069),(.915,.043,.056),(.88,.041,.05)],.007)
        for j in range(3):
            y=1.032-.039*j
            r=.061-.004*j
            form('Bracer tie',hide,'Forearm'+L,s*.203,[(y+.012,r,r*1.19),(y,r+.003,r*1.22),(y-.012,r,r*1.19)],.001,.023*(-1)**j)
        for y in (.891,.907):
            form('Wrist clasp',trim,'Forearm'+L,s*.203,[(y+.007,.043,.05),(y,.046,.053),(y-.007,.043,.05)])
    def panel(u,v):
        return ((u-.5)*(.135+.042*v)-.013,1.025-.296*v+.014*cos(u*pi),-.159-.033*v-.007*cos(17*u))
    patch('Sash panel',velvet,'HemL',panel,18,8)
    for u in (.03,.97):piping('Sash braid',garnet,'HemL',lambda v:panel(u,v),.004)
    piping('Sash braid',garnet,'HemL',lambda u:panel(u,1),.005)
    for h in (0,.028):
        strand('Leather sling',hide,'Pelvis',[(-.136,1.099-h,-.058,.012),(-.188,1.093-h,-.067,.013),
            (-.245,1.06-h,-.054,.012),(-.228,1.001-h,-.033,.013),(-.155,1.015-h,-.018,.012)],8)
    if study:
        exec(compile((here/'study.py').read_text(),'study.py','exec'))
    # Soft pouch, belt loops and bronze charms.
    form('Satchel',hide,'Pelvis',.185,[(1.075,.045,.046),(1.045,.064,.058),(.939,.066,.056),(.924,.053,.051)],.018,n=12)
    form('Satchel flap',leather,'Pelvis',.187,[(1.08,.052,.057),(1.065,.07,.062),(1.012,.069,.063)],.009,n=12)
    jewel(.187,1.019,-.065,.009,gold,'Pelvis')
    for i,(x,z) in enumerate([(.111,-.129),(.156,-.102),(.104,.155),(.047,.167)]):
        y=.996-(i%2)*.034
        piping('Charm cord',hide,'Pelvis',lambda t:(x,t*1.068+(1-t)*y,z),.008,5)
        oval('Belt charm',tarnish if i%2==0 else lacquer,'Pelvis',x,y,z,.032,.035,.032)
        form('Charm cap',gold,'Pelvis',x,[(y+.041,.009,.009,z),(y+.034,.018,.018,z),(y+.027,.015,.015,z)])

# Keep named bones, weights and editable modifiers in the source file.
bpy.ops.object.select_all(action='DESELECT')
actor.select_set(True)
if study:
    # Save the review pose in the editable scene, keeping the same bind axes.
    for s,L in [(-1,'L'),(1,'R')]:
        for part,angle in [('Arm',.41),('Thigh',.086)]:
            joint=actor.pose.bones[part+L]
            joint.rotation_mode='XYZ'
            joint.rotation_euler.z=-s*angle
        actor.pose.bones['Hand'+L].rotation_mode='XYZ'
        actor.pose.bones['Hand'+L].rotation_euler.y=-s*.76
bpy.ops.wm.save_as_mainfile(filepath=str(here/(profile+'.blend')))
if study:
    for joint in actor.pose.bones:joint.rotation_euler=(0,0,0)
    bpy.context.view_layer.update()
# Apply subdivision only in the game copy. Batch by material on export.
for ob in list(scene.objects):
    if ob.type!='MESH':continue
    bpy.context.view_layer.objects.active=ob
    if 'Tailoring' in ob.modifiers:bpy.ops.object.modifier_apply(modifier='Tailoring')
    ob.select_set(True)
actor.select_set(False)
bpy.ops.object.join()
bpy.context.object.name=profile+' HD'
bpy.ops.export_scene.gltf(filepath=str(here.parents[1]/'src/village'/(profile.lower()+'.glb')),export_format='GLB',
    export_animations=False,export_yup=True,export_skins=True,export_texcoords=True)
