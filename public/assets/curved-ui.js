(function(){
    const M=window.CurvedModel, NS='http://www.w3.org/2000/svg';
    const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
    const givenDimensions={
        axial:[['BC = 12 cm','B','C',true],['AC = 13 cm','A','C',false]],
        chord:[['Base radius = 5 cm'],['Section height = 7 cm','B','C',true],['OH = 3 cm','O','H',true]],
        capacity:[['Base radius = 4 cm','O','B',true],['Target depth = 10 cm','B','C',true],['Liquid volume = 96π cm³']],
        half:[['Base radius = 6 cm','O','B',true],['Height = 12 cm','O','T',true],['TK = 6 cm','T','K',true]],
        'cone-net':[['Base radius = 6 cm','O','B',true],['Height = 8 cm','O','T',true]],
        frustum:[['Lower radius = 8 cm','O','B',true],['Upper radius = 4 cm','P','C',true],['Height = 6 cm','O','P',true]],
        section:[['Sphere radius = 13 cm','O','E',true],['Distance to plane = 5 cm','O','U',true]],
        cap:[['Sphere radius = 10 cm'],['Cap height = 4 cm','U','N',true]],
        'sphere-cut':[['Sphere radius = 5 cm'],['Each section area = 16π cm²']],
        capsule:[['Radius = 4'],['Cylinder length = 6','O','P',true]],
        'cone-cylinder':[['Radius = 3','O','B',true],['Cylinder height = 5','O','P',true],['Cone height = 4','P','T',true]],
        pipe:[['Outer radius = 5 cm','O','B',true],['Inner radius = 3 cm','O','I',true],['Length = 8 cm','B','C',true]],
        cone:[['Base radius = 3','O','B',true],['Height = 9','O','T',true]],
        'cap-surface':[['Sphere radius = 5'],['Planes z = −2 and z = 2']]
    };
    const fmt=n=>Number(n.toFixed(4)).toString().replace(/-/g,'−');
    const svg=(tag,attrs={},text)=>{const e=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);if(text!==undefined)e.textContent=text;return e;};
    function button(label,fn,parent){const b=make('button',label,'secondary');b.type='button';b.addEventListener('click',fn);parent.append(b);return b;}
    function number(el){const raw=el?.value.trim();if(!raw)return NaN;try{const ast=window.AxionExpression.parse(raw,[]);const f=window.AxionExpression.compile(raw);const value=f(0);return Number.isFinite(value)?value:NaN;}catch{return NaN;}}
    function setField(el,value){el.value=String(value);el.dispatchEvent(new Event('input',{bubbles:true}));}
    function constructionWorkspace(root,form,cfg,toolbar,host,render,noteLines){
        const supported=['cylinder','cone','frustum','tube','stack','sphere','sphere-lab','tank','tank-lab','profile','net-lab'].includes(cfg.kind);
        if(!supported)return null;
        const shape=()=>cfg.kind==='net-lab'?{kind:'cone',r:6,h:8,section:'axial'}:cfg;
        const lesson=document.body.dataset.lesson||'curved',key=form?'axion-notebook-'+lesson+'-'+form.dataset.exercise+'-geometry':null;
        const store=window.AxionStorage||window.localStorage;
        const panel=make('div',undefined,'curved-construction'),tools=make('div',undefined,'curved-construction-tools'),instruction=make('p','','curved-construction-status'),pointsList=make('details',undefined,'curved-point-list');
        pointsList.append(make('summary','Point list (alternative to selecting in 3D)'));const chips=make('div',undefined,'curved-chips');pointsList.append(chips);
        const results=make('div',undefined,'curved-objects');const flat=make('div',undefined,'curved-flat-view');
        const workspace=make('div',undefined,'curved-workspace'),spatial=make('div',undefined,'curved-spatial'),planar=make('div',undefined,'curved-planar'),reference=make('div',undefined,'curved-reference');
        host.before(workspace);workspace.append(spatial,planar);spatial.append(make('strong','1. Spatial construction'),panel,host);planar.append(make('strong','2. Planar workspace'),reference,flat,results);panel.append(instruction,tools);spatial.append(pointsList);
        let history=[],enabled=!!form&&!['sphere-lab','tank-lab'].includes(cfg.kind),selected=[],extra={},objects=[],signature='',surfaceMode=false,activeId=null,restored=null;
        try{if(key)restored=JSON.parse(store.getItem(key)||'null');}catch{}
        const toggle=button('Construction',()=>{enabled=!enabled;surfaceMode=false;refresh();},toolbar);
        const actions={};function action(name,label,fn){actions[name]=button(label,fn,tools);return actions[name];}
        const snapshot=()=>history.push(JSON.stringify({extra,objects}));
        const save=()=>{if(key)try{store.setItem(key,JSON.stringify({signature,extra,objects}));}catch{}};
        function points(){const base=shape();return base?{...M.landmarks(base),...extra}:{};}
        function describe(obj){const p=points(),q=obj.ids.map(id=>p[id]?.p);if(q.some(x=>!x))throw Error('A construction point is no longer available.');const name=obj.ids.join('');
            if(obj.type==='segment')return {...obj,points:q,name,value:M.distance(...q),unit:'cm'};
            if(obj.type==='angle')return {...obj,points:q,name:'∠'+name,value:M.angle(...q),unit:'°'};
            if(obj.type==='triangle'){M.planeThrough(...q);const f=M.planarCoordinates(q);const area=Math.abs(f[1][0]*f[2][1]-f[1][1]*f[2][0])/2;return {...obj,points:q,name:'△'+name,value:area,unit:'cm²'};}
            const result=M.planeSection(shape(),...q);return {...obj,points:result.points,name:'Section '+name,value:result.area,unit:'cm²',approx:!result.exact};
        }
        function pick(id){if(!enabled||!points()[id]||cfg.kind==='net-lab'&&!cfg.target)return;surfaceMode=false;selected=selected.includes(id)?selected.filter(x=>x!==id):[...selected.slice(-2),id];refresh();}
        function newPoint(p,description){if(Object.keys(extra).length>=18){instruction.textContent='At most 18 added points. Clear construction to start again.';return;}let i=1;while(extra['M'+i])i++;const id='M'+i;snapshot();extra[id]={p,description};selected=[id];save();refresh();}
        function create(type){try{const obj={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),type,ids:[...selected]};describe(obj);if(objects.some(x=>x.type===type&&x.ids.join()===obj.ids.join()))throw Error('This construction is already present.');if(objects.length>=24)throw Error('At most 24 constructions. Remove an object first.');snapshot();objects.push(obj);selected=[];save();refresh();}catch(e){instruction.textContent=e.message;}}
        action('segment','Segment',()=>create('segment'));action('midpoint','Midpoint',()=>{const p=points();newPoint(M.midpoint(p[selected[0]].p,p[selected[1]].p),'Midpoint of '+selected.join(''));});action('angle','Angle',()=>create('angle'));action('triangle','Triangle',()=>create('triangle'));action('section','Section through 3 points',()=>create('section'));
        action('surface','Point on surface',()=>{surfaceMode=!surfaceMode;selected=[];refresh();});action('clearSelection','Deselect',()=>{selected=[];surfaceMode=false;refresh();});action('undo','Undo',()=>{if(!history.length)return;const old=JSON.parse(history.pop());extra=old.extra;objects=old.objects;selected=[];activeId=null;save();refresh();});action('clear','Clear drawing',()=>{snapshot();selected=[];extra={};objects=[];activeId=null;save();refresh();});
        function showFlat(obj){
            flat.replaceChildren();if(!obj)return;
            const all=points(),q=obj.points,origin=q[0];
            const subtract=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0),unit=a=>a.map(v=>v/Math.hypot(...a));
            const u=unit(subtract(q[1],origin)),n=M.planeThrough(q[0],q[1],q.find((p,i)=>i>1&&Math.hypot(...subtract(p,origin).map((v,j)=>v-dot(subtract(p,origin),u)*u[j]))>1e-7)).n;
            const v=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]],on=p=>Math.abs(dot(subtract(p,origin),n))<1e-7;
            const coord=p=>[dot(subtract(p,origin),u),dot(subtract(p,origin),v)],coords=q.map(coord),xs=coords.map(p=>p[0]),ys=coords.map(p=>p[1]),minX=Math.min(...xs),minY=Math.min(...ys),w=Math.max(...xs)-minX,h=Math.max(...ys)-minY,k=Math.min(240/Math.max(w,.1),230/Math.max(h,.1)),to=([x,y])=>[150+(x-minX-w/2)*k,150-(y-minY-h/2)*k],project=p=>to(coord(p));
            const s=svg('svg',{viewBox:'0 0 300 300',role:'group','aria-label':'True shape of '+obj.name});s.append(svg('polygon',{points:coords.map(q=>to(q).join(',')).join(' '),fill:'#8c62a7','fill-opacity':'.06',stroke:'#8c62a7','stroke-width':2}));
            for(const other of objects){if(other.id===obj.id)continue;try{const item=describe(other);if(!item.points.every(on))continue;const xy=item.points.map(project);if(item.type==='triangle'||item.type==='section')xy.push(xy[0]);s.append(svg('polyline',{points:xy.map(a=>a.join(',')).join(' '),fill:'none',stroke:'#b16e22','stroke-width':2}));const g=cfg.given?.find(g=>!g.draw&&g.ids?.length===2&&item.type==='segment'&&g.ids.every(id=>item.ids.includes(id)));if(g){const [x,y]=project(M.midpoint(item.points[0],item.points[1]));s.append(svg('text',{x:Math.max(55,Math.min(245,x)),y:y-10,'text-anchor':'middle','font-size':11,fill:'currentColor'},g.text));}}catch{}}
            for(const g of cfg.given||[]){if(!g.draw||g.ids.length!==2)continue;const a=all[g.ids[0]]?.p,b=all[g.ids[1]]?.p;if(!a||!b||!on(a)||!on(b))continue;const [x1,y1]=project(a),[x2,y2]=project(b);if([x1,y1,x2,y2].some(v=>v<5||v>295))continue;s.append(svg('line',{x1,y1,x2,y2,stroke:'#9a671e','stroke-width':1.6,'stroke-dasharray':'4 3'}));s.append(svg('text',{x:Math.max(55,Math.min(245,(x1+x2)/2)),y:(y1+y2)/2-10,'text-anchor':'middle','font-size':11,fill:'currentColor'},g.text));}
            for(const [id,point] of Object.entries(all)){if(!on(point.p))continue;const [x,y]=project(point.p);if(x<12||x>288||y<12||y>288)continue;const g=svg('g',{role:'button',tabindex:0,'aria-label':'Select extracted point '+id,'aria-pressed':String(selected.includes(id)),class:'curved-planar-point'});g.append(svg('circle',{cx:x,cy:y,r:11,fill:'transparent'}),svg('circle',{cx:x,cy:y,r:4,fill:selected.includes(id)?'#b16e22':'#2563eb',stroke:'white'}),svg('text',{x:x+7,y:y-6,fill:'currentColor','font-size':12},id));g.addEventListener('click',()=>pick(id));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(id);}});s.append(g);}
            const title=make('div',undefined,'curved-design-actions');title.append(make('strong','True shape · '+obj.name));button('Back to reference',()=>{activeId=null;refresh();},title);flat.append(title,s,make('p','True scale in the chosen plane. Select labelled points to continue constructing.','small'));
        }
        function showReference(base,p,shown,active){
            reference.replaceChildren();if(!active)return;
            let border=[],plane=0,title='Axial section',circleR=0;
            if(['cylinder','cone','frustum','tube','stack'].includes(base.kind)){
                const R=base.R||base.r,h=base.h,lo=-h/2,hi=h/2;plane=base.section==='chord'?base.offset:0;
                const b=Math.sqrt(Math.max(0,R*R-plane*plane)),t=base.kind==='cone'?0:base.kind==='frustum'?base.r:R;
                const upper=Math.sqrt(Math.max(0,t*t-plane*plane));
                border=base.kind==='cone'?[[-b,lo],[b,lo],[0,hi]]:[[-b,lo],[b,lo],[upper,hi],[-upper,hi]];
                if(base.kind==='stack')border=[[-b,lo],[b,lo],[b,hi],[0,hi+base.ch],[-b,hi]];
                if(plane)title='Parallel section';
            }else if(['sphere','sphere-lab'].includes(base.kind)){
                circleR=base.R;title='Meridian section';
                border=Array.from({length:73},(_,i)=>[circleR*Math.cos(i*Math.PI/36),circleR*Math.sin(i*Math.PI/36)]);
                if(base.cap)title='Original sphere and cap';
            }else {reference.append(make('p','Construct a triangle or section in the spatial view, then choose True shape to inspect it here.','small'));return;}
            if(!border.length)return;
            const xs=border.map(q=>q[0]),ys=border.map(q=>q[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
            const k=Math.min(220/Math.max(.1,Math.max(...xs)-Math.min(...xs)),260/Math.max(.1,Math.max(...ys)-Math.min(...ys)));
            const to=([x,y])=>[150+(x-cx)*k,160-(y-cy)*k],onPlane=q=>Math.abs(q[2]-plane)<1e-7;
            const s=svg('svg',{viewBox:'0 0 300 320',role:'group','aria-label':title+' with selectable points'});
            const edge=(a,b,color='currentColor',dash=false)=>{const [x1,y1]=to(a),[x2,y2]=to(b);return svg('line',{x1,y1,x2,y2,stroke:color,'stroke-width':1.7,...(dash?{'stroke-dasharray':'5 4'}:{})});};
            s.append(svg('polygon',{points:border.map(q=>to(q).join(',')).join(' '),fill:'#23836b','fill-opacity':'.06',stroke:'currentColor','stroke-width':1.6}));
            if(plane===0)s.append(edge([0,Math.min(...ys)],[0,Math.max(...ys)],'#8292a2',true));
            if(base.kind==='tube'){const a=to([-base.r,base.h/2]),b=to([base.r,-base.h/2]);s.append(svg('rect',{x:a[0],y:a[1],width:b[0]-a[0],height:b[1]-a[1],fill:'var(--subtle)'}));for(const x of [-base.r,base.r])s.append(edge([x,-base.h/2],[x,base.h/2],'currentColor'));s.append(edge([0,-base.h/2],[0,base.h/2],'#8292a2',true));}
            if(base.cap&&circleR){const angle=Math.asin(base.z/circleR);const cap=Array.from({length:49},(_,i)=>{const a=angle+(Math.PI-2*angle)*i/48;return to([circleR*Math.cos(a),circleR*Math.sin(a)]).join(',');});s.append(svg('polygon',{points:cap.join(' '),fill:'#23836b','fill-opacity':'.17',stroke:'#23836b','stroke-width':1.8}));}
            if(circleR)for(const z of [base.lower,base.z])if(Number.isFinite(z)&&Math.abs(z)<circleR){const r=Math.sqrt(circleR*circleR-z*z);s.append(edge([-r,z],[r,z],'#23836b'));}
            if(base.kind==='cone'&&Number.isFinite(base.cut)){const y=base.h/2-base.cut,r=base.r*base.cut/base.h;s.append(edge([-r,y],[r,y],'#23836b'));}
            for(const g of cfg.given||[]){if(!g.draw||!g.ids||g.ids.length!==2)continue;const a=p[g.ids[0]]?.p,b=p[g.ids[1]]?.p;if(!a||!b||!onPlane(a)||!onPlane(b))continue;s.append(edge(a,b,'#9a671e',true));const [x,y]=to([(a[0]+b[0])/2,(a[1]+b[1])/2]);const vertical=Math.abs(a[0]-b[0])<1e-8;const text=g.text.replace('Base radius','r').replace('Lower radius','R').replace('Upper radius','r').replace('Outer radius','R').replace('Inner radius','r').replace('Sphere radius','R').replace('Cylinder height','h').replace('Section height','h').replace('Height','h').replace('Target depth','h').replace('Distance to plane','d').replace('Cap height','h').replace('Cylinder length','L');s.append(svg('text',{x:Math.max(46,Math.min(254,x+(vertical?30:0))),y:y+(vertical?0:15),fill:'currentColor','font-size':11,'text-anchor':'middle'},text));}
            for(const obj of shown){if(!obj.points.every(onPlane))continue;const q=obj.points;for(let i=1;i<q.length;i++)s.append(edge(q[i-1],q[i],'#b16e22'));if(['triangle','section'].includes(obj.type))s.append(edge(q.at(-1),q[0],'#b16e22'));const given=cfg.given?.find(g=>g.ids?.length===2&&obj.type==='segment'&&g.ids.every(id=>obj.ids.includes(id))&&!g.draw);if(given){const [x,y]=to([(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2]);s.append(svg('text',{x:Math.max(60,Math.min(240,x+28)),y:y-8,'font-size':11,'text-anchor':'middle',fill:'currentColor'},given.text));}}
            const right=base.kind==='cone'?p.O?.p:base.kind==='cylinder'?p.B?.p:null;if(right&&onPlane(right)){const [x,y]=to(right),dx=base.kind==='cone'?10:-10;s.append(svg('path',{d:`M${x+dx} ${y}v-10h${-dx}`,stroke:'currentColor','stroke-width':1.2,fill:'none'}));}

            for(const [id,v] of Object.entries(p)){if(!onPlane(v.p))continue;const [x,y]=to(v.p),g=svg('g',{role:'button',tabindex:0,'aria-label':'Select planar point '+id,'aria-pressed':String(selected.includes(id)),class:'curved-planar-point'});g.append(svg('circle',{cx:x,cy:y,r:11,fill:'transparent'}),svg('circle',{cx:x,cy:y,r:4,fill:selected.includes(id)?'#b16e22':'#2563eb',stroke:'white','stroke-width':1}),svg('text',{x:x+7,y:y-7,'font-size':12,fill:'currentColor'},id));g.addEventListener('click',()=>pick(id));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(id);}});s.append(g);}
            reference.append(make('p',title+' · select points here or in 3D.','small'),s);
        }
        function sync(){
            const base=shape();const available=base?M.landmarks(base):{};const hasPoints=Object.keys(available).length>0&&!(cfg.kind==='net-lab'&&!cfg.target);
            // Changes in actual dimensions invalidate derived constructions, whereas camera and display options do not.
            const sig=base?JSON.stringify([base.kind,base.r,base.R,base.h,base.offset,base.cut,base.liquid,base.lower,base.z,base.parts,base.t,base.ch,base.profile]):'';
            if(sig!==signature){history=[];signature=sig;extra={};objects=[];selected=[];activeId=null;if(restored?.signature===sig){if(restored.extra&&typeof restored.extra==='object')extra=Object.fromEntries(Object.entries(restored.extra).filter(([id,v])=>/^M\d+$/.test(id)&&Array.isArray(v.p)&&v.p.length===3&&v.p.every(Number.isFinite)).slice(0,18));if(Array.isArray(restored.objects))objects=restored.objects.filter(o=>['segment','angle','triangle','section'].includes(o.type)&&Array.isArray(o.ids)&&o.ids.length===(o.type==='segment'?2:3)).slice(0,24);restored=null;}save();}
            const p=hasPoints?points():{};selected=selected.filter(id=>p[id]);const shown=[];if(hasPoints)for(const obj of objects){try{shown.push(describe(obj));}catch{}}
            const active=enabled&&hasPoints;cfg.construction={enabled:active,points:p,selected:[...selected],objects:shown,surfaceMode};toggle.setAttribute('aria-pressed',String(enabled));toggle.disabled=cfg.kind==='net-lab'&&!cfg.target;panel.hidden=!enabled||cfg.kind==='net-lab'&&!cfg.target;results.hidden=!active||!shown.length;flat.hidden=!active;
            const sectionOK=base&&['cylinder','cone','frustum','sphere','sphere-lab'].includes(base.kind)&&!base.cap;
            actions.undo.disabled=!history.length;actions.segment.disabled=selected.length!==2;actions.midpoint.disabled=selected.length!==2;actions.angle.disabled=selected.length!==3;actions.triangle.disabled=selected.length!==3;actions.section.disabled=selected.length!==3||!sectionOK;actions.section.hidden=!sectionOK;actions.surface.hidden=!base||!['cylinder','cone','frustum','sphere','tube','stack','profile'].includes(base.kind);actions.surface.setAttribute('aria-pressed',String(surfaceMode));actions.clearSelection.disabled=!selected.length&&!surfaceMode;actions.clear.disabled=!objects.length&&!Object.keys(extra).length;
            instruction.textContent=!hasPoints?'Show the assembled, whole body to use construction tools.':surfaceMode?'Click a visible part of the surface to add an approximate point. Orbit by dragging as usual.':selected.length?`Selected: ${selected.join(' → ')}. ${selected.length===2?'Construct a segment or midpoint.':selected.length===3?'Choose an angle (middle point is the vertex), triangle or section.':'Select another point.'}`:'Choose labelled points on the model. Select two for a segment or midpoint; three for an angle, triangle or section.';
            chips.replaceChildren();for(const [id,v] of Object.entries(p)){const b=button(id+' · '+v.description,()=>pick(id),chips);b.setAttribute('aria-pressed',String(selected.includes(id)));}
            results.replaceChildren();if(shown.length){results.append(make('strong','Your constructions'));for(const obj of shown){const row=make('div',undefined,'curved-object-row'),name=make('span',obj.name+' · '+({segment:'segment',angle:'angle',triangle:'triangle',section:'plane section'}[obj.type]));const measure=make('span','','curved-measure');row.append(name,measure);button('Measure',()=>{measure.textContent=`${obj.approx?'≈ ':''}${fmt(obj.value)} ${obj.unit}`;},row);if(['triangle','section'].includes(obj.type))button('True shape',()=>{activeId=obj.id;refresh();},row);if(form)button('To notebook',()=>noteLines([`${obj.type==='segment'?obj.ids.join(''):obj.type==='angle'?'angle'+obj.ids.join(''):'area'+obj.ids.join('')}=${fmt(obj.value)}`]),row);const del=button('Remove',()=>{snapshot();objects=objects.filter(o=>o.id!==obj.id);if(activeId===obj.id)activeId=null;save();refresh();},row);del.setAttribute('aria-label','Remove '+obj.name);results.append(row);}results.append(make('p','Measurements check your reasoning; calculated section areas of curved boundaries are approximate.','small'));}
            const activeObj=shown.find(o=>o.id===activeId);showFlat(activeObj);showReference(base,p,shown,active&&!activeObj);reference.hidden=!!activeObj;planar.hidden=!active;workspace.classList.toggle('has-planar',active);pointsList.hidden=!active;
        }
        function refresh(){render();}
        function handlePick(id,point){if(typeof id==='string'&&id.startsWith('point:')){pick(id.slice(6));return true;}if(id==='surface'&&surfaceMode&&point){newPoint(point.toArray(),'Approximate point on surface');surfaceMode=false;refresh();return true;}return false;}
        return {sync,handlePick};
    }
    function mount(root,source){
        const cfg={...source},kind=cfg.kind,form=root.closest('form'),lab=['net-lab','sphere-lab','tank-lab'].includes(kind),net=['net-lab','cylinder-net'].includes(kind);let view=null,loading=false,disposed=false,progress=0,construction=null;
        cfg.drawing=!net||kind==='net-lab';cfg.cutaway=false;const given=givenDimensions[form?.dataset.exercise];if(given)cfg.given=given.map(([text,a,b,draw])=>({text,ids:a&&b?[a,b]:[],draw}));
        const header=make('div',undefined,'curved-scene-header'),title=make('strong',net?'Surface development':kind==='sphere-lab'?'Section workspace':kind==='tank-lab'?'Assembly workspace':'Explore the geometry'),note=make('span','3D · drag to orbit, scroll to zoom','small');header.append(title,note);
        const design=make('div',undefined,'curved-design'),toolbar=make('div',undefined,'curved-toolbar'),host=make('div',undefined,'curved-render'),loadingText=make('p','3D model loads when visible.','small');host.append(loadingText);const info=make('div',undefined,'curved-info');root.append(header,design,toolbar,host,info);if(cfg.given){const givenBar=make('div',undefined,'curved-givens');givenBar.append(make('strong','Given'));for(const g of cfg.given)givenBar.append(make('span',g.text));header.after(givenBar);}
        const status=make('p','','curved-status');status.setAttribute('role','status');info.append(status);
        let activePart=-1,activePlane='upper',lastPartCheck=false;
        function render(fit=false){construction?.sync();if(view)view.update({...cfg},fit);}
        const toggle=(label,key)=>{const b=button(label,()=>{cfg[key]=!cfg[key];if(cfg[key]&&['drawing','cutaway','transparent'].includes(key)){for(const other of ['drawing','cutaway','transparent'])if(other!==key){cfg[other]=false;toolbar.querySelector(`[data-view-mode="${other}"]`)?.setAttribute('aria-pressed','false');}}b.setAttribute('aria-pressed',String(!!cfg[key]));render();},toolbar);b.dataset.viewMode=key;b.setAttribute('aria-pressed',String(!!cfg[key]));return b;};
        function pick(id,point){if(construction?.handlePick(id,point))return;if(kind==='tank-lab'&&Number.isInteger(id)){activePart=id;cfg.selected=id;render();showParts();}else if(kind==='sphere-lab'&&id==='sphere'){status.textContent='Use the axial diagram to position an exact horizontal cut; the 3D view is for inspecting the resulting sections.';}}
        async function init(){if(loading||view||disposed||!root.getClientRects().length)return;loading=true;try{const module=await import('/assets/curved-three.js');if(disposed)return;view=await module.createCurvedView(host,cfg,pick);if(disposed){view.dispose();return;}view.update({...cfg},true);}catch(e){host.replaceChildren(make('p','The 3D view could not load. Use the stated dimensions and the notebook to complete the task.','feedback bad'));console.error('Curved 3D:',e);}finally{loading=false;}}
        const observer=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){observer.disconnect();init();}},{rootMargin:'80px'});observer.observe(root);
        if(!net||kind==='net-lab'){toggle('Drawing view','drawing');toggle('Cutaway','cutaway');if(cfg.cap){button('Whole sphere / cap',()=>{cfg.cap=!cfg.cap;render(true);},toolbar);}toggle('Transparent','transparent');if(cfg.section||kind==='sphere'||kind==='sphere-lab'||kind==='cone'&&cfg.cut!==undefined)toggle('Sections only','only');}
        button('Front view',()=>view?.reset('front'),toolbar);button('Along axis',()=>view?.reset('top'),toolbar);button('Reset view',()=>view?.reset(),toolbar);button('+',()=>view?.zoom(1.25),toolbar).setAttribute('aria-label','Zoom in');button('−',()=>view?.zoom(.8),toolbar).setAttribute('aria-label','Zoom out');
        if(net){const fold=button('Unfold surface',()=>{if(kind==='net-lab'&&(!cfg.l||cfg.target)){status.textContent='Build a valid net first.';return;}progress=progress===0?1:0;const from=cfg.progress||0;cfg.progress=progress;view?.animate({...cfg,progress:from},progress);fold.textContent=progress?'Fold surface':'Unfold surface';status.textContent=progress?'The coloured rim becomes the edge of the flat net. Its length is unchanged.':'The same surface is folded around the axis.';},toolbar);fold.dataset.foldControl='1';}
        function noteLines(lines){const book=form?.querySelector('.quad-notebook');if(book?.axionAddLines)book.axionAddLines(lines);else status.textContent='Open the notebook below to record these quantities.';}
        function moveField(name){const el=form.querySelector(`[name="${name}"]`);design.append(el.closest('label'));return el;}
        function metrics(items){let table=info.querySelector('.curved-metrics');if(!table){table=make('dl',undefined,'curved-metrics');info.append(table);}table.replaceChildren(...items.flatMap(([label,value])=>[make('dt',label),make('dd',value)]));}
        if(kind==='net-lab'){
            cfg.target=true;
            design.classList.add('curved-input-grid','curved-net-builder');host.after(design);
            const l=moveField('a1'),theta=moveField('a2');
            const hint=make('p','First inspect the target cone above. Construct a triangle from the apex, base centre and rim. Then draw the flat sector here or enter exact dimensions. Fold your sector and compare it with the target.','small');design.prepend(hint);
            const action=make('div',undefined,'curved-design-actions'),netDiagram=make('div',undefined,'curved-net-diagram');design.append(action,netDiagram);
            const drawTools=make('div',undefined,'curved-design-actions');netDiagram.before(drawTools);
            let drawMode='radius';
            const radiusTool=button('Place sector radius',()=>{drawMode='radius';drawSector();},drawTools),angleTool=button('Place second ray',()=>{drawMode='angle';drawSector();},drawTools);
            const targetButton=button('Target cone',()=>{cfg.target=true;cfg.progress=0;progress=0;render(true);updateMode();status.textContent='Target cone: construct the generator, height and radius on this model.';},toolbar);
            const prototypeButton=button('My cone',()=>{if(!cfg.l){status.textContent='Draw or enter the dimensions and build your cone first.';return;}cfg.target=false;render(true);updateMode();},toolbar);
            function updateMode(){targetButton.setAttribute('aria-pressed',String(cfg.target));prototypeButton.setAttribute('aria-pressed',String(!cfg.target));prototypeButton.disabled=!cfg.l;const fold=toolbar.querySelector('[data-fold-control]');if(fold){fold.disabled=!!cfg.target||!cfg.l;fold.textContent=cfg.progress?'Fold surface':'Unfold surface';}}
            function drawSector(){
                const a=number(l),b=number(theta),validL=a>0&&a<=100,validAngle=b>0&&b<360;
                const cx=125,cy=115,k=8,scale=validL&&a>12?96/a:k,radius=validL?a*scale:80;
                const s=svg('svg',{viewBox:'0 0 420 245',role:'img','aria-label':'Sector construction, choose radius on the horizontal ray, then a second ray around the circle'});
                const instructions=drawMode==='radius'?'Click the horizontal ray to set its length.':'Click around the circle to place the second ray (clockwise from the fixed ray).';
                radiusTool.setAttribute('aria-pressed',String(drawMode==='radius'));angleTool.setAttribute('aria-pressed',String(drawMode==='angle'));angleTool.disabled=!validL;
                s.append(svg('circle',{cx,cy,r:radius,fill:'none',stroke:'currentColor','stroke-opacity':'.25','stroke-dasharray':'4 4'}),svg('line',{x1:cx,y1:cy,x2:cx+96,y2:cy,stroke:'currentColor','stroke-opacity':'.35'}));
                if(drawMode==='radius'){for(let j=2;j<=Math.floor(96/scale);j+=2){const x=cx+j*scale;s.append(svg('line',{x1:x,y1:cy-4,x2:x,y2:cy+4,stroke:'currentColor'}),svg('text',{x,y:cy+19,'text-anchor':'middle'},String(j)));}}
                if(validL){s.append(svg('line',{x1:cx,y1:cy,x2:cx+radius,y2:cy,stroke:'#3678b8','stroke-width':2.5}),svg('circle',{cx:cx+radius,cy,r:5,fill:'#3678b8'}));if(validAngle){const t=b*Math.PI/180,x=cx+radius*Math.cos(t),y=cy+radius*Math.sin(t);s.append(svg('path',{d:`M${cx} ${cy}L${cx+radius} ${cy}A${radius} ${radius} 0 ${b>180?1:0} 1 ${x} ${y}Z`,fill:'#3678b8','fill-opacity':'.13',stroke:'#3678b8','stroke-width':2}),svg('circle',{cx:x,cy:y,r:5,fill:'#d99139'}),svg('text',{x:cx,y:cy-8,'text-anchor':'middle'},fmt(b)+'°'));}}
                s.append(svg('circle',{cx,cy,r:3,fill:'currentColor'}),svg('text',{x:cx,y:232,'text-anchor':'middle'},validL?'Sector · l = '+fmt(a)+' cm':'Sector · choose a radius'));
                const baseR=6*scale; s.append(svg('circle',{cx:315,cy:115,r:baseR,fill:'none',stroke:'#239575','stroke-width':2,'stroke-dasharray':'4 3'}));
                if(validL&&validAngle){const trialR=a*b/360*scale;s.append(svg('circle',{cx:315,cy:115,r:trialR,fill:'#3678b8','fill-opacity':'.12',stroke:'#3678b8','stroke-width':2}));}
                s.append(svg('text',{x:315,y:203,'text-anchor':'middle'},'Dashed: target base'),svg('text',{x:315,y:219,'text-anchor':'middle'},'Solid: your folded rim'));
                s.addEventListener('click',e=>{const point=s.createSVGPoint();point.x=e.clientX;point.y=e.clientY;const q=point.matrixTransform(s.getScreenCTM().inverse()),x=q.x-cx,y=q.y-cy;if(q.x>cx+110||q.x<cx-110||Math.abs(y)>110)return;if(drawMode==='radius'){if(x<=0)return;drawMode='angle';setField(l,Math.max(.5,Math.round(x/scale*2)/2));}else if(validL&&Math.hypot(x,y)>12){let deg=Math.round((Math.atan2(y,x)*180/Math.PI+360)%360);deg=Math.max(1,Math.min(359,deg));setField(theta,deg);}});
                netDiagram.replaceChildren(s,make('p',instructions+' Exact values may also be typed in the fields.','small'));
            }
            function build(){
                const a=number(l),b=number(theta);drawSector();if(!(a>0&&a<=100&&b>0&&b<360)){status.textContent='Choose a positive sector radius (up to 100) and an angle strictly between 0° and 360°.';return;}
                const cone=M.sector(a,b);Object.assign(cfg,{l:a,r:cone.r,progress:0,target:false});progress=0;render(true);updateMode();
                status.textContent=Math.abs(cone.r-6)<1e-7&&Math.abs(cone.h-8)<1e-7?'Your cone matches both target dimensions. Inspect the net and complete your area and volume calculation.':'Your sector folds into a cone, but its dimensions do not yet match the target. Compare the differences below.';
                metrics([['Base radius · target 6 cm',fmt(cone.r)+' cm'],['Height · target 8 cm',fmt(cone.h)+' cm'],['Radius difference',fmt(cone.r-6)+' cm'],['Height difference',fmt(cone.h-8)+' cm'],['Sector arc length',fmt(2*Math.PI*cone.r)+' cm'],['Required base circumference',fmt(12*Math.PI)+' cm']]);
            }
            button('Build cone from my net',build,action);button('Copy dimensions to notebook',()=>{if(!cfg.l){status.textContent='Build your cone first, or use the target model to construct the relevant lengths.';return;}noteLines(['l='+cfg.l,'θ='+number(theta),'r=l*'+number(theta)+'/360']);},action);
            [l,theta].forEach(el=>el.addEventListener('input',()=>{drawSector();if(cfg.l){status.textContent='Your draft net has changed. Build it to update the folded model.';}}));
            drawSector();updateMode();if(Number.isFinite(number(l))&&Number.isFinite(number(theta)))build();else status.textContent='Start with the target cone. Select points O, B and T to investigate the right triangle.';
        } else if(kind==='sphere-lab'){
            Object.assign(cfg,{R:5,lower:-5,z:5,part:'all'});design.classList.add('curved-input-grid');const lower=moveField('a1'),upper=moveField('a2');
            const diagram=make('div',undefined,'curved-section-diagram'),controls2=make('div',undefined,'curved-design-actions');design.append(controls2,diagram);
            const a=button('Place lower plane',()=>{activePlane='lower';a.setAttribute('aria-pressed','true');b.setAttribute('aria-pressed','false');},controls2),b=button('Place upper plane',()=>{activePlane='upper';a.setAttribute('aria-pressed','false');b.setAttribute('aria-pressed','true');},controls2);a.setAttribute('aria-pressed','false');b.setAttribute('aria-pressed','true');
            function draw(){const s=svg('svg',{viewBox:'0 0 360 250',role:'img','aria-label':'Axial section of ball, click a signed height to place selected plane'}),cx=170,cy=125,k=20;
                s.append(svg('circle',{cx,cy,r:100,fill:'#3678b8','fill-opacity':'.08',stroke:'#3678b8','stroke-width':2}),svg('line',{x1:cx,x2:cx,y1:15,y2:235,stroke:'currentColor','stroke-opacity':.5,'stroke-dasharray':'4 4'}),svg('line',{x1:60,x2:280,y1:cy,y2:cy,stroke:'currentColor','stroke-opacity':.35}));
                for(let i=-5;i<=5;i++)s.append(svg('line',{x1:cx-4,x2:cx+4,y1:cy-i*k,y2:cy-i*k,stroke:'currentColor','stroke-opacity':'.4'}),svg('text',{x:cx+107,y:cy-i*k+4},String(i)));
                for(const [el,c,label] of [[lower,'#d99139','Lower'],[upper,'#239575','Upper']]){const z=number(el);if(!Number.isFinite(z)||Math.abs(z)>5)continue;const r=M.section(5,z).r,y=cy-z*k;s.append(svg('line',{x1:cx-r*k,x2:cx+r*k,y1:y,y2:y,stroke:c,'stroke-width':3}),svg('circle',{cx,cy:y,r:5,fill:c,stroke:'white'}),svg('text',{x:Math.max(4,cx-r*k-55),y:y-6,fill:c},label+' '+fmt(z)));}
                s.addEventListener('click',e=>{const p=s.createSVGPoint();p.x=e.clientX;p.y=e.clientY;const y=p.matrixTransform(s.getScreenCTM().inverse()).y;const z=Math.max(-5,Math.min(5,Math.round((cy-y)/k*2)/2));setField(activePlane==='lower'?lower:upper,z);});diagram.replaceChildren(s,make('p','Choose which plane to place, then click a height on this axial section. Type an exact height if preferred.','small'));}
            function build(){draw();const lo=number(lower),hi=number(upper);if(!(lo>=-5&&lo<=0&&hi>=0&&hi<=5&&lo<hi)){status.textContent='Place the lower plane at a nonpositive height and the upper plane at a nonnegative height, inside the ball.';cfg.lower=-5;cfg.z=5;render();return false;}cfg.lower=lo;cfg.z=hi;render();status.textContent='Both cuts are placed. Inspect the middle part or separate the pieces.';return true;}
            lower.addEventListener('input',build);upper.addEventListener('input',build);build();
            const partBox=make('label','Show piece ');const part=make('select');part.setAttribute('aria-label','Sphere piece');for(const [v,t] of [['all','Whole ball'],['upper','Upper cap'],['middle','Middle piece'],['lower','Lower cap']]){const o=make('option',t);o.value=v;part.append(o);}partBox.append(part);toolbar.append(partBox);part.addEventListener('change',()=>{cfg.part=part.value;cfg.explode=false;expl.setAttribute('aria-pressed','false');render();});
            const expl=button('Separate three pieces',()=>{if(!build())return;cfg.explode=!cfg.explode;cfg.part='all';part.value='all';expl.setAttribute('aria-pressed',String(cfg.explode));render(true);},toolbar);expl.setAttribute('aria-pressed','false');
            button('Measure selected cuts',()=>{if(!build())return;const lo=M.section(5,cfg.lower),hi=M.section(5,cfg.z);metrics([['Lower radius',fmt(lo.r)+' cm'],['Upper radius',fmt(hi.r)+' cm'],['Lower disk area',fmt(lo.area/Math.PI)+'π cm²'],['Upper disk area',fmt(hi.area/Math.PI)+'π cm²'],['Plane separation',fmt(cfg.z-cfg.lower)+' cm']]);},info);
            button('Copy heights to notebook',()=>{if(build())noteLines(['R=5','a='+cfg.lower,'b='+cfg.z,'h=R-b']);},info);
        } else if(kind==='tank-lab'){
            const radius=moveField('r'),partsField=form.querySelector('[name=parts]');const validParts=()=>partsField.value.split(',').filter(p=>['2','3','4','cap'].includes(p)).slice(0,5);cfg.r=Number(radius.value)||3;cfg.t=.5;cfg.parts=validParts();cfg.selected=-1;
            design.classList.add('curved-builder');const catalog=make('div',undefined,'curved-part-catalog'),list=make('div',undefined,'curved-part-list');design.append(make('p','Add the pieces in order from one end to the other. Select a component in the list or the 3D model to inspect it.','small'),catalog,list);
            function addPart(type){if(cfg.parts.length>=5){status.textContent='Use at most five components.';return;}if(cfg.parts.length&&cfg.parts.at(-1)==='cap'&&cfg.parts.length>1){status.textContent='This end is closed. Remove the last cap to add another cylinder.';return;}if(!cfg.parts.length&&type!=='cap'){status.textContent='Start with a hemispherical end cap.';return;}if(cfg.parts.length===1&&type==='cap'){status.textContent='Insert at least one straight cylinder between the caps.';return;}cfg.parts.push(type);activePart=cfg.parts.length-1;updateParts();}
            for(const [v,label] of [['cap','Add hemisphere'],['2','Add cylinder · 2'],['3','Add cylinder · 3'],['4','Add cylinder · 4']])button(label,()=>addPart(v),catalog);
            function showParts(){list.replaceChildren();if(!cfg.parts.length){list.append(make('p','No components yet.','small'));return;}cfg.parts.forEach((p,i)=>{const item=make('div',undefined,'curved-part-row');const choose=button(`${i+1}. ${p==='cap'?'Hemisphere':'Cylinder, length '+p}`,()=>{activePart=i;cfg.selected=i;showParts();render();},item);choose.setAttribute('aria-pressed',String(i===activePart));const del=button('Remove',()=>{cfg.parts.splice(i,1);activePart=-1;updateParts();},item);del.setAttribute('aria-label','Remove component '+(i+1));list.append(item);});}
            function updateParts(){cfg.selected=activePart;setField(partsField,cfg.parts.join(','));showParts();render(true);status.textContent='Assembly updated. Check the design constraints before submitting your calculations.';}
            function showReference(base,p,shown,active){
            reference.replaceChildren();if(!active)return;
            let border=[],plane=0,title='Axial section',circleR=0;
            if(['cylinder','cone','frustum','tube','stack'].includes(base.kind)){
                const R=base.R||base.r,h=base.h,lo=-h/2,hi=h/2;plane=base.section==='chord'?base.offset:0;
                const b=Math.sqrt(Math.max(0,R*R-plane*plane)),t=base.kind==='cone'?0:base.kind==='frustum'?base.r:R;
                const upper=Math.sqrt(Math.max(0,t*t-plane*plane));
                border=base.kind==='cone'?[[-b,lo],[b,lo],[0,hi]]:[[-b,lo],[b,lo],[upper,hi],[-upper,hi]];
                if(base.kind==='stack')border=[[-b,lo],[b,lo],[b,hi],[0,hi+base.ch],[-b,hi]];
                if(plane)title='Parallel section';
            }else if(['sphere','sphere-lab'].includes(base.kind)){
                circleR=base.R;title='Meridian section';
                border=Array.from({length:73},(_,i)=>[circleR*Math.cos(i*Math.PI/36),circleR*Math.sin(i*Math.PI/36)]);
                if(base.cap)title='Original sphere and cap';
            }else {reference.append(make('p','Construct a triangle or section in the spatial view, then choose True shape to inspect it here.','small'));return;}
            if(!border.length)return;
            const xs=border.map(q=>q[0]),ys=border.map(q=>q[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
            const k=Math.min(220/Math.max(.1,Math.max(...xs)-Math.min(...xs)),260/Math.max(.1,Math.max(...ys)-Math.min(...ys)));
            const to=([x,y])=>[150+(x-cx)*k,160-(y-cy)*k],onPlane=q=>Math.abs(q[2]-plane)<1e-7;
            const s=svg('svg',{viewBox:'0 0 300 320',role:'group','aria-label':title+' with selectable points'});
            const edge=(a,b,color='currentColor',dash=false)=>{const [x1,y1]=to(a),[x2,y2]=to(b);return svg('line',{x1,y1,x2,y2,stroke:color,'stroke-width':1.7,...(dash?{'stroke-dasharray':'5 4'}:{})});};
            s.append(svg('polygon',{points:border.map(q=>to(q).join(',')).join(' '),fill:'#23836b','fill-opacity':'.06',stroke:'currentColor','stroke-width':1.6}));
            if(plane===0)s.append(edge([0,Math.min(...ys)],[0,Math.max(...ys)],'#8292a2',true));
            if(base.kind==='tube'){const a=to([-base.r,base.h/2]),b=to([base.r,-base.h/2]);s.append(svg('rect',{x:a[0],y:a[1],width:b[0]-a[0],height:b[1]-a[1],fill:'var(--subtle)'}));for(const x of [-base.r,base.r])s.append(edge([x,-base.h/2],[x,base.h/2],'currentColor'));s.append(edge([0,-base.h/2],[0,base.h/2],'#8292a2',true));}
            if(base.cap&&circleR){const angle=Math.asin(base.z/circleR);const cap=Array.from({length:49},(_,i)=>{const a=angle+(Math.PI-2*angle)*i/48;return to([circleR*Math.cos(a),circleR*Math.sin(a)]).join(',');});s.append(svg('polygon',{points:cap.join(' '),fill:'#23836b','fill-opacity':'.17',stroke:'#23836b','stroke-width':1.8}));}
            if(circleR)for(const z of [base.lower,base.z])if(Number.isFinite(z)&&Math.abs(z)<circleR){const r=Math.sqrt(circleR*circleR-z*z);s.append(edge([-r,z],[r,z],'#23836b'));}
            if(base.kind==='cone'&&Number.isFinite(base.cut)){const y=base.h/2-base.cut,r=base.r*base.cut/base.h;s.append(edge([-r,y],[r,y],'#23836b'));}
            for(const g of cfg.given||[]){if(!g.draw||!g.ids||g.ids.length!==2)continue;const a=p[g.ids[0]]?.p,b=p[g.ids[1]]?.p;if(!a||!b||!onPlane(a)||!onPlane(b))continue;s.append(edge(a,b,'#9a671e',true));const [x,y]=to([(a[0]+b[0])/2,(a[1]+b[1])/2]);const vertical=Math.abs(a[0]-b[0])<1e-8;const text=g.text.replace('Base radius','r').replace('Lower radius','R').replace('Upper radius','r').replace('Outer radius','R').replace('Inner radius','r').replace('Sphere radius','R').replace('Cylinder height','h').replace('Section height','h').replace('Height','h').replace('Target depth','h').replace('Distance to plane','d').replace('Cap height','h').replace('Cylinder length','L');s.append(svg('text',{x:Math.max(46,Math.min(254,x+(vertical?30:0))),y:y+(vertical?0:15),fill:'currentColor','font-size':11,'text-anchor':'middle'},text));}
            for(const obj of shown){if(!obj.points.every(onPlane))continue;const q=obj.points;for(let i=1;i<q.length;i++)s.append(edge(q[i-1],q[i],'#b16e22'));if(['triangle','section'].includes(obj.type))s.append(edge(q.at(-1),q[0],'#b16e22'));const given=cfg.given?.find(g=>g.ids?.length===2&&obj.type==='segment'&&g.ids.every(id=>obj.ids.includes(id))&&!g.draw);if(given){const [x,y]=to([(q[0][0]+q[1][0])/2,(q[0][1]+q[1][1])/2]);s.append(svg('text',{x:Math.max(60,Math.min(240,x+28)),y:y-8,'font-size':11,'text-anchor':'middle',fill:'currentColor'},given.text));}}
            const right=base.kind==='cone'?p.O?.p:base.kind==='cylinder'?p.B?.p:null;if(right&&onPlane(right)){const [x,y]=to(right),dx=base.kind==='cone'?10:-10;s.append(svg('path',{d:`M${x+dx} ${y}v-10h${-dx}`,stroke:'currentColor','stroke-width':1.2,fill:'none'}));}

            for(const [id,v] of Object.entries(p)){if(!onPlane(v.p))continue;const [x,y]=to(v.p),g=svg('g',{role:'button',tabindex:0,'aria-label':'Select planar point '+id,'aria-pressed':String(selected.includes(id)),class:'curved-planar-point'});g.append(svg('circle',{cx:x,cy:y,r:11,fill:'transparent'}),svg('circle',{cx:x,cy:y,r:4,fill:selected.includes(id)?'#b16e22':'#2563eb',stroke:'white','stroke-width':1}),svg('text',{x:x+7,y:y-7,'font-size':12,fill:'currentColor'},id));g.addEventListener('click',()=>pick(id));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(id);}});s.append(g);}
            reference.append(make('p',title+' · select points here or in 3D.','small'),s);
        }
        function sync(){cfg.r=Number(radius.value)||3;cfg.parts=validParts();if(activePart>=cfg.parts.length)activePart=-1;cfg.selected=activePart;showParts();render();}
            radius.addEventListener('input',sync);partsField.addEventListener('input',sync);showParts();
            toggle('Exploded view','explode');toggle('Isolate selected','isolate');toggle('Wall section','showSection');
            function model(){const h=cfg.parts.filter(p=>p!=='cap').reduce((s,p)=>s+Number(p),0);if(![2,3,4].includes(Number(radius.value))||!h){status.textContent='Choose the internal radius and add at least one cylinder.';return null;}return M.tank(Number(radius.value),h,.5);}
            button('Check design constraints',()=>{const m=model();if(!m)return;const requirements=M.tankRequirements(m,cfg.parts);metrics([['Closed assembly',requirements.assembly?'Meets requirement':'Needs two end caps with straight sections between'],['Capacity range',requirements.capacity?'Meets requirement':'Outside 60π–90π'],['Material budget',requirements.material?'Meets requirement':'Exceeds 40π'],['Overall length',requirements.length?'Meets requirement':'Exceeds 12']]);status.textContent=Object.values(requirements).every(Boolean)?'The construction meets the brief. Calculate the four requested quantities in the notebook.':'Revise the construction and test it again.';},info);
            button('Copy dimensions to notebook',()=>{const m=model();if(m)noteLines(['r='+m.r,'h='+m.h,'t=1/2','R=r+t']);},info);status.textContent='Choose an internal radius and assemble the tank from the component catalogue.';
        } else {design.remove();if(kind==='tank')toggle('Exploded view','explode');if(cfg.section)status.textContent='Green: section outline. Dashed gold: given dimensions. Select points in either view to make a construction.';else if(!net)status.remove();}
        if(!lab&&cfg.kind==='cylinder-net')info.append(make('p','The rectangular wall has the same area before and after unfolding. The bases are separate disks.','small'));
        if(form){const clear=form.querySelector('.clear-answer');clear?.addEventListener('click',()=>{if(kind==='tank-lab'){cfg.parts=[];activePart=-1;cfg.selected=-1;showParts();render(true);}else if(kind==='sphere-lab'){cfg.lower=-5;cfg.z=5;cfg.explode=false;cfg.part='all';render();}else if(kind==='net-lab'){delete cfg.l;delete cfg.r;cfg.target=true;cfg.progress=0;progress=0;render(true);root.querySelectorAll('.curved-toolbar button').forEach(b=>{if(b.textContent==='Target cone')b.setAttribute('aria-pressed','true');if(b.textContent==='My cone'){b.setAttribute('aria-pressed','false');b.disabled=true;}if(b.dataset.foldControl){b.disabled=true;b.textContent='Unfold surface';}});}});}
        construction=constructionWorkspace(root,form,cfg,toolbar,host,render,noteLines);construction?.sync();
        root.axionDispose=()=>{disposed=true;observer.disconnect();view?.dispose();};
    }
    function bind(){for(const root of document.querySelectorAll('[data-curved-scene]')){if(root.dataset.curvedBound)continue;root.dataset.curvedBound='1';try{mount(root,JSON.parse(root.dataset.curvedScene));}catch(e){root.textContent='The geometry view is unavailable.';console.error(e);}}}
    window.CurvedUI={bind};
})();
