"""Renderer-neutral keyframes for the six Axion visual explanations.
Coordinates are in a 1280 × 720 teaching canvas. Each keyframe has a reading
pause; matching object identifiers make changes in the diagram continuous.
"""
from dataclasses import dataclass
import math

W, H = 1280, 720
BG = '#101b2c'
INK, MUTED, GRID = '#f1f5f9', '#a9bcd2', '#34465d'
BLUE, MINT, GOLD, RED = '#77baff', '#72dbc2', '#ffc879', '#ff9292'
PANEL = '#1c2c42'

@dataclass
class Frame:
    title: str
    explanation: str
    formula: str
    takeaway: str
    objects: dict
    hold: float = 8.0

@dataclass
class Lesson:
    title: str
    frames: list


def line(points, color=INK, width=3, dash=False):
    return dict(kind='line', points=points, color=color, width=width, dash=dash)


def poly(points, fill=PANEL, color=BLUE, width=2):
    return dict(kind='polygon', points=points, fill=fill, color=color, width=width)


def ellipse(x, y, rx, ry, fill=BG, color=BLUE, width=3):
    return dict(kind='ellipse', box=(x-rx,y-ry,x+rx,y+ry), fill=fill, color=color, width=width)


def text(x,y,value,color=INK,size=24,math=False,max_width=400,align='center'):
    return dict(kind='math' if math else 'text', xy=(x,y), value=value, color=color, size=size, max_width=max_width, align=align)


def rect(x,y,w,h,fill=PANEL,color=BLUE):
    return poly([(x,y),(x+w,y),(x+w,y+h),(x,y+h)],fill,color)


def arrow(a,b,color=GOLD):
    dx,dy=b[0]-a[0],b[1]-a[1]; length=math.hypot(dx,dy)
    if length < 1: return line([a,b],color)
    ux,uy=dx/length,dy/length
    return line([a,b,(b[0]-13*ux+7*uy,b[1]-13*uy-7*ux),b,(b[0]-13*ux-7*uy,b[1]-13*uy+7*ux)],color,3)


def graph(xmin,xmax,ymin,ymax,xticks,yticks):
    left,right,top,bottom=100,700,175,565
    def p(x,y): return (left+(x-xmin)/(xmax-xmin)*(right-left),bottom-(y-ymin)/(ymax-ymin)*(bottom-top))
    o={}
    for x in xticks:
        a,b=p(x,ymin),p(x,ymax); o[f'gx{x}']=line([a,b],GRID,1);o[f'xt{x}']=text(a[0],bottom+20,str(x),MUTED,18)
    for y in yticks:
        a,b=p(xmin,y),p(xmax,y);o[f'gy{y}']=line([a,b],GRID,1);o[f'yt{y}']=text(left-24,a[1],str(y),MUTED,18)
    o['xaxis']=line([p(xmin,ymin),p(xmax,ymin)],MUTED,2);o['yaxis']=line([p(xmin,ymin),p(xmin,ymax)],MUTED,2)
    o['xlabel']=text(right+18,bottom+20,'x',MUTED,22);o['ylabel']=text(left-12,top-20,'y',MUTED,22)
    return p,o


def curve(p,f,a,b,color=BLUE,n=100):
    return line([p(a+(b-a)*i/n,f(a+(b-a)*i/n)) for i in range(n+1)],color,4)


def square_objects(stage):
    # Use a positive x to illustrate the areas; the identity itself holds for all real x.
    x,y,s,t=190,192,240,120
    o={'original':rect(x,y,s,s,'#224d72',BLUE),'base':text(x+s/2,y+s/2,r'x^2',BLUE,42,True)}
    if stage==0:
        o.update({'strip1':rect(x+s+28,y,t,s,'#235c55',MINT),'strip2':rect(x,y+s+28,s,t,'#235c55',MINT),'s1':text(x+s+88,y+s/2,r'3x',MINT,30,True),'s2':text(x+s/2,y+s+88,r'3x',MINT,30,True)})
    else:
        o.update({'strip1':rect(x+s,y,t,s,'#235c55',MINT),'strip2':rect(x,y+s,s,t,'#235c55',MINT),'s1':text(x+s+60,y+s/2,r'3x',MINT,30,True),'s2':text(x+s/2,y+s+60,r'3x',MINT,30,True)})
        o['corner']=rect(x+s,y+s,t,t, '#705230' if stage>=2 else BG,GOLD)
        o['cornerlabel']=text(x+s+60,y+s+60,r'9' if stage>=2 else '?',GOLD,40,True)
        o['size']=text(x+(s+t)/2,y-25,r'x+3',INK,30,True)
    if stage>=3:
        o['correction']=text(370,590,r'+9-9=0',GOLD,34,True)
    return o


