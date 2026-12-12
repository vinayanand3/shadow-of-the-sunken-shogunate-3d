"""Additional surfaces for the Ren3 profile, evaluated in build.py's modeling context."""
shadow=mat('Umber','743f30')
coal=mat('Soot','19151a')
steel=mat('Tempered','363746')
ash=mat('Hair stroke','493b39')
obi=mat('Obi weave','4b4358')
# Chin, bridge and cheek planes as a single fabric shell.
def mask(u,v):
    a=(u-.5)*3.94
    ridge=max(0,cos(a))**12
    return ((.095-.031*v*v)*sin(a),1.623-.079*v+.02*ridge*(1-v)+.022*v*sin(a)**2,
            -.014-(.107+.009*sin(pi*v))*cos(a)-.021*ridge*(1-v)-.006*v)
patch('Folded mask',velvet,'Head',mask,40,12)
piping('Mask binding',ink,'Head',lambda u:mask(u,0),.0025,32)
for s in [-1,1]:
    for j in range(2):
        def crease(t):
            x,y,z=mask(.5+s*(.026+.29*t),.28+.22*j-.20*t)
            return x,y,z-.0005
        strand('Cheek pleat',ink,'Head',[(*crease(i/8),.0012*sin(pi*i/8)+.0001) for i in range(9)],5)
    oval('Concha',shadow,'Head',s*.098,1.639,-.012,.006,.022,.011)
    piping('Helix',skin,'Head',lambda t:(s*.101,1.637+.026*cos(t*5.2),-.009+.014*sin(t*5.2)),.004,16)
    def eye(u,v):
        return (s*(.013+.048*u),1.646+.009*u+sin(pi*u)*(.016*v-.007),
                -.115+.014*u*u-.004*sin(pi*u)*sin(pi*v))
    patch('Almond eye',white,'Head',eye,20,5)
    oval('Chestnut iris',iris,'Head',s*.036,1.651,-.115,.0077,.0077,.003)
    oval('Pupil',coal,'Head',s*.036,1.651,-.117,.0045,.005,.002)
    jewel(s*.034,1.654,-.119,.0017,white)
    for v in [0,1]:
        strand('Lid',coal if v else shadow,'Head',[(*eye(i/10,v),.0006+(.0026 if v else .0008)*sin(pi*i/10)) for i in range(11)],6)
    strand('Swept brow',coal,'Head',[(s*.007,1.655,-.117,.001),(s*.02,1.659,-.116,.005),
        (s*.047,1.67,-.109,.006),(s*.058,1.67,-.104,.004),(s*.073,1.665,-.088,.0004)])
form('Nasal bridge',skin,'Head',0,[(1.668,.007,.004,-.11),(1.652,.01,.01,-.112),(1.633,.014,.021,-.118),(1.623,.015,.012,-.111)])
# Hair follows the skull, leaving the ear and headband visible in profile.
oval('Knot core',hair,'Ponytail',0,1.81,.111,.056,.054,.059)
for i in range(18):
    a=i*pi/9
    x,z=cos(a),sin(a)
    strand('Twisted lock',glint if i%6==0 else hair,'Ponytail',[
        (.033*x,1.777,.086+.033*z,.01),(.066*x,1.795,.11+.066*z,.015),
        (.048*x-.032*z,1.847+.009*sin(3*a),.114+.04*z+.032*x,.014),
        (.025*x-.028*z,1.867,.112+.028*x,.008),
        (.063*x,1.857+.021*z+.012*sin(4*a),.114+.068*z,.0002)])
    a=i*pi/9
    def lock(t):
        b=a+.44*t
        return (.094*sin(b)*(1-.61*t*t)+.011*sin(b)*sin(pi*t),1.701+.091*sin(1.66*t)+.009*cos(3*a)*sin(pi*t),
                .008+.12*cos(b)*(1-t*t)+.084*t)
    strand('Combed lock',hair,'Head',[(*lock(j/8),.005+.017*sin(pi*j/8)+.006*j/8) for j in range(9)])
    for shift in (-.08,.12):
        a+=shift
        def streak(t):
            x,y,z=lock(t)
            return x*1.09,y+.012*sin(t*pi*.8),z+.01*cos(a)*(1-t)
        strand('Hair filament',ash,'Head',[(*streak(j/10),.0013*sin(pi*j/10)+.0001) for j in range(11)],4)
for s in (-1,1):
    strand('Sideburn',hair,'Head',[(s*.075,1.716,-.062,.012),(s*.092,1.68,-.06,.013),(s*.087,1.62,-.048,.008),(s*.083,1.594,-.057,.0002)])
    strand('Loose lock',hair,'Head',[(s*.038,1.769,-.081,.01),(s*.079,1.744,-.122,.009),(s*.107,1.697,-.114,.005),(s*.111,1.664,-.106,.0003)])
    for i in range(3):
        strand('Temple curl',hair,'Head',[(s*.02,1.767,-.071,.012),(s*(.058+.006*i),1.746,-.11,.014),
            (s*(.075+.006*i),1.703,-.119,.01),(s*(.076+.007*i),1.657,-.098,.009),
            (s*(.079+.013*i),1.61,-.094,.006),(s*(.074+.018*i),1.56+.028*i,-.094,.0002)])
