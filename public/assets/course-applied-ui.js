(function () {
    const $ = (selector, root) => root.querySelector(selector);
    const $$ = (selector, root) => Array.from(root.querySelectorAll(selector));
    const fmt = value => Number.isFinite(value) ? Number(value.toFixed(3)).toString() : '—';
    function el(tag, text, cls) {
        const node = document.createElement(tag);
        if (text !== undefined) node.textContent = text;
        if (cls) node.className = cls;
        return node;
    }
    function button(text, action, cls = 'secondary') {
        const node = el('button', text, cls);
        node.type = 'button';
        node.addEventListener('click', action);
        return node;
    }
    function input(label, min, max, step, value) {
        const wrap = el('label', label);
        const field = el('input');
        field.type = 'number'; field.min = min; field.max = max; field.step = step;
        field.value = value;
        wrap.append(field);
        return { wrap, field };
    }
    function field(form, key) { return form.elements.namedItem(key); }
    function value(form, key) {
        const v = field(form, key)?.value;
        return v === undefined || v.trim() === '' ? NaN : Number(v);
    }
    function set(form, key, v) {
        const node = field(form, key);
        node.value = String(v);
        node.dispatchEvent(new Event('input', { bubbles: true }));
    }
    function shape(svg, type, attrs, text) {
        const node = document.createElementNS('http://www.w3.org/2000/svg', type);
        Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
        if (text !== undefined) node.textContent = text;
        svg.append(node);
        return node;
    }
    function canvas(title, width = 360, height = 240) {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', title);
        return svg;
    }
    function line(svg, x1, y1, x2, y2, cls = 'ap-line') {
        shape(svg, 'line', { x1, y1, x2, y2, class: cls });
    }
    function label(svg, x, y, text, anchor = 'middle') {
        shape(svg, 'text', { x, y, 'text-anchor': anchor }, text);
    }
    function polygon(svg, points, cls) {
        shape(svg, 'polygon', { points: points.map(p => p.join(',')).join(' '), class: cls });
    }
    function point(svg, x, y, cls = 'ap-point', r = 5) {
        shape(svg, 'circle', { cx: x, cy: y, r, class: cls });
    }
    function localPoint(svg, event) {
        const p = svg.createSVGPoint(); p.x = event.clientX; p.y = event.clientY;
        return p.matrixTransform(svg.getScreenCTM().inverse());
    }
    function table(headers) {
        const wrap = el('div', undefined, 'math-table-scroll');
        const node = el('table', undefined, 'lesson-table');
        const head = el('thead'), tr = el('tr'), body = el('tbody');
        headers.forEach(h => tr.append(el('th', h)));
        head.append(tr); node.append(head, body); wrap.append(node);
        return { wrap, body, rows(data) {
            body.replaceChildren(...data.map(row => {
                const tr = el('tr'); row.forEach(v => tr.append(el('td', v))); return tr;
            }));
        } };
    }
    function boxNet(cut, choose) {
        const svg = canvas('Sheet net. Click inside a corner to set the cut.');
        const x = 36, y = 34, scale = 9, w = 32 * scale, h = 20 * scale, c = cut * scale;
        shape(svg, 'rect', { x, y, width: w, height: h, class: 'ap-sheet' });
        for (const [a,b] of [[x,y],[x+w-c,y],[x,y+h-c],[x+w-c,y+h-c]]) {
            shape(svg, 'rect', { x:a, y:b, width:c, height:c, class:'ap-cut' });
        }
        shape(svg, 'rect', { x:x+c, y:y+c, width:w-2*c, height:h-2*c, class:'ap-fold' });
        label(svg,180,20,'32 cm'); label(svg,180,232,`Cut ${fmt(cut)} cm · base ${fmt(32-2*cut)} × ${fmt(20-2*cut)} cm`);
        label(svg,14,127,'20');
        point(svg,x+c,y+c,'ap-point',5);
        svg.classList.add('ap-clickable');
        svg.addEventListener('click', event => {
            const p = localPoint(svg,event);
            if (p.x < x || p.x > x+w || p.y < y || p.y > y+h) return;
            const dx = Math.min(p.x-x,x+w-p.x), dy = Math.min(p.y-y,y+h-p.y);
            choose(Math.max(.25,Math.min(9.75,Math.round((dx+dy)/2/scale*4)/4)));
        });
        return svg;
    }
    function foldedBox(cut) {
        const svg = canvas('Open box in isometric projection');
        const l = 32-2*cut, w = 20-2*cut, h = cut;
        const scale = Math.min(8, 270/(l+w));
        const project = (a,b,c) => [180+(a-l/2)*scale*.86-(b-w/2)*scale*.86, 130+(a-l/2+b-w/2)*scale*.45-c*scale];
        const b = [[0,0],[l,0],[l,w],[0,w]].map(([a,b])=>project(a,b,0));
        const t = [[0,0],[l,0],[l,w],[0,w]].map(([a,b])=>project(a,b,h));
        polygon(svg,[b[0],b[1],t[1],t[0]],'ap-face2');
        polygon(svg,[b[3],b[0],t[0],t[3]],'ap-face');
        polygon(svg,b,'ap-sheet');
        polygon(svg,[b[1],b[2],t[2],t[1]],'ap-face');
        polygon(svg,[b[2],b[3],t[3],t[2]],'ap-face2');
        for (let i=0;i<4;i++) line(svg,...t[i],...t[(i+1)%4],'ap-curve');
        label(svg,180,222,`${fmt(l)} × ${fmt(w)} × ${fmt(h)} cm`);
        return svg;
    }
    function designBox(root, form) {
        const control = input('Cut size (cm)',.25,9.75,.25,2);
        const actions = el('div',undefined,'applied-controls');
        const diagrams = el('div',undefined,'applied-diagrams');
        const readout = el('p',undefined,'applied-readout');
        const records = table(['Design','Cut (cm)','Base (cm)','Volume (cm³)','Width ≥ 14 cm']);
        let cut=2;
        const apply = n => {
            if (!Number.isFinite(n) || n<=0 || n>=10) { readout.textContent='Choose a cut strictly between 0 and 10 cm.'; return; }
            cut=n; control.field.value=fmt(n); draw();
        };
        function draw() {
            diagrams.replaceChildren(boxNet(cut,apply),foldedBox(cut));
            readout.textContent=`Current prototype: ${fmt(cut*(32-2*cut)*(20-2*cut))} cm³ · inside width ${fmt(20-2*cut)} cm`;
        }
        function refresh() {
            records.rows(['A','B'].map(c => {
                const v=value(form,'design'+c);
                return [c,fmt(v),Number.isFinite(v)?`${fmt(32-2*v)} × ${fmt(20-2*v)}`:'Not constructed',fmt(v*(32-2*v)*(20-2*v)),Number.isFinite(v)?20-2*v>=14?'Yes':'No':'—'];
            }));
        }
        actions.append(control.wrap,button('Draw cut',()=>apply(control.field.valueAsNumber)),button('Save for client A',()=>set(form,'designA',cut)),button('Save for client B',()=>set(form,'designB',cut)));
        control.field.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();apply(control.field.valueAsNumber);}});
        root.append(el('p','Click a corner of the sheet to place a cut, or enter an exact size. The folded model and measurements follow your construction.'),actions,diagrams,readout,records.wrap);
        form.addEventListener('input',refresh); draw(); refresh();
    }
    function ladderSvg(t) {
        const x=2+2*t, y=Math.sqrt(100-x*x);
        const svg=canvas('Ladder at the current time');
        const a=48,b=205,s=18;
        line(svg,a,15,a,b); line(svg,a,b,318,b);
        polygon(svg,[[a,b],[a,b-y*s],[a+x*s,b]],'ap-sheet');
        line(svg,a,b-y*s,a+x*s,b,'ap-curve');
        point(svg,a,b-y*s); point(svg,a+x*s,b);
        label(svg,a+x*s/2,b+18,`x = ${fmt(x)} m`);
        label(svg,a+10,b-y*s/2,`y = ${fmt(y)} m`,'start');
        label(svg,a+x*s/2+12,b-y*s/2-15,'10 m');
        label(svg,300,25,`${fmt(t)} s`);
        return svg;
    }
    function calibrate(root,form) {
        let t=0;
        const diagram=el('div',undefined,'applied-diagrams ap-single');
        const data=table(['Time (s)','Measured foot position (m)']);
        const clock=el('p',undefined,'applied-readout');
        function draw(){diagram.replaceChildren(ladderSvg(t));clock.textContent=`Clock: ${fmt(t)} s · instrument ready`;}
        function refresh(){data.rows([[0,fmt(value(form,'sample0'))],[1,fmt(value(form,'sample1'))]]);}
        const actions=el('div',undefined,'applied-controls');
        const capture=button('Capture reading',()=>{
            if(t===0||t===1)set(form,t===0?'sample0':'sample1',2+2*t);
            else clock.textContent='Capture at 0 or 1 second. Reset the clock if needed.';
        },'primary');
        actions.append(button('Reset clock',()=>{t=0;draw();}),button('Advance 0.5 s',()=>{t=Math.min(1,t+.5);draw();}),capture);
        root.append(actions,clock,diagram,data.wrap);form.addEventListener('input',refresh);draw();refresh();
    }
    function verifyLadder(root,form) {
        const diagram=el('div',undefined,'applied-diagrams ap-single');
        const readout=el('p','Run the clock at your predicted event time.','applied-readout');
        const run=button('Test predicted event',()=>{
            const raw=field(form,'event').value;
            let t=Number(raw);
            if (!Number.isFinite(t) && window.AxionExpression?.compile) {
                try { t = window.AxionExpression.compile(raw)(0); } catch { t = NaN; }
            }
            if (!Number.isFinite(t)||raw.trim()===''||t<0||t>=4){readout.textContent='Enter a numerical prediction between 0 and 4 seconds.';return;}
            diagram.replaceChildren(ladderSvg(t));
            const h=Math.sqrt(100-(2+2*t)**2);
            set(form,'observed',fmt(h));
            readout.textContent=`Captured at ${fmt(t)} s: height ${fmt(h)} m. Compare this with the requested 6 m.`;
        },'primary');
        root.append(run,diagram,readout);
        if(Number.isFinite(value(form,'observed')))readout.textContent=`Previously captured height: ${fmt(value(form,'observed'))} m.`;
    }
    const times=[0,4,6,9], vkeys=times.map(t=>'v'+t);
    function points(form){return times.map((t,i)=>[t,value(form,vkeys[i])]);}
    function velocityAt(pts,t){
        for(let i=1;i<pts.length;i++) if(t<=pts[i][0]){
            const [a,u]=pts[i-1],[b,v]=pts[i];return u+(v-u)*(t-a)/(b-a);
        }
        return pts.at(-1)[1];
    }
    function trajectory(pts,t){
        let signed=0,distance=0;
        for(let i=1;i<pts.length;i++){
            const [a,u]=pts[i-1],b=Math.min(t,pts[i][0]);
            if(b<=a)break;
            const v=velocityAt(pts,b),dt=b-a;
            signed+=(u+v)*dt/2;
            if(u*v<0){const d=dt*Math.abs(u)/(Math.abs(u)+Math.abs(v));distance+=Math.abs(u)*d/2+Math.abs(v)*(dt-d)/2;}
            else distance+=Math.abs(u+v)*dt/2;
            if(t<=b)break;
        }
        return {signed,distance,position:10+signed};
    }
    function graph(form,mode,choose){
        const svg=canvas('Velocity-time coordinate grid',440,266);
        const X=t=>46+t*41, Y=v=>130-v*18;
        for(let t=0;t<=9;t++){line(svg,X(t),22,X(t),238,'ap-grid');label(svg,X(t),254,t);}
        for(let v=-6;v<=6;v++){line(svg,46,Y(v),415,Y(v),'ap-grid');label(svg,39,Y(v)+4,v,'end');}
        line(svg,46,22,46,238);line(svg,46,Y(0),415,Y(0));label(svg,46,13,'v (m/s)','start');label(svg,415,264,'t (s)','end');
        const pts=points(form);
        if(mode==='partition'&&pts.every(p=>Number.isFinite(p[1]))){
            const z1=value(form,'zero1'),z2=value(form,'zero2');
            if(z1>0&&z1<4&&z2>6&&z2<9){
                const cuts=[0,z1,4,6,z2,9];
                for(let i=0;i<5;i++){
                    const a=cuts[i],b=cuts[i+1],u=velocityAt(pts,a),v=velocityAt(pts,b);
                    polygon(svg,[[X(a),Y(0)],[X(a),Y(u)],[X(b),Y(v)],[X(b),Y(0)]],u+v<0?'ap-negative':'ap-positive');
                    label(svg,X((a+b)/2),Y(0)+(u+v<0?14:-9),String(i+1));
                }
            }
            for(const z of [z1,z2])if(Number.isFinite(z)){line(svg,X(z),22,X(z),238,'ap-dash');point(svg,X(z),Y(0),'ap-mark');}
        }
        for(let i=0;i<pts.length;i++){
            const [t,v]=pts[i];
            if(!Number.isFinite(v))continue;
            if(i&&Number.isFinite(pts[i-1][1]))line(svg,X(pts[i-1][0]),Y(pts[i-1][1]),X(t),Y(v),'ap-curve');
            point(svg,X(t),Y(v));label(svg,X(t)+7,Y(v)-8,`(${t}, ${fmt(v)})`,'start');
        }
        if(choose){svg.classList.add('ap-clickable');svg.addEventListener('click',e=>{
            const p=localPoint(svg,e);const t=(p.x-46)/41,v=(130-p.y)/18;
            if(t<-.5||t>9.5||v<-6.5||v>6.5)return;
            if(mode==='graph'){
                const nearest=times.reduce((a,b)=>Math.abs(b-t)<Math.abs(a-t)?b:a);
                if(Math.abs(nearest-t)<.7)choose(nearest,Math.max(-6,Math.min(6,Math.round(v))));
            }else if(Math.abs(v)<1.5)choose(Math.round(t));
        });}
        return svg;
    }
    function graphBuilder(root,form){
        const time=el('select');time.setAttribute('aria-label','Time');times.forEach(t=>{const o=el('option',`${t} s`);o.value=t;time.append(o);});
        const tl=el('label','Time');tl.append(time);
        const vel=input('Velocity (m/s)',-6,6,1,0);
        const diagram=el('div',undefined,'applied-diagrams ap-single');
        const data=table(['Time (s)','Velocity (m/s)']);
        const choose=(t,v)=>{if(Number.isFinite(v)&&v>=-6&&v<=6)set(form,'v'+t,v);};
        const refresh=()=>{diagram.replaceChildren(graph(form,'graph',choose));data.rows(points(form).map(([t,v])=>[t,fmt(v)]));};
        const actions=el('div',undefined,'applied-controls');
        actions.append(tl,vel.wrap,button('Plot point',()=>choose(Number(time.value),vel.field.valueAsNumber),'primary'),button('Clear graph',()=>vkeys.forEach(k=>set(form,k,''))));
        vel.field.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();choose(Number(time.value),vel.field.valueAsNumber);}});
        root.append(actions,diagram,data.wrap);form.addEventListener('input',refresh);refresh();
    }
    function partition(root,form){
        const diagram=el('div',undefined,'applied-diagrams ap-single');
        const z=input('Mark time (s)',1,8,1,1);
        const status=el('p',undefined,'applied-readout');
        function choose(t){if(t>0&&t<4)set(form,'zero1',t);else if(t>6&&t<9)set(form,'zero2',t);else status.textContent='Mark a zero within the accelerating or decelerating segment.';}
        const actions=el('div',undefined,'applied-controls');actions.append(z.wrap,button('Mark crossing',()=>choose(z.field.valueAsNumber)),button('Remove markers',()=>{set(form,'zero1','');set(form,'zero2','');}));
        z.field.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();choose(z.field.valueAsNumber);}});
        function refresh(){diagram.replaceChildren(graph(form,'partition',choose));status.textContent=`Marked times: ${fmt(value(form,'zero1'))} s, ${fmt(value(form,'zero2'))} s. Calculate the numbered regions.`;}
        root.append(el('p','Click the time axis at both crossings, or enter their exact times. The numbered regions are created from your marks.'),actions,diagram,status);form.addEventListener('input',refresh);refresh();
    }
    function replay(root,form){
        const diagram=el('div',undefined,'applied-diagrams ap-single');
        const status=el('p','Check your prediction to enable the replay.','applied-readout');
        let frame=0;
        function draw(t,pts){
            const r=trajectory(pts,t),svg=canvas('Robot on a straight track',440,160),X=x=>28+(x+25)/65*384;
            line(svg,28,88,412,88);
            for(let x=-20;x<=35;x+=5){line(svg,X(x),83,X(x),93);label(svg,X(x),112,x);}
            point(svg,X(10),88,'ap-mark',4);
            shape(svg,'rect',{x:X(r.position)-9,y:62,width:18,height:22,rx:4,class:'ap-face'});
            label(svg,220,22,`Time ${fmt(t)} s · velocity ${fmt(velocityAt(pts,t))} m/s`);
            label(svg,220,143,`Position ${fmt(r.position)} m · distance ${fmt(r.distance)} m`);
            diagram.replaceChildren(svg);
            if(t>=9)status.textContent=`Replay complete: displacement ${fmt(r.signed)} m, distance ${fmt(r.distance)} m, position ${fmt(r.position)} m.`;
        }
        const run=button('Replay your graph',()=>{
            cancelAnimationFrame(frame);const pts=points(form);if(pts.some(p=>!Number.isFinite(p[1])))return;
            const start=performance.now();status.textContent='Running your constructed velocity profile…';
            function tick(now){const t=Math.min(9,(now-start)/450);draw(t,pts);if(t<9)frame=requestAnimationFrame(tick);}
            frame=requestAnimationFrame(tick);
        },'primary');run.disabled=true;
        form.addEventListener('applied-stage-change',e=>{run.disabled=!e.detail.complete;if(run.disabled){cancelAnimationFrame(frame);status.textContent='Check your prediction to enable the replay.';diagram.replaceChildren();}});
        root.append(run,diagram,status);
    }
    const widgets={box:designBox,calibrate,verify:verifyLadder,graph:graphBuilder,partition,replay};
    function bind(form){
        const stages=$$('.applied-stage',form), nav=$('.applied-stage-nav',form),accepted=stages.map(()=>false);
        let active=0,busy=false;
        const controls=$('.exercise-actions',form);
        const submit=$('button[type=submit]',form);
        const labels=stages.map(s=>$('h4',s).textContent.replace(/^\d+\. /,''));
        const navButtons=labels.map((title,i)=>button(`${i+1}. ${title}`,()=>{active=i;refresh();}));
        nav.append(...navButtons);
        function refresh(){
            stages.forEach((stage,i)=>{stage.hidden=i!==active;navButtons[i].disabled=busy||accepted.slice(0,i).some(v=>!v);navButtons[i].setAttribute('aria-current',i===active?'step':'false');navButtons[i].classList.toggle('ap-accepted',accepted[i]);});
            const complete=accepted.every(Boolean);
            submit.disabled=!complete||busy;
            if(controls)controls.classList.toggle('applied-final-ready',complete);
            form.dispatchEvent(new CustomEvent('applied-stage-change',{detail:{complete}}));
        }
        for(const [i,stage] of stages.entries()){
            const root=$('[data-applied-lab]',stage);if(root)widgets[root.dataset.appliedLab](root,form);
            const check=$('.applied-check-stage',stage),feedback=$('.applied-stage-feedback',stage);
            if(i>0)$('.applied-stage-actions',stage).prepend(button('Previous stage',()=>{active=i-1;refresh();}));
            check.addEventListener('click',async()=>{
                if(busy)return;
                const inputs=$$('input[name],select[name]',stage);
                const answers=Object.fromEntries(inputs.map(n=>[n.name,n.value]));
                if(inputs.some(n=>!n.value.trim())){feedback.textContent='Complete the mathematical answers and construction controls first.';feedback.className='applied-stage-feedback bad';return;}
                busy=true;check.disabled=true;refresh();feedback.textContent='Checking…';
                try{
                    const r=await fetch('/api/course/'+document.body.dataset.lesson+'/practice-step',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:form.dataset.exercise,key:'stage-'+(i+1),value:answers})});
                    const result=await r.json();if(!r.ok)throw Error(result.error||'Check failed.');
                    if(inputs.some(n=>n.value!==answers[n.name])){feedback.textContent='Answers changed. Check the stage again.';return;}
                    inputs.forEach(n=>{if(result.fields?.[n.name]===false)n.setAttribute('aria-invalid','true');else n.removeAttribute('aria-invalid');});
                    feedback.textContent=result.message;
                    feedback.className='applied-stage-feedback '+(result.correct?'good':'bad');
                    if(result.correct){accepted[i]=true;if(i<stages.length-1)active=i+1;}
                }catch(e){feedback.textContent=e.message;feedback.className='applied-stage-feedback bad';}
                finally{busy=false;check.disabled=false;refresh();}
            });
        }
        form.addEventListener('input',e=>{
            if(!e.target.name)return;
            const stage=e.target.closest('.applied-stage');if(!stage)return;
            const i=stages.indexOf(stage);
            for(let j=i;j<accepted.length;j++)accepted[j]=false;
            if(active>i)active=i;
            $('.applied-stage-feedback',stage).textContent='';
            refresh();
        });
        form.addEventListener('submit',e=>{if(!accepted.every(Boolean)){e.preventDefault();e.stopImmediatePropagation();}},true);
        refresh();
    }
    document.addEventListener('DOMContentLoaded',()=>document.querySelectorAll('.applied-workspace').forEach(bind));
})();