def square():
    data=[
        ('Split the linear term','For positive x, the blue square has area x². Split 6x into two strips of area 3x. Keep the constant 5 separate.',r'x^2+6x+5','Halve 6 to obtain the width 3.'),
        ('Find the missing corner','Place the strips against adjacent sides. To make a larger square, the gap must have side length 3.',r'(x+3)^2=x^2+6x+\,?','A square must have equal side lengths.'),
        ('Complete the square','The missing corner has area 3 × 3 = 9. The new shape is a square of side x + 3.',r'x^2+6x+9=(x+3)^2','The added term is the square of half the linear coefficient.'),
        ('Keep the expression equal','Adding 9 alone would change the function. Add and subtract 9 together, so the net change is zero.',r'(x^2+6x+9)-9+5','Adding zero changes the form, not the value.'),
        ('Read the vertex','Group the square and combine the constants. The square is never negative and is zero at x = −3.',r'f(x)=(x+3)^2-4','The vertex is (−3, −4). The algebra holds for every real x.')]
    return Lesson('Completing the square',[Frame(*d,square_objects(i),9) for i,d in enumerate(data)])


def limit_objects(gap, point_y, jump=False):
    p,o=graph(0,4,0,7,[0,1,2,3,4],[0,1,2,3,4,5,6,7]);
    o['leftcurve']=curve(p,lambda x:x+2,0,2)
    o['rightcurve']=curve(p,lambda x:x+(3 if jump else 2),2,4)
    o['target']=line([p(2,0),p(2,7)],MUTED,2,True)
    o['hole']=ellipse(*p(2,4),8,8,BG,BLUE,3)
    if jump:o['hole2']=ellipse(*p(2,5),8,8,BG,BLUE,3)
    if point_y is not None:o['value']=ellipse(*p(2,point_y),7,7,GOLD,GOLD,2)
    for key,xx,yy,col in [('left',2-gap,4-gap,MINT),('right',2+gap,4+gap+(1 if jump else 0),GOLD)]:
        o[key]=ellipse(*p(xx,yy),8,8,col,col,2)
        o[key+'guide']=line([p(xx,yy),p(xx,0)],col,1,True)
    o['leftnote']=text(230,620,'From the left',MINT,22)
    o['rightnote']=text(565,620,'From the right',GOLD,22)
    return o


def limits():
    data=[('Approach, not substitute','The input moves toward 2 from both sides. Follow the two coloured points along the same line.',r'f(x)=x+2','Nearby inputs determine the limit.',1,4,False),('Compare both directions','The two output values approach 4. Neither moving point needs to arrive at x = 2.',r'\lim_{x\to2}f(x)=4','Both directions agree.',.15,4,False),('Change one point','Move only the value at x = 2 down to 1. No other point on either branch changes.',r'f(2)=1','The limit is still 4; the point value is 1.',.15,1,False),('Remove the point','The value at 2 can even be undefined. Nearby inputs still give the same limit.',r'\lim_{x\to2}f(x)=4','A hole does not automatically destroy a limit.',.12,None,False),('Compare a jump','Now change the right branch. The left-hand limit is 4, but the right-hand limit is 5.',r'4\ne5','The two-sided limit does not exist.',.12,None,True)]
    return Lesson('Limits and the value at a point',[Frame(t,e,f,k,limit_objects(g,v,j),9) for t,e,f,k,g,v,j in data])