oval('Ribbon knot',velvet,'Head',0,1.69,.145,.029,.027,.023)
# Overlapping leather chest panels and collar.
for s,L in [(-1,'L'),(1,'R')]:
    def breast(u,v):
        a=.04+.99*u+.15*v
        return (s*(.225-.054*v)*sin(a),1.453-.222*v+.018*u,
            -(.124+.037*sin(v*pi)-.018*v)*cos(a)-.007)
    patch('Chest panel',steel,core,breast,22,12)
    piping('Welt',tarnish,core,lambda v:breast(.98,v),.0035)
    for i in range(3):jewel(*breast(.81,.21+i*.095),.005,trim,core)
    def cap(u,v):
        a=(u-.5)*2.87
        r=.036+.079*v
        return (s*(.202+r*cos(a)),1.497-.065*v-.048*(1-cos(a)),(.107+.017*v)*sin(a))
    anchor=blend('Spine','Arm'+L,1.44,.067)
    if s<0:
        patch('Raised pauldron',steel,anchor,cap,24,9)
        for v in [0,1]:piping('Piping',trim,anchor,lambda u:cap(u,v),.006,24)
        for i in range(5):
            a=i*2*pi/5
            jewel(*cap(.16+.022*sin(a),.73+.09*cos(a)),.0055,trim,anchor)
    # Flared guard over the back of each fingerless glove.
    def glove(u,v):
        a=(u-.5)*2.24
        return (s*(.203+.035*cos(a)),.864-.073*v+.009*(1-cos(a)),.048*sin(a))
    patch('Gauntlet',steel,'Hand'+L,glove)
    for v in (0,1):piping('Welt',trim,'Hand'+L,lambda u:glove(u,v),.003)
    for u in (.08,.92):piping('Welt',trim,'Hand'+L,lambda v:glove(u,v),.002)
    def knee(u,v):
        a=(u-.5)*2.36
        return (s*.091+(.084-.01*v)*sin(a),.557-.101*v-.013*abs(sin(a))*(1-2*v),
                -.013-(.093+.014*sin(pi*v))*cos(a))
    patch('Forged knee guard',steel,'Calf'+L,knee,18,6)
    for v in (0,1):piping('Welt',tarnish,'Calf'+L,lambda u:knee(u,v),.004)
    # Lower split plates extend past the silk coat.
    for j in range(6):
        def thigh_panel(u,v):
            a=.52+(j+.96*u)*.351
            return (s*(.243+.053*v)*sin(a),.836-.218*v+.013*cos(a),(.227+.052*v)*cos(a)+.012)
        patch('Thigh plate',steel if j%2 else graphite,'Hem'+L,thigh_panel,6,6)
        for t in (.35,.62,.93,1):
            piping('Guard seam',garnet if t==1 else ink,'Hem'+L,lambda u:thigh_panel(u,t),.006 if t==1 else .002,6)
    for i in range(2):
        strand('Tabi strap',hide,'Foot'+L,[(s*.091,.11,-.044,.007),(s*(.091+.047*(-1)**i),.063,-.09,.008),
           (s*(.091+.056*(-1)**i),.046,-.127,.007),(s*.091,.06,-.155,.005)])
    strand('Split sole',ink,'Foot'+L,[(s*.08,.012,-.218,.003),(s*.08,.044,-.212,.004),(s*.086,.063,-.158,.002)])
    def sash(u,v):
        return (s*(.012+.064*v+.05*(u-.5)),1.065-.197*v+.011*sin(pi*u),-.149-.051*v-.007*sin(7*u))
    patch('Sash tails',obi,'Pelvis',sash)
    for j in (0,1):
        piping('Waist cord',garnet,'Pelvis',lambda t:(s*.17*sin(t*pi/2),1.069+(.039-.08*j)*t,-.142*cos(t*pi/2)),.006)
oval('Obi knot',obi,'Pelvis',0,1.058,-.149,.034,.033,.029)

for s in [-1,1]:
    for j in range(4):
        strand('Crown wisp',hair,'Ponytail',[(s*.021,1.81,.084,.01),(s*.055,1.829,.1+.007*j,.009),(s*(.055+.006*j),1.845+.008*j,.11,.004),(s*(.048+.007*j),1.88-.012*j,.119,.0001)])
    for i in range(4):
        y=1.139+i*.021
        strand('Gathered waist',navy,core,[(s*.151,y,.006,.002),(s*.132,y+.013,-.064,.011),
            (s*.077,y-.018,-.113,.009),(s*.006,y-.021,-.117,.001)])
