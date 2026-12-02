(function () {
    const M = window.RotationWorkshopModel;
    const $ = (root, s) => root.querySelector(s);
    const el = (tag, text, cls) => {
        const n = document.createElement(tag);
        if (text !== undefined) n.textContent = text;
        if (cls) n.className = cls;
        return n;
    };
    function button(text, fn, primary = false) {
        const b = el('button',text,primary?'primary':'secondary');
        b.type='button'; b.addEventListener('click',fn); return b;
    }
    const fmt = n => String(Number(n.toFixed(6)));
    function set(form,key,value) {
        const f=form.elements.namedItem(key); f.value=value; f.dispatchEvent(new Event('input',{bubbles:true}));
    }
    function table(root, headers, rows) {
        const t=el('table',undefined,'lesson-table rw-data'), head=el('thead'), tr=el('tr');
        headers.forEach(x=>tr.append(el('th',x)));head.append(tr);t.append(head);
        const body=el('tbody');
        rows.forEach(row=>{const r=el('tr');row.forEach(x=>{const c=el('td');if(x instanceof Node)c.append(x);else c.textContent=x;r.append(c)});body.append(r)});
        t.append(body);root.replaceChildren(t);
    }
    const NS='http://www.w3.org/2000/svg';
    function drawProfile(host, profile, sample, opts={}) {
        const svg=document.createElementNS(NS,'svg');svg.setAttribute('viewBox','0 0 340 245');svg.setAttribute('role','img');svg.setAttribute('aria-label','Axial profile with rotation axis and selected cross-section');
        const horizontal=!!opts.horizontal, X=t=>82+t*44, Y=t=>211-t*44;
        function node(tag,attrs,text){const n=document.createElementNS(NS,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(text!==undefined)n.textContent=text;svg.append(n);return n;}
        function p(t,r){return horizontal?[X(t),Y(r)]:[X(r),Y(t)]}
        function line(a,b,cls){node('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],class:cls})}
        for(let t=0;t<=4;t++){line(p(t,-.35),p(t,4.15),'rv-grid');const [x,y]=p(t,-.55);node('text',{x,y,'text-anchor':'middle'},String(t))}
        for(let r=0;r<=4;r++){line(p(0,r),p(4,r),'rv-grid');const [x,y]=p(0,r);node('text',{x:horizontal?x-16:x,y:horizontal?y+4:y+16,'text-anchor':'middle'},String(r))}
        const intervals=opts.bands||[{lo:0,hi:4}];
        for(const b of intervals){const ts=Array.from({length:opts.bands?2:65},(_,i)=>b.lo+(b.hi-b.lo)*i/(opts.bands?1:64));const fn=opts.bands?()=>[b.inner,b.outer]:profile;const coords=[...ts.map(t=>p(t,fn(t)[1])),...ts.slice().reverse().map(t=>p(t,fn(t)[0]))];node('polygon',{points:coords.map(a=>a.join(',')).join(' '),class:'rv-region'});for(const i of [0,1])node('polyline',{points:ts.map(t=>p(t,fn(t)[i]).join(',')).join(' '),class:'rv-boundary'});}
        line(p(-.15,0),p(4.2,0),'rv-rotation-axis');
        if(Number.isFinite(sample)){const [r,R]=profile(sample);line(p(sample,0),p(sample,R),'rv-guide-line');line(p(sample,r),p(sample,R),'rv-slice');}
        for(const t of opts.cuts||[]){line(p(t,0),p(t,profile(t)[1]),'rv-guide-line')}
        node('text',{x:12,y:19,class:'rv-axis-label'},horizontal?'Rotation axis: x':'Rotation axis: y');
        node('text',{x:325,y:235,'text-anchor':'end'},'cm');
        if(opts.onPick){
            svg.classList.add('rw-clickable');
            svg.addEventListener('click',e=>{
                const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;
                const local=pt.matrixTransform(svg.getScreenCTM().inverse());
                const t=horizontal?(local.x-82)/44:(211-local.y)/44;
                if(t>=-.1&&t<=4.1&&local.x>=65&&local.x<=270&&local.y>=25&&local.y<=220)opts.onPick(Math.max(0,Math.min(4,t)));
            });
        }
        host.replaceChildren(svg);
    }
    function view(form,kind,initial) {
        const root=$(form,'[data-rw-view]'), plane=el('div',undefined,'rw-plane'), plot=el('div'), right=el('div'), viewer=window.createRevolutionViewer(kind,{...initial,workshop:true});
        plane.append(el('h4','Axial profile (2D)'),plot);right.append(el('h4','Solid and cross-section (3D)'),viewer.root);root.append(plane,right);
        return {plot,viewer};
    }
    function reconstruct(form) {
        const base=y=>[0,M.reconstructionRadius(y)];let sample=0,mode='scan',candidate=null;
        const {plot,viewer}=view(form,'disk',{end:4,profile:base,sample});
        const controls=$(form,'[data-rw-controls]'), tab=$(form,'[data-rw-table]'), select=el('select'); select.setAttribute('aria-label','Height to measure');
        for(let y=0;y<=4;y++){const o=el('option',`y = ${y} cm`);o.value=String(y);select.append(o)}
        const info=el('p',undefined,'rw-status');info.setAttribute('aria-live','polite');
        const caption=el('p','Showing the scanned object.','rw-status');
        const scan=button('Show scan',()=>{mode='scan';refresh()});
        const preview=button('Preview my model',()=>{
            try {
                const source=form.elements.radius.value.trim();if(!source)throw Error('Enter a radius function first.');
                if (/x/i.test(source)) throw Error('Use y, the height coordinate, as the variable.');
                const f=window.AxionExpression.compile(source.replace(/y/g,'x').replace(/²/g,'^2').replace(/³/g,'^3'));
                const a=f(0),b=(f(4)-a)/4;
                if(![a,b].every(Number.isFinite)||a<0||a>4||a+4*b<0||a+4*b>4||Array.from({length:65},(_,i)=>i/16).some(y=>Math.abs(f(y)-(a+b*y))>1e-7||!Number.isFinite(f(y))))throw Error('Use a linear radius between 0 and 4 cm at all heights.');
                candidate=y=>[0,a+b*y];mode='model';refresh();caption.textContent='Showing your reconstructed model. Switch to Show scan to compare.';
            } catch(e) {caption.textContent=e.message;}
        });
        function stations(){return [...new Set(form.elements.stations.value.split(',').filter(v=>/^[0-4]$/.test(v)).map(Number))].sort((a,b)=>a-b)}
        function refresh(){const profile=mode==='model'&&candidate?candidate:base;drawProfile(plot,profile,sample,{onPick:t=>{sample=Math.round(t);select.value=String(sample);refresh()}});viewer.update({end:4,profile,sample});scan.setAttribute('aria-pressed',String(mode==='scan'));preview.setAttribute('aria-pressed',String(mode==='model'));caption.textContent=mode==='scan'?'Showing the scanned object.':'Showing your reconstructed model.';const ys=stations();info.textContent=ys.length?`${ys.length} distinct sections recorded.`:'No measurements recorded yet.';table(tab,['Height y (cm)','Measured radius (cm)','Your model radius (cm)'],ys.map(y=>[fmt(y),fmt(M.reconstructionRadius(y)),candidate?fmt(candidate(y)[1]):'—']));}
        select.onchange=()=>{sample=Number(select.value);refresh()};
        controls.append(el('label','Measurement height'),select,button('Measure & record',()=>{mode='scan';set(form,'stations',[...new Set([...stations(),sample])].sort((a,b)=>a-b).join(','));refresh()},true),button('Clear measurements',()=>{set(form,'stations','');refresh()}));
        const actions=el('div',undefined,'rw-controls');actions.append(scan,preview);plot.after(controls,info,actions,caption);const nearAnswer=button('Preview entered radius in 3D',()=>{preview.click();caption.scrollIntoView({block:'nearest',behavior:'smooth'})});$(form,'.rw-answers').after(nearAnswer);
        form.addEventListener('input',e=>{if(e.target===form.elements.radius){candidate=null;mode='scan';refresh()}else if(e.target===form.elements.stations)refresh()});
        refresh();
    }
    function component(form) {
        let sample=.5,comparison=window.WorkshopUI?.read?.('axion-notebook-spacer-comparison',null)||null;
        const {plot,viewer}=view(form,'washer',{end:4,profile:()=>[1,2]});
        const controls=$(form,'[data-rw-controls]'), status=$(form,'[data-rw-constraints]'), tab=$(form,'[data-rw-table]');
        const radii=()=>['left','middle','right'].map(k=>form.elements[k].value.trim()?Number(form.elements[k].value):NaN);
        const choose=el('select');choose.setAttribute('aria-label','Band to inspect');['Left band','Middle band','Right band'].forEach((s,i)=>{const o=el('option',s);o.value=String(i);choose.append(o)});
        choose.onchange=()=>{sample=[.5,2,3.5][Number(choose.value)];refresh()};
        function refresh(){const r=radii(),result=M.component(r), valid=r.every(v=>Number.isFinite(v)&&v>=1.5&&v<=3.5);status.replaceChildren();const lines=[['Outside radius and wall thickness',result?.walls],['Raised middle band',result?.shoulder]];for(const [label,ok] of lines){const p=el('p',`${ok?'Met':'Not met'} — ${label}`,ok?'rw-good':'rw-bad');status.append(p)}
            if(valid){const bands=M.bands(r),profile=t=>[1,r[t<1?0:t<3?1:2]];drawProfile(plot,profile,sample,{horizontal:true,bands,onPick:t=>{const i=t<1?0:t<3?1:2;choose.value=String(i);sample=[.5,2,3.5][i];refresh()}});viewer.update({end:4,profile,bands,sample})}else{plot.replaceChildren(el('p','Enter all three radii in the permitted range to update the model.','rw-status'));viewer.update({end:4,profile:()=>[1,1.5]});}
            const rows=[['Current',...r.map(x=>Number.isFinite(x)?fmt(x):'—'),valid?'Calculate below':'Incomplete']];if(comparison)rows.push(['Saved comparison',...comparison.map(fmt),fmt(M.component(comparison).total)+'π']);table(tab,['Design','Left R','Middle R','Right R','Material (cm³)'],rows);save.disabled=!valid;
        }
        const save=button('Save comparison',()=>{const r=radii();if(!r.every(v=>Number.isFinite(v)&&v>=1.5&&v<=3.5))return;comparison=r;window.WorkshopUI?.save?.('axion-notebook-spacer-comparison',r);refresh()});
        controls.append(choose,save,button('Restore saved radii',()=>{if(!comparison)return;['left','middle','right'].forEach((k,i)=>set(form,k,comparison[i]));refresh()}),button('Clear comparison',()=>{comparison=null;window.WorkshopUI?.save?.('axion-notebook-spacer-comparison',null);refresh()}));
        const chooseLabel=el('label','Inspect band');chooseLabel.append(choose);plot.after(chooseLabel);$(form,'[data-rw-view]').before($(form,'.rw-design-fields'),status);form.addEventListener('input',e=>{if(['left','middle','right'].includes(e.target.name))refresh()});refresh();
    }
    function survey(form){const profile=t=>[0,Math.sqrt(M.scanArea(t))];let selected=0;const {plot,viewer}=view(form,'disk',{end:4,profile,sample:1});const tab=$(form,'[data-rw-table]'),controls=$(form,'[data-rw-controls]');const cut=el('select');cut.setAttribute('aria-label','Cut height');for(let i=1;i<16;i++){if(i===8)continue;const o=el('option',fmt(i/4)+' cm');o.value=String(i/4);cut.append(o)}
        const info=el('p',undefined,'rw-status');info.setAttribute('aria-live','polite');
        function points(){return M.partition(form.elements.partition.value)||[0,2,4]}
        function change(p){set(form,'partition',p.join(','));selected=Math.min(selected,p.length-2);refresh()}
        const add=button('Add cut',()=>{const p=points(),x=Number(cut.value);if(!p.includes(x)&&p.length<9)change([...p,x].sort((a,b)=>a-b))},true);
        const remove=button('Remove cut',()=>{const x=Number(cut.value);change(points().filter(t=>t!==x))});
        controls.append(el('label','Cut position'),cut,add,remove,button('Reset partition',()=>change([0,2,4])));controls.after(info);
        table($(form,'[data-rw-coarse]'),['Interval (cm)','Midpoint (cm)','Width (cm)','Area / π (cm²)'],M.samples([0,2,4]).map(p=>[`[${p.lo}, ${p.hi}]`,fmt(p.mid),fmt(p.width),fmt(p.area)]));
        function refresh(){const p=points(),rows=M.samples(p);selected=Math.min(selected,rows.length-1);const sample=rows[selected].mid;drawProfile(plot,profile,sample,{cuts:p.slice(1,-1),onPick:t=>{const x=Math.round(t*4)/4;if(x>0&&x<4&&x!==2){cut.value=String(x);refresh();}}});viewer.update({end:4,profile,sample});info.textContent=`${rows.length} of 8 measurement intervals · selected midpoint ${fmt(sample)} cm`;table(tab,['Interval (cm)','Midpoint (cm)','Width (cm)','Area / π (cm²)','Inspect'],rows.map((q,i)=>{const b=button(i===selected?'Selected':'View disk',()=>{selected=i;refresh()});b.setAttribute('aria-pressed',String(i===selected));return [`[${q.lo}, ${q.hi}]`,fmt(q.mid),fmt(q.width),fmt(q.area),b]}));add.disabled=p.length>=9||p.includes(Number(cut.value));remove.disabled=!p.includes(Number(cut.value));}
        plot.after(controls,info);cut.onchange=refresh;form.addEventListener('input',e=>{if(e.target===form.elements.partition)refresh()});refresh();
    }
    document.addEventListener('DOMContentLoaded',()=>{for(const form of document.querySelectorAll('[data-rotation-workshop]')){
        const id=form.dataset.rotationWorkshop;({ 'reconstruct-solid':reconstruct,'design-spacer':component,'survey-volume':survey }[id])(form);
        const W=window.WorkshopUI; if(W?.mathNotebook){const key='axion-notebook-'+id;let rows=W.read(key,[]);const details=el('details',undefined,'rw-notebook');details.append(el('summary','Calculation notebook (optional)'));const nb=W.mathNotebook(()=>rows,v=>{rows=v;W.save(key,v)});details.append(nb.element);$(form,'.rw-answers').before(details);}
    }});
})();