def deriv_objects(h,tangent=False):
    p,o=graph(.5,3.2,0,11,[1,2,3],[0,2,4,6,8,10]);o['curve']=curve(p,lambda x:x*x,.5,3.2)
    a,b=2,2+h;m=4 if tangent else 4+h
    o['secant']=line([p(x,4+m*(x-2)) for x in [max(.5,2-4/m),min(3.2,2+7/m)]],MINT if tangent else GOLD,3,not tangent)
    o['A']=ellipse(*p(2,4),7,7,BLUE,BLUE);o['labelA']=text(p(2,4)[0]-19,p(2,4)[1]+24,'A',BLUE,22)
    if not tangent:
        o['B']=ellipse(*p(b,b*b),7,7,GOLD,GOLD);o['labelB']=text(p(b,b*b)[0]+20,p(b,b*b)[1]-20,'B',GOLD,22)
        o['delta']=line([p(2,4),p(b,4),p(b,b*b)],GOLD,2,True)
    o['rule']=text(390,623,r'f(x)=x^2\quad a=2',INK,30,True)
    return o


def derivative():
    data=[('Measure a secant','At A the input is 2. At B the input is 3. The rise is 9 − 4 and the run is 3 − 2.',r'm=\frac{9-4}{3-2}=5','A secant measures an average rate.',1,False),('Move B closer','Set h = 0.5, so B is at 2.5. The slope changes to 4.5, not 5.',r'm=\frac{6.25-4}{0.5}=4.5','The slope depends on the separation h.',.5,False),('Approach from the left','With h = −0.25, the run is negative. Divide the negative rise by the negative run.',r'm=\frac{3.0625-4}{-0.25}=3.75','Both sides must approach the same slope.',-.25,False),('Simplify before taking the limit','Expand (2 + h)² − 4 to get 4h + h². Factor out h and cancel it only when h is nonzero.',r'\frac{4h+h^2}{h}=4+h','The simplified rule holds for every h ≠ 0.',.15,False),('Take the limit','As h approaches zero, the slope approaches 4. The limiting line passes through A.',r"f'(2)=\lim_{h\to0}(4+h)=4",'The derivative is the limiting slope, not a secant with h = 0.',.04,True),('Write the tangent equation','A line with slope 4 through (2, 4) gives a local linear prediction.',r'y=4+4(x-2)','The tangent is a local approximation, not the entire curve.',.04,True)]
    return Lesson('From secant to derivative',[Frame(t,e,f,k,deriv_objects(h,z),9) for t,e,f,k,h,z in data])


def integral_objects(n, exact=False):
    p,o=graph(0,2,0,4.2,[0,.5,1,1.5,2],[0,1,2,3,4]);
    if exact:o['area']=poly([p(0,0)]+[p(2*i/100,(2*i/100)**2) for i in range(101)]+[p(2,0)],'#235c55',MINT,1)
    else:
        for i in range(n):
            a,b=2*i/n,2*(i+1)/n
            o[f'low{i}']=poly([p(a,0),p(b,0),p(b,a*a),p(a,a*a)],'#235c55',MINT,1)
            o[f'gap{i}']=poly([p(a,a*a),p(b,a*a),p(b,b*b),p(a,b*b)],'#705230',GOLD,1)
    o['curve']=curve(p,lambda x:x*x,0,2)
    o['legend1']=text(240,620,'Lower sum',MINT,22);o['legend2']=text(520,620,'Upper − lower',GOLD,22)
    if exact:o.pop('legend2');o['legend1']=text(400,620,'Exact area',MINT,24)
    return o


def integrals():
    data=[('Bracket the area','For the increasing function x² on [0, 2], left rectangles are below the curve and right rectangles cover it.',r'L_4\leq A\leq U_4','The green area underestimates; adding the gold strips overestimates.',4,False),('Refine the partition','Double the number of equal intervals. Each width is now 2/8. The uncertainty shrinks.',r'U_8-L_8=1','The true area remains between the two estimates.',8,False),('Explain why the gap shrinks','The difference telescopes: Δx times the last height minus the first. For x² this is 8/n.',r'U_n-L_n=\frac{2}{n}(4-0)=\frac{8}{n}','With n = 16, the gap is 0.5.',16,False),('Guarantee the accuracy','With 32 intervals the gap is 0.25. To make the gap less than 0.01, choose n greater than 800.',r'\frac{8}{n}<0.01\Rightarrow n>800','The bound is a guarantee, not a guess from a picture.',32,False),('Pass to the limit','The lower and upper sums converge to the same number. The exact integral can be evaluated using an antiderivative.',r'\int_0^2 x^2\,dx=\frac{8}{3}','The definite integral is the common limiting value.',32,True)]
    return Lesson('Riemann sums and guaranteed bounds',[Frame(t,e,f,k,integral_objects(n,ex),10) for t,e,f,k,n,ex in data])


