(function () {
    'use strict';
    const M = window.PlaneModel, ns = 'http://www.w3.org/2000/svg';
    const make = (tag, text, cls) => {const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
    const svg = (tag, attrs={}, text) => {const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e;};
    const labels = {
        point:'Point', segment:'Segment', line:'Line', midpoint:'Midpoint', bisector:'Perpendicular bisector',
        perpendicular:'Perpendicular', parallel:'Parallel', circle:'Circle', intersection:'Intersection', angle:'Angle', foot:'Perpendicular foot', triangle:'Triangle', reflect:'Reflect in point', angleBisector:'Angle bisector', pointOn:'Point on object', remove:'Remove'
    };
    const instructions = {
        pointOn:['Choose a side, line or circle.','Click near the desired location; the point will be placed exactly on the selected object.'], point:['Click a location on the drawing.'], segment:['Choose the first endpoint.','Choose the second endpoint.'],
        line:['Choose a point on the line.','Choose another point on the line.'], midpoint:['Choose one endpoint.','Choose the other endpoint.'],
        bisector:['Choose one endpoint of the side.','Choose the other endpoint.'], perpendicular:['Choose a reference line or side.','Choose the point the perpendicular must pass through.'],
        parallel:['Choose a reference line or side.','Choose a point on the new parallel line.'], circle:['Choose the centre.','Choose a point on the circumference.'],
        foot:['Choose the point.','Choose the side or line to project onto.'], triangle:['Choose the first vertex.','Choose the second vertex.','Choose the third vertex.'], reflect:['Choose the point to reflect.','Choose the centre of reflection.'], angleBisector:['Choose a point on the first ray.','Choose the angle vertex.','Choose a point on the second ray.'],
        intersection:['Choose the first line, side or circle (sides extend as lines).','Choose the second line, side or circle.'], angle:['Choose a point on the first ray.','Choose the vertex of the angle.','Choose a point on the second ray.']
    };
    const fmt = x => Math.abs(x)<1e-10?'0':Number(x.toFixed(6)).toString();
    function mount(host) {
        if (host.dataset.ready) return;
        host.dataset.ready='1';
        const id=host.dataset.planeWorkspace,cfg=M.setups[id],form=host.closest('form'),graded=id==='circumcircle'||id==='tangents',input=host.nextElementSibling?.name==='planeDrawing'?host.nextElementSibling:form.querySelector('[name=construction]');
        if(!cfg||!input)return;
        let trace=[];try{trace=JSON.parse(input.value||'[]');M.replay(id,trace);}catch{trace=[];}
        let tool='inspect',selected=[],objects=M.replay(id,trace),grid=graded||!!cfg.grid,redo=[],zoom=1,measure='',center=cfg.center.slice(),extent=cfg.extent;
        let showMeasurements=false;
        const measurementAllowed=()=>graded||showMeasurements;
        const displayLabel=t=>!graded&&t==='angle'?'Mark angle':labels[t];
        const header=make('div',undefined,'plane-workspace-head');header.append(make('strong',id==='circumcircle'?'Construct the circumcentre and circle':id==='tangents'?'Construct tangents from P':'Geometry workspace'),make('span',graded?'Choose a tool, then select objects.':cfg.schematic?'Schematic · not to scale':'Reasoning drawing · given values only','small'));
        const bar=make('div',undefined,'plane-toolbar'),toolButtons={};
        const button=(text,fn,parent=bar)=>{const b=make('button',text,'secondary');b.type='button';b.addEventListener('click',fn);parent.append(b);return b;};
        const choose=t=>{tool=t;selected=[];measure='';render();};
        toolButtons.inspect=button('Inspect',()=>choose('inspect'));
        const mainTools=id==='circumcircle'?['bisector','intersection','circle','segment']:id==='tangents'?['midpoint','circle','intersection','segment','angle']:cfg.tools;
        for(const t of mainTools)toolButtons[t]=button(displayLabel(t),()=>choose(t));
        const more=make('details',undefined,'plane-more-tools');more.append(make('summary','More tools'));const extra=make('div',undefined,'plane-toolbar');more.append(extra);
        for(const t of Object.keys(M.tools).filter(t=>t!=='remove'&&!mainTools.includes(t)))toolButtons[t]=button(displayLabel(t),()=>choose(t),extra);
        bar.append(more);
        const status=make('div','','plane-tool-status');status.setAttribute('role','status');
        const area=make('div',undefined,'plane-workspace-grid'),canvas=make('div',undefined,'plane-canvas'),side=make(graded?'aside':'details',undefined,'plane-objects');
        const height=graded?480:400,cy0=height/2,base=graded?215:180;
        const drawing=svg('svg',{viewBox:`0 0 620 ${height}`,role:'group','aria-label':'Interactive geometry drawing'}),list=make('div',undefined,'plane-object-list');
        const controls=make('div',undefined,'plane-toolbar plane-view-controls');
        const gridButton=button('Grid',()=>{grid=!grid;render();},controls);gridButton.hidden=!!(cfg.schematic||cfg.angleOnly);button('Zoom +',()=>{zoom=Math.min(3,zoom*1.25);render();},controls);button('Zoom −',()=>{zoom=Math.max(.6,zoom/1.25);render();},controls);button('Reset view',()=>{zoom=1;center=cfg.center.slice();extent=cfg.extent;render();},controls);
        button('Fit drawing',()=>{const points=Object.values(objects).filter(o=>o.kind==='point').map(o=>o.p);for(const o of Object.values(objects).filter(o=>o.kind==='circle'))points.push([o.p[0]-o.r,o.p[1]-o.r],[o.p[0]+o.r,o.p[1]+o.r]);const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);center=[(Math.min(...xs)+Math.max(...xs))/2,(Math.min(...ys)+Math.max(...ys))/2];extent=Math.max(w/2/1.4,h/2,1)*1.2;zoom=1;render();},controls);
        const undoButton=button('Undo',()=>{if(!trace.length)return;redo.push(trace.pop());selected=[];save();render();},controls);
        const redoButton=button('Redo',()=>{if(!redo.length)return;trace.push(redo.pop());selected=[];save();render();},controls);
        button('Deselect',()=>{selected=[];measure='';render();},controls);
        button('Reset construction',()=>{if(trace.length&&!window.confirm('Remove all constructed objects?'))return;trace=[];redo=[];selected=[];save();render();},controls);
        const info=make('p','','plane-inspection');
        const verify=graded?null:button('Verify with measurements',()=>{showMeasurements=!showMeasurements;verify.textContent=showMeasurements?'Hide measurements':'Verify with measurements';render();},controls);
        if(verify){verify.hidden=true;const feedback=form.querySelector(':scope > .feedback');const updateVerification=()=>{const available=!cfg.schematic&&!!feedback?.classList.contains('good');verify.hidden=!available;if(!available&&showMeasurements){showMeasurements=false;verify.textContent='Verify with measurements';render();}};if(feedback)new MutationObserver(updateVerification).observe(feedback,{attributes:true,attributeFilter:['class']});updateVerification();}
        const check=make('div',undefined,'plane-check');const result=make('p','','small');result.setAttribute('role','status');
        if(graded)button('Check construction',()=>{const verdict=M.grade(id,JSON.stringify(trace));result.className=verdict.correct?'feedback good':'feedback bad';result.textContent=verdict.correct?'Construction is valid. Calculate and submit your numerical answers below.':verdict.diagnostic;},check);
        check.append(result);canvas.append(drawing,controls,info);side.append(make(graded?'h4':'summary','Objects'),make('p','Select here if objects overlap on the drawing.','small'),list);area.append(canvas,side);host.replaceChildren(header);
        if(cfg.dimensions?.length||cfg.note){const givens=make('div',undefined,'plane-givens');for(const d of cfg.dimensions||[])givens.append(make('span',d.a+d.b+' = '+d.text,'plane-given-chip'));if(cfg.note)givens.append(make('p',cfg.note,'small'));host.append(givens);}
        if(!graded)host.append(make('p',cfg.reasoning||'Use the drawing to add auxiliary constructions and mark unknown quantities. Calculate from the given information in your notebook. Numerical measurements are available after a correct answer on scale drawings.','plane-reasoning-note'));
        host.append(bar,status,area);if(graded)host.append(check);
        function save(){input.value=JSON.stringify(trace);input.dispatchEvent(new Event('input',{bubbles:true}));result.textContent='';}
        function commit(act){try{const next=trace.concat(act);objects=M.replay(id,next);trace=next;redo=[];selected=[];save();measure=act.tool==='angle'&&!graded?'Angle marked. Calculate its value using the given information.':act.tool==='remove'?'Construction removed.':'Created '+labels[act.tool].toLowerCase()+'.';render();}catch(e){selected=[];measure=e.message;render();}}
        function pick(name){const obj=objects[name];if(!obj)return;
            if(tool==='point'){measure='Click a blank part of the drawing to add a free point.';render();return;}
            if(tool==='inspect'){if(selected.includes(name))selected=selected.filter(x=>x!==name);else if(obj.kind==='point'&&selected.length===1&&objects[selected[0]]?.kind==='point')selected.push(name);else selected=[name];measure='';render();return;}
            if(selected.includes(name)){selected=selected.filter(x=>x!==name);render();return;}
            const type=M.tools[tool][selected.length];if(type==='curve'?!['line','circle','segment'].includes(obj.kind):type==='line'?!['line','segment'].includes(obj.kind):obj.kind!==type){measure='Choose '+(type==='curve'?'a line, side or circle':type==='line'?'a line or side':'a '+type)+'.';render();return;}
            selected.push(name);measure='';if(selected.length===M.tools[tool].length&&tool!=='pointOn')commit({tool,ids:selected.slice()});else render();
        }
        const makeInteractive=(el,name)=>{el.classList.add('plane-pick');el.setAttribute('role','button');el.setAttribute('tabindex','0');el.setAttribute('aria-label','Select '+name);el.setAttribute('aria-pressed',String(selected.includes(name)));el.addEventListener('click',e=>{e.stopPropagation();pick(name);});el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(name);}});return el;};
        const to=([x,y])=>[310+(x-center[0])*zoom*base/extent,cy0-(y-center[1])*zoom*base/extent];
        const from=([x,y])=>[center[0]+(x-310)*extent/(zoom*base),center[1]+(cy0-y)*extent/(zoom*base)];
        function path(a,b,cls){const [x1,y1]=to(a),[x2,y2]=to(b);return svg('line',{x1,y1,x2,y2,class:cls});}
        function objectName(o){if(!o)return '';if(o.kind==='segment')return o.inputs.join('');if(o.kind==='angle')return '∠'+o.inputs.join('');if(o.kind==='triangle')return '△'+o.inputs.join('');return o.id;}
        function labelAt(p,text,cl='plane-label'){const [x,y]=to(p);return svg('text',{x:x+8,y:y-9,class:cl},text);}
        function canMeasure(o){return measurementAllowed()&&!cfg.schematic&&(!cfg.angleOnly||o.kind==='angle')&&(o.kind!=='point'||grid||graded);}
        function measureObject(o){
            if(!canMeasure(o))return !measurementAllowed()?'Use the given information to determine its value.':cfg.schematic?'Schematic '+o.kind+' — use the given values, not measurements.':cfg.angleOnly?'Length is illustrative; only angles are specified.':'Point '+o.id;
            if(o.kind==='point')return `(${fmt(o.p[0])}, ${fmt(o.p[1])})`;
            if(o.kind==='segment')return 'Length '+fmt(M.distance(o.p,o.q));
            if(o.kind==='circle')return 'Radius '+fmt(o.r);
            if(o.kind==='angle')return 'Angle '+fmt(o.degree)+'°';
            if(o.kind==='triangle')return 'Area '+fmt(o.area)+' · perimeter '+fmt(o.perimeter);
            if(o.kind==='line')return Math.abs(o.d[0])<1e-9?'Vertical line':'Slope '+fmt(o.d[1]/o.d[0]);
            return '';
        }
        function record(o){
            if(!canMeasure(o))return;
            const book=form.querySelector('.quad-notebook');if(!book?.axionAddLines){measure='Notebook is not ready.';render();return;}
            let lines=[];
            if(o.kind==='point')lines=[`${o.id}=(${fmt(o.p[0])},${fmt(o.p[1])})`];
            else if(o.kind==='circle')lines=[`r${o.id}=${fmt(o.r)}`];
            else if(o.kind==='segment')lines=[`${o.inputs.join('')}=${fmt(M.distance(o.p,o.q))}`];
            else if(o.kind==='angle')lines=[`angle${o.inputs.join('')}=${fmt(o.degree)}`];
            else if(o.kind==='triangle')lines=[`S=${fmt(o.area)}`,`P=${fmt(o.perimeter)}`];
            else {if(Math.abs(o.d[0])<1e-9){measure='A vertical line has no finite slope.';render();return;}lines=[`m${o.id}=${fmt(o.d[1]/o.d[0])}`];}
            book.axionAddLines(lines);book.open=true;measure='Measurement copied to the notebook.';render();
        }
        function arcDrawing(a,b,c,r,label){
            const d1=Math.atan2(a[1]-b[1],a[0]-b[0]),d2=Math.atan2(c[1]-b[1],c[0]-b[0]);
            const delta=(d2-d1+3*Math.PI)%(2*Math.PI)-Math.PI,p=[b[0]+r*Math.cos(d1),b[1]+r*Math.sin(d1)],q=[b[0]+r*Math.cos(d1+delta),b[1]+r*Math.sin(d1+delta)];
            const corner=[p[0]+q[0]-b[0],p[1]+q[1]-b[1]],right=Math.abs(Math.abs(delta)-Math.PI/2)<1e-6;
            const d=right?`M${p.join(' ')} L${corner.join(' ')} L${q.join(' ')}`:`M${p.join(' ')} A${r} ${r} 0 0 ${delta>0?1:0} ${q.join(' ')}`;
            return [svg('path',{d,class:'plane-given-angle'}),svg('text',{x:b[0]+(r+17)*Math.cos(d1+delta/2),y:b[1]+(r+17)*Math.sin(d1+delta/2)+4,class:'plane-dimension','text-anchor':'middle'},label)];
        }
        function render(){
            objects=M.replay(id,trace);
            for(const [k,b] of Object.entries(toolButtons))b.setAttribute('aria-pressed',String(tool===k));
            undoButton.disabled=!trace.length;redoButton.disabled=!redo.length;
            status.textContent=measure||((tool==='inspect'?(measurementAllowed()?'Inspect — select an object, or two points to check a distance.':'Inspect — select an object or two points to highlight a segment.'):displayLabel(tool)+' — '+instructions[tool][selected.length])+(selected.length?' Selected: '+selected.map(k=>objectName(objects[k])).join(', ')+'.':''));
            drawing.replaceChildren();const defs=svg('defs'),clip=svg('clipPath',{id:'plane-clip-'+id});clip.append(svg('rect',{x:14,y:14,width:592,height:height-28,rx:5}));defs.append(clip);drawing.append(defs);const g=svg('g',{'clip-path':`url(#plane-clip-${id})`});
            if(grid){
                const [xmin,ymax]=from([14,14]),[xmax,ymin]=from([606,height-14]);
                const step=Math.max(1,Math.ceil(Math.max(xmax-xmin,ymax-ymin)/24));
                for(let i=Math.ceil(xmin/step)*step;i<=xmax;i+=step){g.append(path([i,ymin],[i,ymax],i===0?'plane-axis':'plane-grid'));if(i!==0){const [x,y]=to([i,Math.max(ymin,Math.min(ymax,0))]);g.append(svg('text',{x,y:Math.min(height-19,Math.max(28,y+15)),class:'plane-tick','text-anchor':'middle'},i));}}
                for(let i=Math.ceil(ymin/step)*step;i<=ymax;i+=step){g.append(path([xmin,i],[xmax,i],i===0?'plane-axis':'plane-grid'));if(i!==0){const [x,y]=to([Math.max(xmin,Math.min(xmax,0)),i]);g.append(svg('text',{x:Math.max(29,Math.min(589,x-7)),y:y+4,class:'plane-tick','text-anchor':'end'},i));}}
            }
            for(const face of cfg.faces||[])g.append(svg('polygon',{points:face.map(k=>to(objects[k].p).join(',')).join(' '),class:'plane-base-face'}));
            for(const [o,a,b] of cfg.sectors||[]){const p=to(objects[o].p),q=to(objects[a].p),r=to(objects[b].p),radius=Math.hypot(q[0]-p[0],q[1]-p[1]);g.append(svg('path',{d:`M${p.join(' ')} L${q.join(' ')} A${radius} ${radius} 0 0 0 ${r.join(' ')} Z`,class:'plane-base-face'}));}
            gridButton.setAttribute('aria-pressed',String(grid));
            const all=Object.values(objects);
            for(const o of all.filter(o=>o.kind!=='point')){
                const active=selected.includes(o.id), cl='plane-built '+(o.given?'plane-given':'')+(active?' plane-selected':'');
                const item=makeInteractive(svg('g'),o.id);let e,hit,label;
                if(o.kind==='line') {const t=extent*5/zoom,a=o.p.map((v,i)=>v-o.d[i]*t),b=o.p.map((v,i)=>v+o.d[i]*t);e=path(a,b,cl+' plane-line');hit=path(a,b,'plane-hit');label=labelAt(o.p.map((v,i)=>v+o.d[i]*extent*.38/zoom),o.id);}
                else if(o.kind==='segment'){e=path(o.p,o.q,cl);hit=path(o.p,o.q,'plane-hit');label=labelAt(o.p.map((v,i)=>(v+o.q[i])/2),objectName(o));}
                else if(o.kind==='circle'){const [cx,cy]=to(o.p),r=o.r*zoom*base/extent;e=svg('circle',{cx,cy,r,class:cl+' plane-circle'});hit=svg('circle',{cx,cy,r,class:'plane-hit'});label=labelAt([o.p[0]+o.r*Math.cos(.68),o.p[1]+o.r*Math.sin(.68)],o.id);}
                else if(o.kind==='triangle'){const points=[o.p,o.q,o.r].map(p=>to(p).join(',')).join(' ');e=svg('polygon',{points,class:cl+' plane-triangle'});hit=svg('polygon',{points,class:'plane-hit'});label=labelAt([(o.p[0]+o.q[0]+o.r[0])/3,(o.p[1]+o.q[1]+o.r[1])/3],objectName(o));}
                else if(o.kind==='angle'){if(!graded&&(cfg.angles||[]).some(a=>a.b===o.inputs[1]&&((a.a===o.inputs[0]&&a.c===o.inputs[2])||(a.c===o.inputs[0]&&a.a===o.inputs[2]))))continue;const [a,b,c]=[o.p,o.q,o.r].map(to);const d1=Math.atan2(a[1]-b[1],a[0]-b[0]),d2=Math.atan2(c[1]-b[1],c[0]-b[0]);let delta=(d2-d1+3*Math.PI)%(2*Math.PI)-Math.PI;const r=28,p=[b[0]+r*Math.cos(d1),b[1]+r*Math.sin(d1)],q=[b[0]+r*Math.cos(d1+delta),b[1]+r*Math.sin(d1+delta)];const corner=[p[0]+q[0]-b[0],p[1]+q[1]-b[1]];const d=Math.abs(o.degree-90)<1e-6?`M${p.join(' ')} L${corner.join(' ')} L${q.join(' ')}`:`M${p.join(' ')} A${r} ${r} 0 0 ${delta>0?1:0} ${q.join(' ')}`;if(graded||!all.some(s=>s.kind==='segment'&&s.inputs.includes(o.inputs[0])&&s.inputs.includes(o.inputs[1])))item.append(path(o.p,o.q,'plane-angle-arm'));if(graded||!all.some(s=>s.kind==='segment'&&s.inputs.includes(o.inputs[1])&&s.inputs.includes(o.inputs[2])))item.append(path(o.q,o.r,'plane-angle-arm'));e=svg('path',{d,class:cl});hit=svg('path',{d,class:'plane-hit'});label=svg('text',{x:b[0]+36*Math.cos(d1+delta/2),y:b[1]+36*Math.sin(d1+delta/2),class:'plane-label'},canMeasure(o)?fmt(o.degree)+'°':'∠'+o.inputs.join(''));}
                if(e)item.append(e,hit);if(label&&!o.given&&!(o.kind==='segment'&&cfg.dimensions?.some(d=>o.inputs.includes(d.a)&&o.inputs.includes(d.b))))item.append(label);if(o.given&&cfg.lineLabels?.[o.id]){const pos=o.p.map((v,i)=>v+o.d[i]*extent*.38/zoom);item.append(labelAt(pos,cfg.lineLabels[o.id]));}g.append(item);
            }
            for(const d of cfg.dimensions||[]){
                const exists=all.some(o=>o.kind==='segment'&&o.inputs.includes(d.a)&&o.inputs.includes(d.b));if(!exists)continue;
                const a=to(objects[d.a].p),b=to(objects[d.b].p),dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)||1;
                let nx=-dy/len,ny=dx/len;const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
                if((mx-310)*nx+(my-cy0)*ny<0){nx=-nx;ny=-ny;}
                g.append(svg('text',{x:mx+nx*16,y:my+ny*16+4,class:'plane-dimension','text-anchor':'middle'},d.text));
            }
            for(const [a,b] of cfg.equal||[]){const p=to(objects[a].p),q=to(objects[b].p),dx=q[0]-p[0],dy=q[1]-p[1],l=Math.hypot(dx,dy)||1,x=(p[0]+q[0])/2,y=(p[1]+q[1])/2;g.append(svg('path',{d:`M${x-dy/l*6} ${y+dx/l*6} L${x+dy/l*6} ${y-dx/l*6}`,class:'plane-equality'}));}
            for(const a of cfg.angles||[]){
                const matching=all.find(o=>o.kind==='angle'&&selected.includes(o.id)&&a.b===o.inputs[1]&&((a.a===o.inputs[0]&&a.c===o.inputs[2])||(a.c===o.inputs[0]&&a.a===o.inputs[2])));
                const label=a.text==='?'&&measurementAllowed()&&!cfg.schematic?fmt(M.angle(objects[a.a].p,objects[a.b].p,objects[a.c].p))+'°':a.text;
                const marks=arcDrawing(to(objects[a.a].p),to(objects[a.b].p),to(objects[a.c].p),29,label);
                if(matching)marks[0].classList.add('plane-selected');
                g.append(...marks);
            }
            for(const o of all.filter(o=>o.tool==='foot')){
                const source=objects[o.inputs[0]],line=objects[o.inputs[1]],end=line.kind==='segment'?line.q:line.p.map((v,i)=>v+line.d[i]);
                const direction=M.distance(end,o.p)>1e-6?end:line.p;
                if(M.distance(direction,o.p)>1e-6&&M.distance(source.p,o.p)>1e-6){const mark=arcDrawing(to(source.p),to(o.p),to(direction),13,'');g.append(mark[0]);}
            }
            if(tool==='inspect'&&selected.length===2&&selected.every(k=>objects[k].kind==='point'))g.append(path(objects[selected[0]].p,objects[selected[1]].p,'plane-measure-preview'));
            const pointObjects=all.filter(o=>o.kind==='point'), boxes=[];
            for(const o of pointObjects){
                const [x,y]=to(o.p), p=makeInteractive(svg('g'),o.id);
                const width=o.id.length*8+5;
                const candidates=[[10,-10],[-width-8,-10],[10,19],[-width-8,19],[10,-26],[-width-8,32]];
                const overlaps=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
                let placement=candidates.find(([dx,dy])=>{const r=[x+dx-2,y+dy-15,x+dx+width,y+dy+3];return r[0]>=17&&r[2]<=603&&r[1]>=17&&r[3]<=height-17&&!boxes.some(b=>overlaps(b,r))&&!pointObjects.some(v=>{const [px,py]=to(v.p);return overlaps(r,[px-6,py-6,px+6,py+6]);});})||candidates[0];
                const [dx,dy]=placement;boxes.push([x+dx-2,y+dy-15,x+dx+width,y+dy+3]);
                p.append(svg('circle',{cx:x,cy:y,r:11,fill:'transparent',class:'plane-point-hit'}),svg('circle',{cx:x,cy:y,r:5,class:'plane-dot'+(selected.includes(o.id)?' plane-selected-dot':o.given?' plane-given-dot':' plane-constructed-dot')}),svg('text',{x:x+dx,y:y+dy,class:'plane-label plane-click-label'},o.id));g.append(p);
            }
            drawing.append(g);
            list.replaceChildren();for(const o of all){const b=button(!graded&&!o.given&&['segment','triangle','angle'].includes(o.kind)?objectName(o):o.id+' · '+(o.kind==='point'?'point':o.tool==='bisector'?'bisector':['segment','triangle','angle'].includes(o.kind)&&!o.given?objectName(o):o.kind),()=>pick(o.id),list);b.setAttribute('aria-label','Select object '+o.id);b.setAttribute('aria-pressed',String(selected.includes(o.id)));}
            info.replaceChildren();let o=tool==='inspect'&&objects[selected[0]];
            if(o&&selected.length===2){const other=objects[selected[1]];o={id:o.id+other.id,kind:'segment',p:o.p,q:other.p,inputs:selected.slice()};}
            if(o){info.append(make('strong',objectName(o)+' · '+measureObject(o)+' '));if(canMeasure(o))button('To notebook',()=>record(o),info);if(selected.length===1&&!o.given)button('Remove object',()=>{const dependents=Object.values(objects).some(x=>x.inputs?.includes(o.id));if(dependents&&!window.confirm('Also remove constructions that depend on this object?'))return;commit({tool:'remove',ids:[o.id]});},info);if(measure)info.append(make('span',measure,'small'));}
            else info.textContent=measurementAllowed()?'Select an object to inspect its measurements.':'';
        }
        drawing.addEventListener('click',event=>{if(tool!=='pointOn'||selected.length!==1)return;event.stopPropagation();const p=drawing.createSVGPoint();p.x=event.clientX;p.y=event.clientY;const t=p.matrixTransform(drawing.getScreenCTM().inverse());commit({tool:'pointOn',ids:selected.slice(),p:from([t.x,t.y])});},true);
        drawing.addEventListener('click',event=>{if(tool!=='point')return;const p=drawing.createSVGPoint();p.x=event.clientX;p.y=event.clientY;const t=p.matrixTransform(drawing.getScreenCTM().inverse()),xy=from([t.x,t.y]);commit({tool:'point',ids:[],p:xy.map(v=>Math.round(v*10)/10)});});
        // Clear answer must reset construction as well as the numerical fields.
        input.addEventListener('input',()=>{if(input.value===JSON.stringify(trace))return;try{const t=JSON.parse(input.value||'[]');M.replay(id,t);trace=t;}catch{trace=[];}redo=[];selected=[];render();});
        render();
    }
    window.PlaneUI={bind(){document.querySelectorAll('[data-plane-workspace]').forEach(mount);}};
})();
