import * as T from '/vendor/three/three.module.js';
import { OrbitControls } from '/vendor/three-addons/controls/OrbitControls.js';
const M=window.CurvedModel;
const blue=0x3678b8,green=0x239575,orange=0xd99139,purple=0x8c62a7,grey=0x8292a2;
export async function createCurvedView(host,initial,onPick){
    let renderer, fallback=false;
    try{renderer=new T.WebGLRenderer({antialias:true,alpha:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));}
    catch{const {SVGRenderer}=await import('/vendor/three-addons/renderers/SVGRenderer.js');renderer=new SVGRenderer();renderer.setQuality('high');fallback=true;}
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,5,-5,.01,5000),group=new T.Group();
    scene.add(group,new T.AmbientLight(0xffffff,1.7));const light=new T.DirectionalLight(0xffffff,2);light.position.set(4,8,6);scene.add(light);
    const overlay=document.createElement('div');overlay.className='curved-overlay';const drawing=document.createElementNS('http://www.w3.org/2000/svg','svg');drawing.classList.add('curved-annotation-layer');drawing.setAttribute('aria-hidden','true');host.replaceChildren(renderer.domElement,drawing,overlay);host.dataset.engine=fallback?'three-svg':'webgl';
    const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minZoom=.35;controls.maxZoom=6;
    let config=initial,labels=[],pickables=[],surfaceMeshes=[],markers=[],constructionLines=[],outlinePaths=[],center=new T.Vector3(),span=5,extent=5,disposed=false,frame=0;
    const vector=p=>new T.Vector3(...p),segments=fallback?24:64;
    function label(text,p){const el=document.createElement('span');el.textContent=text;overlay.append(el);labels.push({el,p:vector(p)});}
    function render(){if(disposed||!host.clientWidth||!host.clientHeight)return;renderer.render(scene,camera);if(fallback)renderer.domElement.style.backgroundColor='transparent';const w=host.clientWidth,h=host.clientHeight,occupied=[];for(const {el,p} of labels){const q=p.clone().project(camera);el.hidden=Math.abs(q.x)>.98||Math.abs(q.y)>.98||Math.abs(q.z)>1;if(el.hidden)continue;const x=(q.x+1)*w/2,y=(1-q.y)*h/2,a=el.offsetWidth||35,b=el.offsetHeight||18;const offsets=[[6,-b-6],[6,6],[-a-6,-b-6],[-a-6,6],[6,-2*b-8]];const [dx,dy]=offsets.find(([u,v])=>x+u>=2&&x+u+a<=w-2&&y+v>=2&&y+v+b<=h-2&&!occupied.some(o=>x+u<o.x+o.a&&x+u+a>o.x&&y+v<o.y+o.b&&y+v+b>o.y))||offsets[0];const left=Math.max(2,Math.min(w-a-2,x+dx)),top=Math.max(2,Math.min(h-b-2,y+dy));el.style.left=left+'px';el.style.top=top+'px';occupied.push({x:left,y:top,a,b});}
        drawing.setAttribute('viewBox',`0 0 ${w} ${h}`);
        const screen=p=>{const q=p.clone().project(camera);return [(q.x+1)*w/2,(1-q.y)*h/2,q.z];};
        drawing.replaceChildren();
        const polyline=(pts,color,dashed,width=1.5)=>{if(pts.some(p=>Math.abs(p[2])>1))return;const el=document.createElementNS('http://www.w3.org/2000/svg','polyline');el.setAttribute('points',pts.map(p=>p.slice(0,2).join(',')).join(' '));el.setAttribute('fill','none');el.setAttribute('stroke',color);el.setAttribute('stroke-width',width);el.setAttribute('stroke-linejoin','round');el.setAttribute('stroke-linecap','round');if(dashed)el.setAttribute('stroke-dasharray','4 4');drawing.append(el);};
        if(config.drawing&&!config.only){const wholeSphere=['sphere','sphere-lab'].includes(config.kind)&&!config.cap&&!config.explode&&(!config.part||config.part==='all')&&!config.cutaway;const direction=camera.position.clone().sub(controls.target);const a=Math.atan2(direction.z,direction.x);for(const item of outlinePaths){if(item.profile){if(wholeSphere)continue;for(const sign of [-1,1]){const b=a+sign*Math.PI/2;polyline(item.profile.map(([r,y])=>screen(vector([r*Math.cos(b),y,r*Math.sin(b)]))),item.color,false,1.6);}}else polyline(item.points.map(screen),item.color,item.rimAngle!==undefined?Math.cos(item.rimAngle-a)<0:item.dashed);}if(wholeSphere){const p=screen(new T.Vector3()),r=config.R*h*camera.zoom/(2*camera.top);const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');for(const [key,value] of Object.entries({cx:p[0],cy:p[1],r,fill:'none',stroke:'var(--curved-edge)','stroke-width':1.6}))circle.setAttribute(key,value);drawing.append(circle);}}
        for(const item of constructionLines){const pts=item.points.map(screen);if(pts.some(p=>Math.abs(p[2])>1))continue;const el=document.createElementNS('http://www.w3.org/2000/svg','polyline');el.setAttribute('points',pts.map(p=>p.slice(0,2).join(',')).join(' '));el.setAttribute('fill','none');el.setAttribute('stroke',item.color);el.setAttribute('stroke-width','2.5');el.setAttribute('stroke-linejoin','round');if(item.dashed)el.setAttribute('stroke-dasharray','6 4');drawing.append(el);}
        const taken=[];
        for(const {el,p} of markers){const [x,y,z]=screen(p);el.hidden=x<0||x>w||y<0||y>h||Math.abs(z)>1;if(el.hidden)continue;el.style.left=x+'px';el.style.top=y+'px';const tag=el.querySelector('.curved-point-name'),tw=tag?.offsetWidth||14;const offsets=[[9,-15],[9,5],[-tw-9,-15],[-tw-9,5],[9,-30],[-tw-9,-30],[9,20],[-tw-9,20]];const [dx,dy]=offsets.find(([u,v])=>!taken.some(o=>x+u<o.x+o.w&&x+u+tw>o.x&&y+v<o.y+18&&y+v+18>o.y))||offsets[0];if(tag){tag.style.left=dx+'px';tag.style.top=dy+'px';}taken.push({x:x+dx,y:y+dy,w:tw});}

    }
    function resize(){if(disposed||!host.clientWidth||!host.clientHeight)return;const w=host.clientWidth,h=host.clientHeight,aspect=w/h,half=span/Math.min(1,aspect);camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();renderer.setSize(w,h);renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';render();}
    function reset(mode='orbit'){camera.position.copy(center).add(vector(mode==='front'?[0,0,extent*3]:mode==='top'?[0,extent*3,.001]:[extent*1.35,extent*.65,extent*2.8]));camera.zoom=1;controls.target.copy(center);controls.update();fitCamera();resize();}

    function fitCamera(){
        camera.updateMatrixWorld(true);
        const box=new T.Box3().setFromObject(group);
        if(box.isEmpty())return;
        const inv=camera.matrixWorldInverse;
        let x=0,y=0;
        for(const a of [box.min.x,box.max.x])for(const b of [box.min.y,box.max.y])for(const d of [box.min.z,box.max.z]){const q=new T.Vector3(a,b,d).applyMatrix4(inv);x=Math.max(x,Math.abs(q.x));y=Math.max(y,Math.abs(q.y));}
        const aspect=(host.clientWidth||640)/(host.clientHeight||480);
        span=Math.max(1,Math.max(y,x/Math.max(.2,aspect))*1.19*Math.min(1,aspect));
    }
    function outline(points,dashed=false,color='var(--curved-edge)'){outlinePaths.push({points:points.map(vector),color,dashed});}
    function rim(r,y){if(r<1e-8)return;for(let i=0;i<72;i++){const a=2*Math.PI*i/72,b=2*Math.PI*(i+1)/72;outlinePaths.push({points:[[r*Math.cos(a),y,r*Math.sin(a)],[r*Math.cos(b),y,r*Math.sin(b)]].map(vector),rimAngle:(a+b)/2,color:'var(--curved-edge)'});}}
    function guideProfile(poly){
        // Draw only the circular rims and silhouette generators, not mesh triangle edges.
        const outer=poly.filter(([r])=>r>1e-8);if(!outer.length)return;
        const rings=[];for(let i=0;i<poly.length;i++){const [r,y]=poly[i];if(r<=1e-8)continue;const before=poly[i-1],after=poly[i+1];if(!before||!after||Math.abs(before[1]-y)<1e-8||Math.abs(after[1]-y)<1e-8)rings.push([r,y]);}
        for(const [r,y] of rings)rim(r,y);
        const silhouette=[...new Map(poly.map(([r,y])=>[y,Math.max(...poly.filter(q=>q[1]===y).map(q=>q[0]))])).entries()].sort((a,b)=>a[0]-b[0]).map(([y,r])=>[r,y]);outlinePaths.push({profile:silhouette,color:'var(--curved-edge)'});
        
    }
    controls.addEventListener('change',render);const observer=new ResizeObserver(resize);observer.observe(host);
    function clear(){for(const child of [...group.children]){child.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});group.remove(child);}labels=[];pickables=[];surfaceMeshes=[];markers=[];constructionLines=[];outlinePaths=[];overlay.replaceChildren();drawing.replaceChildren();}
    function line(points,color=grey,dashed=false){const geometry=new T.BufferGeometry().setFromPoints(points.map(vector));const mat=dashed?new T.LineDashedMaterial({color,dashSize:.15,gapSize:.12}):new T.LineBasicMaterial({color});const obj=new T.Line(geometry,mat);if(dashed)obj.computeLineDistances();group.add(obj);return obj;}
    function mesh(geo,color,opacity=1,id=null){const mat=new T.MeshLambertMaterial({color,side:T.DoubleSide,opacity,transparent:opacity<1,depthWrite:opacity>=1});const o=new T.Mesh(geo,mat);group.add(o);surfaceMeshes.push(o);if(id!==null){o.userData.id=id;pickables.push(o);}return o;}
    function polygon(points,color,opacity=1){const geo=new T.BufferGeometry();const data=[];for(let j=1;j<points.length-1;j++)data.push(...points[0],...points[j],...points[j+1]);geo.setAttribute('position',new T.Float32BufferAttribute(data,3));geo.computeVertexNormals();return mesh(geo,color,opacity);}
    function circle(r,y,color=green,inner=0,opacity=.7){if(r<1e-8)return;const geo=inner?new T.RingGeometry(inner,r,segments):new T.CircleGeometry(r,segments);const o=mesh(geo,color,opacity);o.rotation.x=-Math.PI/2;o.position.y=y;line(Array.from({length:segments+1},(_,i)=>[r*Math.cos(2*Math.PI*i/segments),y,r*Math.sin(2*Math.PI*i/segments)]),color);if(inner)line(Array.from({length:segments+1},(_,i)=>[inner*Math.cos(2*Math.PI*i/segments),y,inner*Math.sin(2*Math.PI*i/segments)]),color);}
    function profile(poly,color=blue,opacity=.92,id=null,cut=config.cutaway){
        const phi=cut?Math.PI*.4:0,length=cut?Math.PI*1.6:2*Math.PI;
        if(config.drawing&&!cut)guideProfile(poly);
        if(config.drawing&&!cut)opacity=Math.min(opacity,.045);
        const points=poly.map(([r,y])=>new T.Vector2(r,y));const o=mesh(new T.LatheGeometry(points,segments,phi,length),color,opacity,id);
        if(cut){const triangles=T.ShapeUtils.triangulateShape(points.map(p=>p.clone()),[]);for(const a of [phi,phi+length]){const data=[];for(const t of triangles)for(const i of t)data.push(points[i].x*Math.sin(a),points[i].y,points[i].x*Math.cos(a));const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.computeVertexNormals();mesh(g,color===blue?0x93bad8:color,opacity,id);}}
        return o;
    }
    const sphereProfile=(R,lo=-R,hi=R,shift=0)=>[[0,lo+shift],...Array.from({length:(fallback?15:32)+1},(_,i)=>{const y=lo+(hi-lo)*i/(fallback?15:32);return [Math.sqrt(Math.max(0,R*R-y*y)),y+shift];}),[0,hi+shift]];
    function shellProfile(r,R,lo,hi,shape,shift=0){
        const outer=shape==='lower'?sphereProfile(R,-R,0,lo+shift).slice(1,-1):shape==='upper'?sphereProfile(R,0,R,hi+shift).slice(1,-1):[[R,lo+shift],[R,hi+shift]];
        if(r===R)return [[0,outer[0][1]],...outer,[0,outer.at(-1)[1]]];
        const inner=shape==='lower'?sphereProfile(r,-r,0,lo+shift).slice(1,-1):shape==='upper'?sphereProfile(r,0,r,hi+shift).slice(1,-1):[[r,lo+shift],[r,hi+shift]];
        return [...outer,...inner.reverse(),outer[0]];
    }
    function axis(y0,y1){line([[0,y0,0],[0,y1,0]],grey,true);}
    function dims(r,h,y=-h/2){line([[0,y,0],[r,y,0]],orange);line([[r*1.12,y,0],[r*1.12,y+h,0]],grey);line([[r*1.04,y,0],[r*1.2,y,0]],grey);line([[r*1.04,y+h,0],[r*1.2,y+h,0]],grey);label('r = '+fmt(r),[r/2,y,0]);label('h = '+fmt(h),[r*1.12,y+h/2,0]);}
    const fmt=n=>Number(n.toFixed(3)).toString();
    function develop(l,r,p){
        const data=[],n=segments,point=u=>M.developmentPoint(l,r,p,l,u);for(let i=0;i<n;i++)data.push(0,0,0,...point(i/n),...point((i+1)/n));
        const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.computeVertexNormals();mesh(g,blue,.92);line(Array.from({length:n+1},(_,i)=>point(i/n)),orange);line([[0,0,0],point(0)],green);line([[0,0,0],point(1)],green);label('generator '+fmt(l),point(0));label('rim / sector arc',point(.5));
    }
    function developCylinder(r,h,p){const q=1-p,n=segments;const pt=(u,y)=>{const a=2*Math.PI*(u-.5);return q<1e-5?[r*a,y,0]:[r*Math.sin(q*a)/q,y,r*(1-Math.cos(q*a))/q-r*q];};const data=[];for(let i=0;i<n;i++){const a=pt(i/n,-h/2),b=pt((i+1)/n,-h/2),c=pt((i+1)/n,h/2),d=pt(i/n,h/2);data.push(...a,...b,...c,...a,...c,...d);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data,3));g.computeVertexNormals();mesh(g,blue,.93);for(const y of [-h/2,h/2])line(Array.from({length:n+1},(_,i)=>pt(i/n,y)),orange);for(const u of [0,1])line([pt(u,-h/2),pt(u,h/2)],green);label('circumference / width = '+fmt(2*Math.PI*r),pt(.5,h/2));}
    function rebuild(next,fit=false){const previousSpan=span;config=next;clear();const c=config,op=c.transparent?.18:.94;let bounds=[-5,5,-5,5];
        if(c.kind==='cylinder-net'){developCylinder(c.r,c.h,c.progress||0);const q=1-(c.progress||0),width=q<1e-5?Math.PI*c.r: q>=.5?c.r/q:c.r*Math.sin(q*Math.PI)/q;bounds=[-width,width,-c.h/2,c.h/2];}
        else if(c.kind==='net-lab'){if(c.target||!c.l){const r=6,h=8;profile([[0,h/2],[r,-h/2],[0,-h/2]],blue,.40,null,false);polygon([[0,h/2,0],[-r,-h/2,0],[r,-h/2,0]],green,c.drawing?.07:.15);if(c.drawing)constructionLines.push({points:[[0,h/2,0],[-r,-h/2,0],[r,-h/2,0],[0,h/2,0]].map(vector),color:'#23836b'});axis(-h/2,h/2);if(!c.given)dims(r,h,-h/2);label('Target cone',[0,h/2,0]);bounds=[-r,r,-h/2,h/2];}else if(c.l&&c.r&&c.r<c.l){develop(c.l,c.r,c.progress||0);const dev=M.coneDevelopment(c.l,c.r,c.progress||0);bounds=[-dev.radius,dev.radius,0,dev.height];}else bounds=[-5,5,-5,5];}
        else if(c.kind==='cylinder'||c.kind==='cone'||c.kind==='frustum'||c.kind==='tube'||c.kind==='stack'){
            const R=c.R||c.r,h=c.h,lo=-h/2,hi=h/2,rr=c.kind==='cone'?0:c.kind==='frustum'?c.r:R;bounds=[-R,R,lo,hi+(c.ch||0)];
            if(!c.only){if(c.kind==='cone')profile([[0,hi],[R,lo],[0,lo]],blue,op);else if(c.kind==='tube')profile([[R,lo],[R,hi],[c.r,hi],[c.r,lo],[R,lo]],blue,op);else if(c.kind==='stack'){profile([[0,lo],[R,lo],[R,hi],[0,hi]],blue,op,'cylinder');profile([[0,hi+c.ch],[R,hi],[0,hi]],orange,op,'cone');}else profile([[0,lo],[R,lo],[rr,hi],[0,hi]],blue,c.liquid!==undefined?.24:op);}
            if(c.section==='axial'||c.section==='chord'){const off=c.section==='chord'?c.offset:0,width=Math.sqrt(R*R-off*off);const upper=Math.sqrt(Math.max(0,rr*rr-off*off)),points=c.kind==='cone'?[[-width,lo,off],[width,lo,off],[0,hi,off]]:[[-width,lo,off],[width,lo,off],[upper,hi,off],[-upper,hi,off]];polygon(points,green,c.drawing?.07:.35);line([...points,points[0]],green);if(c.drawing)constructionLines.push({points:[...points,points[0]].map(vector),color:'#23836b',dashed:false});if(c.labels!==false&&!c.construction?.enabled)label('Section',[width,hi,off]);}
            if(c.cut!==undefined&&typeof c.cut==='number'&&c.kind==='cone'){const y=hi-c.cut;circle(R*c.cut/h,y);line([[0,hi,0],[0,y,0],[R*c.cut/h,y,0]],orange);label('parallel section',[R*c.cut/h,y,0]);}
            if(c.liquid!==undefined)profile([[0,lo],[R*.995,lo],[R*.995,lo+c.liquid],[0,lo+c.liquid]],green,.56,null,false);
            axis(lo-.4,hi+(c.ch||0)+.4);if(c.labels!==false&&!c.given)dims(R,h,lo);
        }else if(c.kind==='sphere'||c.kind==='sphere-lab'){
            const R=c.R,lo=c.lower??-R,hi=c.z??R;bounds=[-R,R,-R,R];
            if(!c.only){if(c.explode&&lo>-R&&hi<R){profile(sphereProfile(R,-R,lo,-R*.24),blue,op,'lower');profile(sphereProfile(R,lo,hi),green,op,'middle');profile(sphereProfile(R,hi,R,R*.24),orange,op,'upper');bounds[2]-=R*.24;bounds[3]+=R*.24;}else if(c.part==='upper'||c.cap)profile(sphereProfile(R,hi,R),blue,op,'upper');else if(c.part==='middle')profile(sphereProfile(R,lo,hi),blue,op,'middle');else if(c.part==='lower')profile(sphereProfile(R,-R,lo),blue,op,'lower');else profile(sphereProfile(R),blue,c.transparent||!c.cutaway?.28:op,'sphere');}
            if(!c.explode){for(const z of [lo,hi])if(Math.abs(z)<R){const r=M.section(R,z).r;circle(r,z,z===hi?green:orange,0,c.drawing?.10:.72);line([[0,0,0],[0,z,0],[r,z,0]],grey,true);label((z===hi?'Upper':'Lower')+' plane z = '+fmt(z),[r,z,0]);}axis(-R-.4,R+.4);line([[0,0,0],[R,0,0]],grey,true);if(c.labels!==false)label('R = '+fmt(R),[R/2,0,0]);}
        }else if(c.kind==='tank'||c.kind==='tank-lab'){
            const r=c.r||3,R=r+(c.t||0),parts=c.parts||[],h=parts.filter(x=>x!=='cap').reduce((s,x)=>s+Number(x),0),gap=c.explode?R*.45:0;let y=-h/2, seen=0;bounds=[-R,R,-h/2-R-gap*parts.length/2,h/2+R+gap*parts.length/2];
            for(let i=0;i<parts.length;i++){const type=parts[i],shift=(i-(parts.length-1)/2)*gap,color=c.selected===i?orange:i%2?blue:green;let p;
                if(type==='cap'){const lower=seen===0;p=shellProfile(r,R,y,y,lower?'lower':'upper',shift);}
                else{const L=Number(type);p=shellProfile(r,R,y,y+L,'cylinder',shift);y+=L;seen++;}
                if(!c.isolate||c.selected<0||c.selected===i)profile(p,color,op,i);if(c.explode||c.selected===i)label(type==='cap'?'Hemisphere '+(i+1):'Cylinder '+type,[R*.8,p.reduce((s,x)=>s+x[1],0)/p.length,0]);}
            if(parts.length===0)label('Add a component to start',[0,0,0]);
            if(c.showSection&&h>0)circle(R,0,orange,r,.75);
        }else if(c.kind==='profile'){
            const h=c.h;let outer,inner;for(let j=0;j<=24;j++){const z=h*j/24,y=z-h/2;const o=c.profile==='root'?Math.sqrt(1+z):c.profile==='bore'?4:Math.sqrt(Math.max(0,4-z));const a=c.profile==='bore'?1+z:0;(outer||= []).push([o,y]);(inner||=[]).push([a,y]);}profile([...outer,...inner.reverse(),outer[0]],blue,op);bounds=[-4,4,-h/2,h/2];axis(-h/2,h/2);}
        if(c.given&&(c.kind!=='net-lab'||c.target)){const pointSet=M.landmarks(c.kind==='net-lab'?{kind:'cone',r:6,h:8,section:'axial'}:c);for(const g of c.given){if(!g.ids||g.ids.length!==2)continue;const a=pointSet[g.ids[0]]?.p,b=pointSet[g.ids[1]]?.p;if(!a||!b)continue;if(g.draw){constructionLines.push({points:[a,b].map(vector),color:'#9a671e',dashed:true});label(g.text,M.midpoint(a,b));}}}
        if(c.construction?.enabled){
            const work=c.construction;
            for(const obj of work.objects||[]){const pts=obj.points;if(obj.type==='section'||obj.type==='triangle'){polygon(pts,purple,c.drawing?.055:.24);constructionLines.push({points:[...pts,pts[0]].map(vector),color:'#8c62a7',dashed:false});}else if(obj.type==='angle'){constructionLines.push({points:pts.map(vector),color:'#d99139',dashed:false});const a=vector(pts[0]),b=vector(pts[1]),d=vector(pts[2]),u=a.clone().sub(b),v=d.clone().sub(b),radius=Math.min(u.length(),v.length())*.23;u.normalize();v.normalize();const theta=u.angleTo(v),w=v.clone().addScaledVector(u,-u.dot(v));if(w.length()>1e-8){w.normalize();constructionLines.push({points:Array.from({length:25},(_,i)=>b.clone().addScaledVector(u,radius*Math.cos(theta*i/24)).addScaledVector(w,radius*Math.sin(theta*i/24))),color:'#d99139'});}}else constructionLines.push({points:pts.map(vector),color:'#d99139',dashed:false});}
            for(const [id,{p,description}] of Object.entries(work.points)){const el=document.createElement('button');el.type='button';el.className='curved-landmark';const tag=document.createElement('span');tag.className='curved-point-name';tag.textContent=id;el.append(tag);el.title=description;el.setAttribute('aria-label',`Select point ${id}: ${description}`);el.setAttribute('aria-pressed',String(work.selected.includes(id)));el.addEventListener('click',()=>onPick?.('point:'+id));overlay.append(el);markers.push({el,p:vector(p)});}
        }
        const newCenter=new T.Vector3(0,(bounds[2]+bounds[3])/2,0);const shift=newCenter.clone().sub(center);camera.position.add(shift);controls.target.add(shift);center=newCenter;extent=Math.max(2,Math.abs(bounds[0]),Math.abs(bounds[1]),Math.abs(bounds[3]-bounds[2]));span=Math.max(2,Math.hypot(bounds[1]-bounds[0],bounds[3]-bounds[2])*.57);if(fit)reset();else{span=previousSpan;resize();}
    }
    let down;renderer.domElement.addEventListener('pointerdown',e=>down=[e.clientX,e.clientY]);renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5||!onPick)return;const b=renderer.domElement.getBoundingClientRect(),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);const targets=config.construction?.enabled&&config.construction.surfaceMode?surfaceMeshes:pickables;const hits=ray.intersectObjects(targets,false);if(hits.length){if(config.construction?.enabled&&config.construction.surfaceMode)onPick('surface',hits[0].point);else onPick(hits[0].object.userData.id,hits[0].point);}});
    rebuild(initial,true);
    return {update(c,fit=false){cancelAnimationFrame(frame);rebuild(c,fit);},reset,zoom(factor){camera.zoom=Math.max(controls.minZoom,Math.min(controls.maxZoom,camera.zoom*factor));camera.updateProjectionMatrix();render();},animate(c,to){cancelAnimationFrame(frame);const start=performance.now(),from=c.progress||0;function tick(now){const f=Math.min(1,(now-start)/1300),p=from+(to-from)*(f*f*(3-2*f));rebuild({...c,progress:p});fitCamera();resize();if(f<1)frame=requestAnimationFrame(tick);}frame=requestAnimationFrame(tick);},dispose(){disposed=true;cancelAnimationFrame(frame);observer.disconnect();controls.dispose();clear();renderer.dispose?.();renderer.forceContextLoss?.();}};
}