def vector_objects(stage):
    u=(3,0,0);v=(1,2,0);w=(1,0,2) if stage<4 else (2,1,2)
    def add(*vs):return tuple(sum(q[i] for q in vs) for i in range(3))
    def p(q):x,y,z=q;return (250+80*x-62*y,535-20*x-27*y-78*z)
    O=(0,0,0); U=u; V=v; UV=add(u,v)
    o={'base':poly([p(q) for q in [O,U,UV,V]],'#224d72',BLUE,2),'u':arrow(p(O),p(U),BLUE),'v':arrow(p(O),p(V),MINT),'ul':text(*p((1.8,-.25,0)),r'\mathbf{u}',BLUE,25,True),'vl':text(*p((.1,1.3,0)),r'\mathbf{v}',MINT,25,True)}
    if stage>=1:
        o['normal']=arrow(p(O),p((0,0,2.5)),GOLD);o['nl']=text(p((0,0,2.5))[0]-35,p((0,0,2.5))[1]-8,r'\mathbf{n}',GOLD,26,True)
    if stage>=2:
        for key,face in [('left',[O,V,add(V,w),w]),('right',[U,UV,add(UV,w),add(U,w)]),('top',[w,add(U,w),add(UV,w),add(V,w)]),('front',[O,U,add(U,w),w])]:o[key]=poly([p(q) for q in face],'#284458',BLUE,2)
        o.pop('u'); o.pop('v'); o['u']=arrow(p(O),p(U),BLUE); o['v']=arrow(p(O),p(V),MINT); o['w']=arrow(p(O),p(w),MINT);o['wl']=text(p(w)[0]+30,p(w)[1]-10,r'\mathbf{w}',MINT,24,True)
        o['height']=line([p((w[0],w[1],0)),p(w)],GOLD,3,True)
        o['projection']=line([p(O),p((w[0],w[1],0))],GOLD,2,True)
        o['hlabel']=text(p((w[0],w[1],1))[0]+25,p((w[0],w[1],1))[1],r'h=2',GOLD,25,True)
    o['legend']=text(390,618,'Base vectors: (3, 0, 0) and (1, 2, 0)',MUTED,22,max_width=650)
    return o


def vectors():
    data=[('Build the base','Two nonparallel vectors form a parallelogram. Its area is the magnitude of their cross product.',r'\mathbf{u}\times\mathbf{v}=(0,0,6)','The base area is 6 square units.'),('Use the normal','The cross product is perpendicular to both base edges. Its magnitude is the base area; the arrow in the picture is scaled.',r'\|\mathbf{u}\times\mathbf{v}\|=6','The normal tells us which direction measures height.'),('Add a third edge','The third vector w = (1, 0, 2) is slanted. The perpendicular height is 2, not the length of w.',r'h=\frac{|\mathbf{n}\cdot\mathbf{w}|}{\|\mathbf{n}\|}=2','Only the perpendicular component contributes to volume.'),('Multiply area by height','The area and height formulas combine into the scalar triple product.',r'V=|(\mathbf{u}\times\mathbf{v})\cdot\mathbf{w}|=12','The absolute value removes the orientation sign.'),('Shear without changing volume','Change w to (2, 1, 2). The top face moves parallel to the base. The normal component remains 2.',r'(0,0,6)\cdot(2,1,2)=12','Same base and perpendicular height, same volume.')]
    return Lesson('Cross product and the volume of a solid',[Frame(*d,vector_objects(i),10) for i,d in enumerate(data)])


def sphere_objects(stage):
    cx,cy,R=395,369,185
    o={'sphere':ellipse(cx,cy,R,R,'#20384f',BLUE,3),'axis':line([(cx,cy-R-20),(cx,cy+R+20)],MUTED,2,True),'center':ellipse(cx,cy,5,5,INK,INK),'radius':line([(cx,cy),(cx+R,cy)],BLUE,3),'R':text(cx+R/2,cy+22,r'R',BLUE,25,True)}
    z=0 if stage==0 else 0.6*R; rr=math.sqrt(R*R-z*z)
    if stage in (1,2):
        o.update({'section':ellipse(cx,cy-z,rr,rr*.24,'#235c55',MINT,2),'height':line([(cx,cy),(cx,cy-z)],GOLD,3),'tri':line([(cx,cy),(cx+rr,cy-z),(cx,cy-z)],GOLD,2),'z':text(cx-22,cy-z/2,r'z',GOLD,24,True),'rr':text(cx+rr/2,cy-z-20,r'r(z)',MINT,24,True),'hyp':text(cx+rr/2+22,cy-z/2+18,r'R',BLUE,24,True),'right':line([(cx,cy-z+12),(cx+12,cy-z+12),(cx+12,cy-z)],INK,1)})
    if stage>=3:
        o.pop('radius');o.pop('R')
        for i in range(15):
            zz=-.93*R+1.86*R*i/14; rad=math.sqrt(R*R-zz*zz)
            o[f'slice{i}']=ellipse(cx,cy-zz,rad,rad*.20,'#234e53' if i==10 else '#20384f',MINT,2 if i==10 else 1)
        o['sliceText']=text(cx+220,cy-60,r'\Delta z',GOLD,26,True)
        o['sliceLine']=line([(cx+R+5,cy-76),(cx+R+5,cy-52)],GOLD,3)
    o['legend']=text(cx,620,'Axial profile and circular cross-sections',MUTED,22,max_width=650)
    return o


def sphere():
    data=[('Start with a sphere','Every point on the surface is at distance R from the centre. Cut perpendicular to a vertical axis through the centre.',r'x^2+y^2+z^2=R^2','Each interior horizontal section is a disk.'),('Find the section radius','At height z, the radius of the sphere, the vertical height and the section radius make a right triangle.',r'r(z)^2+z^2=R^2','The section radius changes with height.'),('Turn radius into area','The area of a circular section is π times its radius squared. Substitute the previous equation.',r'A(z)=\pi(R^2-z^2)','At the centre the area is πR²; at the poles it is zero.'),('Add thin slices','A thin slice has approximately the volume of a short cylinder: area times thickness. Add the slices from −R to R.',r'V=\int_{-R}^R\pi(R^2-z^2)\,dz','As the largest slice width approaches zero, the sum becomes exact.'),('Evaluate the integral','Integrate the polynomial. The expression is even, so we can integrate from 0 to R and double the result.',r'V=2\pi(R^3-R^3/3)=\frac{4}{3}\pi R^3','The volume formula follows from the geometry of the circular sections.')]
    return Lesson('Why a sphere has volume 4πR³/3',[Frame(*d,sphere_objects(i),10) for i,d in enumerate(data)])


LESSONS = {'square':square,'limits':limits,'derivative':derivative,'riemann':integrals,'vectors':vectors,'sphere':sphere}


def layout(lesson, index):
    f=lesson.frames[index]
    o={'panel':rect(770,142,460,448,PANEL,PANEL),'topline':line([(52,112),(1228,112)],GRID,2),
       'brand':text(52,30,'AXION  /  VISUAL EXPLANATION',MINT,18,align='left'),
       'title':text(52,72,lesson.title,INK,36,max_width=1120,align='left'),
       'step':text(798,172,f'{index+1:02d} / {len(lesson.frames):02d}',MINT,21,align='left'),
       'stage':dict(text(798,202,f.title,INK,28,max_width=410,align='left'),valign='top'),
       'body':dict(text(798,294,f.explanation,INK,23,max_width=400,align='left'),valign='top'),
       'formula':text(1000,535,f.formula,GOLD,36,True,405),
       'bottom':line([(52,648),(1228,648)],GRID,2),'summary':text(52,681,f.takeaway,MUTED,22,max_width=1170,align='left')}
    o.update(f.objects)
    return o
