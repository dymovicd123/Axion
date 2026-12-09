(function (root, factory) {
    const api = factory(typeof module === 'object' && module.exports ? require('./expression') : root.AxionExpression,
        typeof module === 'object' && module.exports ? require('./notebook-notation') : root.NotebookNotation);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.QuadraticCourseTools = api;
})(globalThis, function (Expression, Notation) {
    function number(text) {
        const ast = Expression.parse(Notation.normalize(String(text)), []);
        function evaluate(n) {
            if (n.type === 'number') return n.value;
            if (n.type === 'unary') return (n.op === '-' ? -1 : 1) * evaluate(n.child);
            if (n.type === 'call' && n.name === 'sqrt') return Math.sqrt(evaluate(n.argument));
            if (n.type !== 'binary') throw Error('Enter a numerical expression.');
            const a = evaluate(n.left), b = evaluate(n.right);
            if (n.op === '+') return a + b;
            if (n.op === '-') return a - b;
            if (n.op === '*') return a * b;
            if (n.op === '/') return a / b;
            if (n.op === '^') return a ** b;
            throw Error('Unsupported operation.');
        }
        const value = evaluate(ast);
        if (!Number.isFinite(value)) throw Error('Enter a finite real number.');
        return value;
    }
    function quadratic(a, b, c) {
        if (![a, b, c].every(Number.isFinite) || a === 0) throw Error('The leading coefficient must be nonzero.');
        const D = b * b - 4 * a * c, h = -b / (2 * a), k = -D / (4 * a);
        const roots = D < 0 ? [] : D === 0 ? [h] : [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)].sort((a,b)=>a-b);
        return { D, h, k, roots: roots.map(x => x === 0 ? 0 : x) };
    }
    function intervals(text) {
        const s = String(text).trim().replace(/−/g, '-');
        if (/^(empty|none|∅|\{\})$/i.test(s)) return [];
        if (/^(all|all real numbers|R|ℝ)$/i.test(s)) return [{ lo:-Infinity, hi:Infinity, left:false, right:false }];
        function endpoint(t) {
            if (/^\+?(inf(?:inity)?|∞)$/i.test(t.trim())) return Infinity;
            if (/^-(inf(?:inity)?|∞)$/i.test(t.trim())) return -Infinity;
            return number(t);
        }
        return s.split(/\s*(?:∪|\bunion\b|U)\s*/i).map(piece => {
            const single = piece.match(/^\{([^{}]+)\}$/);
            if (single) {
                const n = endpoint(single[1]);
                if (!Number.isFinite(n)) throw Error('Infinity is not a point.');
                return {lo:n,hi:n,left:true,right:true};
            }
            const m = piece.match(/^([\[(])([^,]+),([^,]+)([\])])$/);
            if (!m) throw Error('Use interval notation, for example (−2, 3].');
            const lo = endpoint(m[2]), hi = endpoint(m[3]), left = m[1] === '[', right = m[4] === ']';
            if (lo > hi || (lo === hi && (!left || !right)) || lo === Infinity || hi === -Infinity || (lo === -Infinity && left) || (hi === Infinity && right)) throw Error('Check the order and inclusion of the endpoints.');
            return {lo,hi,left,right};
        }).sort((a,b)=>a.lo-b.lo).reduce((out,p) => {
            const last = out.at(-1);
            if (!last || p.lo > last.hi || (p.lo === last.hi && !p.left && !last.right)) out.push({...p});
            else {
                if (p.lo === last.lo) last.left ||= p.left;
                if (p.hi > last.hi) {last.hi=p.hi;last.right=p.right;}
                else if (p.hi===last.hi) last.right ||= p.right;
            }
            return out;
        }, []);
    }
    const fmt = n => String(Number(n.toPrecision(7))).replace(/-/g,'−');
    const $ = id => document.getElementById(id);
    function element(tag, text, cls) {
        const e = document.createElement(tag);
        if (text !== undefined) e.textContent = text;
        if (cls) e.className = cls;
        return e;
    }
    function svgNode(tag, attrs, text) {
        const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
        Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,String(v)));
        if (text !== undefined) e.textContent = text;
        return e;
    }
    function drawSet(target, parts, domain) {
        const ends = parts.flatMap(p=>[p.lo,p.hi]).filter(Number.isFinite);
        const lo = domain ? domain[0] : Math.min(-2,...ends), hi = domain ? domain[1] : Math.max(2,...ends);
        const pad = domain ? 0 : (hi-lo)*.22, min=lo-pad,max=hi+pad;
        const px = x => 35+(x-min)/(max-min)*490;
        const svg = svgNode('svg',{viewBox:'0 0 560 75',role:'img','aria-label':'Number line of the entered solution set'});
        svg.append(svgNode('path',{d:'M25 33H535 M31 28L25 33 31 38 M529 28L535 33 529 38',fill:'none',stroke:'var(--axis)','stroke-width':1.5}));
        for(const x of [...new Set([...ends,...(min<0&&max>0?[0]:[])])]) {
            if(x<min||x>max) continue;
            svg.append(svgNode('path',{d:`M${px(x)} 28v11`,stroke:'var(--axis)'}),svgNode('text',{x:px(x),y:59,'text-anchor':'middle',fill:'var(--ink)','font-size':12},fmt(x)));
        }
        for(const p of parts) {
            const l=p.lo===-Infinity?25:px(p.lo),r=p.hi===Infinity?535:px(p.hi);
            svg.append(svgNode('path',{d:`M${l} 33H${r}`,stroke:'var(--accent)','stroke-width':5,'stroke-linecap':'round'}));
            if(p.lo===-Infinity)svg.append(svgNode('path',{d:'M36 25L25 33 36 41',stroke:'var(--accent)',fill:'none','stroke-width':3}));
            else svg.append(svgNode('circle',{cx:l,cy:33,r:5.5,fill:p.left?'var(--accent)':'var(--paper)',stroke:'var(--accent)','stroke-width':2}));
            if(p.hi===Infinity)svg.append(svgNode('path',{d:'M524 25L535 33 524 41',stroke:'var(--accent)',fill:'none','stroke-width':3}));
            else svg.append(svgNode('circle',{cx:r,cy:33,r:5.5,fill:p.right?'var(--accent)':'var(--paper)',stroke:'var(--accent)','stroke-width':2}));
        }
        if(!parts.length)svg.append(svgNode('text',{x:280,y:17,'text-anchor':'middle',fill:'var(--muted)','font-size':12},'Empty set — no selected inputs'));
        target.replaceChildren(svg);
    }
    function bindSets() {
        document.querySelectorAll('input[name="solution"]').forEach(input=>{
            const box=element('div',undefined,'quad-set-preview');
            const label=element('p','Your set on a number line','small'), diagram=element('div'), status=element('p','','small');
            status.setAttribute('role','status');box.append(label,diagram,status);
            input.closest('.fields').after(box);
            function draw(){
                diagram.replaceChildren();
                if(!input.value.trim()){status.textContent='Enter your set or use the interval builder to see its meaning.';return;}
                try{const p=intervals(input.value);drawSet(diagram,p);status.textContent='Filled endpoints are included; open endpoints are excluded. This shows your notation, not whether the answer is correct.';}
                catch(e){status.textContent=e.message;}
            }
            input.addEventListener('input',draw);draw();
        });
        if($('intersection-example')) for(const [label,set] of [['First condition','[-3,3]'],['Second condition','(1,inf)'],['Intersection','(1,3]']]){
            const row=element('div',undefined,'quad-set-preview'),svg=element('div');row.append(element('strong',label),svg);drawSet(svg,intervals(set),[-5,5]);$('intersection-example').append(row);
        }
    }
    function graph(target, fn, h, points=[], guides=[], onClick, xRange) {
        const xs = points.map(p=>p.x), xmin=xRange?xRange[0]:Math.min(-3,h-2,...xs.map(x=>x-1)), xmax=xRange?xRange[1]:Math.max(3,h+2,...xs.map(x=>x+1));
        if(Math.max(Math.abs(xmin),Math.abs(xmax))>1e5)throw Error('Choose smaller coefficients or inputs for the graph.');
        const values=[0,fn(xmin),fn(xmax),fn(h),...points.map(p=>p.y),...guides.flatMap(g=>[g[1],g[3]])];
        const min=Math.min(...values), max=Math.max(...values), pad=Math.max(1,(max-min)*.12);
        QuadraticFoundations.plot(target,[{f:fn}],{xmin,xmax,ymin:min-pad,ymax:max+pad},points,guides,onClick);
    }
    function bindRoots() {
        if(!$('root-explorer'))return;
        let model;
        function inspect(){
            try{
                const [a,b,c]=['root-a','root-b','root-c'].map(id=>number($(id).value));
                if(Math.max(Math.abs(a),Math.abs(b),Math.abs(c))>1000 || Math.abs(a)<.001)throw Error('For this graph, use |a| ≥ 0.001 and coefficients of magnitude at most 1000.');
                const q=quadratic(a,b,c),fn=x=>a*x*x+b*x+c;
                const points=q.roots.map((x,i)=>({x,y:0,label:`Root ${i+1}: ${fmt(x)}`}));points.push({x:q.h,y:q.k,label:`Vertex (${fmt(q.h)}, ${fmt(q.k)})`});
                graph($('root-plot'),fn,q.h,points);
                model={a,b,c,...q,fn};
                $('root-equation').replaceChildren(Notation.display(`${a}x^2+(${b})x+(${c})=0`));
                $('root-report').replaceChildren(element('strong',`${q.roots.length} distinct real root${q.roots.length===1?'':'s'}`),element('p',`D = (${fmt(b)})² − 4(${fmt(a)})(${fmt(c)}) = ${fmt(q.D)}. Vertex: (${fmt(q.h)}, ${fmt(q.k)}).`),element('p',q.D>0?'Two intersections. Graph labels are approximate: use the quadratic formula for exact values.':q.D===0?'The graph touches the x-axis at the vertex.':'The graph does not meet the x-axis.'));
                $('root-result').textContent='';$('root-check').disabled=false;
            }catch(e){model=null;$('root-report').textContent=e.message;$('root-plot').replaceChildren();$('root-equation').replaceChildren();$('root-check').disabled=true;}
        }
        for(const id of ['root-a','root-b','root-c']) $(id).addEventListener('input',()=>{model=null;$('root-check').disabled=true;$('root-report').textContent='Coefficients changed. Inspect the new equation.';});
        $('root-inspect').addEventListener('click',inspect);
        $('root-check').addEventListener('click',()=>{
            try{if(!model)throw Error('Inspect the equation first.');const x=number($('root-candidate').value),y=model.fn(x);const ok=Math.abs(y)<1e-8; $('root-result').textContent=`f(${fmt(x)}) = (${fmt(model.a)})(${fmt(x)})² + (${fmt(model.b)})(${fmt(x)}) + (${fmt(model.c)}) ≈ ${fmt(y)}. ${ok?'The residual is numerically zero.':'This is not a root (the residual is nonzero).'}`;}catch(e){$('root-result').textContent=e.message;}
        });inspect();
    }
    function bindSigns(){
        if(!$('sign-explorer'))return;
        function draw(){
            try{
                const [a,r,s,x]=['sign-a','sign-r1','sign-r2','sign-x'].map(id=>number($(id).value));
                if(a===0||[a,r,s,x].some(v=>Math.abs(v)>100))throw Error('Use a nonzero leading coefficient and values between −100 and 100.');
                const f=t=>a*(t-r)*(t-s), h=(r+s)/2;
                const points=[...new Set([r,s])].map(t=>({x:t,y:0,label:`Root ${fmt(t)}`}));
                if(x!==r&&x!==s)points.push({x,y:f(x),label:`Test (${fmt(x)}, ${fmt(f(x))})`,active:true});
                graph($('sign-explore-graph'),f,h,points,[],v=>{$('sign-x').value=v;draw();});
                $('sign-model').replaceChildren(Notation.display(`${a}(x-(${r}))(x-(${s}))`));
                $('sign-report').replaceChildren(element('strong',`f(${fmt(x)}) = ${fmt(f(x))}: ${f(x)>0?'positive':f(x)<0?'negative':'zero'}`),element('p',`Factors: x − r₁ = ${fmt(x-r)}, x − r₂ = ${fmt(x-s)}. Multiply their signs and the sign of a.`));
            }catch(e){$('sign-report').textContent=e.message;$('sign-explore-graph').replaceChildren();$('sign-model').replaceChildren();}
        }
        $('sign-apply').addEventListener('click',draw);$('sign-test').addEventListener('click',draw);draw();
    }
    function bindRectangle(){
        if(!$('rectangle-lab'))return;
        const measurements=new Map();const input=$('rect-width');
        function draw(){
            const x=Number(input.value);
            if(!input.value.trim()||!Number.isFinite(x)||x<0||x>20){$('rect-measure').textContent='Choose a width from 0 to 20 m.';$('rect-drawing').replaceChildren();return null;}
            const l=20-x,A=x*l,svg=svgNode('svg',{viewBox:'0 0 560 250',role:'img','aria-label':`Rectangle with width ${x} and length ${l} metres`});
            const w=l*10,h=x*10,X=280-w/2,Y=125-h/2;
            svg.append(svgNode('rect',{x:X,y:Y,width:w,height:h,fill:'var(--accent-soft)',stroke:'var(--accent)','stroke-width':2}),svgNode('text',{x:280,y:Y-9,'text-anchor':'middle',fill:'var(--ink)'},`${fmt(l)} m`),svgNode('text',{x:X+w+10,y:125,'dominant-baseline':'middle',fill:'var(--ink)'},`${fmt(x)} m`));
            $('rect-drawing').replaceChildren(svg);$('rect-measure').textContent=`Length = 20 − ${fmt(x)} = ${fmt(l)} m. Area = ${fmt(x)} × ${fmt(l)} = ${fmt(A)} m². ${x===0||x===20?'Degenerate boundary.':'Perimeter = 40 m.'}`;
            QuadraticFoundations.plot($('rect-graph'),[{f:t=>t*(20-t)}],{xmin:0,xmax:20,ymin:0,ymax:110},[...measurements.values()].map(m=>({x:m[0],y:m[2],label:fmt(m[2])})).concat([{x,y:A,active:true}]));
            return [x,l,A];
        }
        function table(){const t=element('table',undefined,'math-table quad-table');const tr=t.createTHead().insertRow();['Width (m)','Length (m)','Area (m²)'].forEach(h=>tr.append(element('th',h)));const body=t.createTBody();[...measurements.values()].sort((a,b)=>a[0]-b[0]).forEach(m=>{const row=body.insertRow();m.forEach(v=>row.insertCell().textContent=fmt(v));});$('rect-records').replaceChildren(t);}
        input.addEventListener('input',draw);$('rect-record').addEventListener('click',()=>{const m=draw();if(m){measurements.set(m[0],m);table();draw();}});$('rect-clear').addEventListener('click',()=>{measurements.clear();table();draw();});draw();
    }
    function bindDesign(){
        if(!$('trajectory-helper'))return;
        let coeff;
        $('design-a').addEventListener('input',()=>{coeff=null;$('design-use').disabled=true;$('design-equation').textContent='';});
        $('design-derive').addEventListener('click',()=>{
            try{const p=WorkshopMath.coefficients(Notation.normalize($('design-a').value));if(p.length!==1||WorkshopMath.num(p[0])>=0)throw Error('Enter a negative rational constant.');const a=p[0], b=WorkshopMath.plus([WorkshopMath.rational(1n,8n)],[WorkshopMath.mul(WorkshopMath.rational(-8n),a)])[0];coeff=[WorkshopMath.ratText(a),WorkshopMath.ratText(b),'2'];$('design-equation').replaceChildren(document.createTextNode('Your fixed-point model: '),Notation.display(`${coeff[0]}x^2+(${coeff[1]})x+2`),document.createTextNode('. The two fixed points are satisfied algebraically. Check the remaining requirements in the preview.'));$('design-use').disabled=false;}
            catch(e){coeff=null;$('design-equation').textContent=e.message;$('design-use').disabled=true;}
        });
        $('design-use').addEventListener('click',()=>{if(!coeff)return;const form=$('trajectory-helper').closest('form');['a','b','c'].forEach((k,i)=>{form.elements[k].value=coeff[i];form.elements[k].dispatchEvent(new Event('input',{bubbles:true}));});$('trajectory-graph').scrollIntoView({block:'nearest'});});
    }
    function bind(){
        document.querySelectorAll('[data-notation]').forEach(el=>el.replaceChildren(Notation.display(el.dataset.notation)));
        bindSets();bindRoots();bindSigns();bindRectangle();bindDesign();
        if($('downward-graph'))graph($('downward-graph'),x=>-x*x+3*x+4,1.5,[{x:-1,y:0,label:'−1'},{x:4,y:0,label:'4'}]);
        const f=t=>-5*t*t+10*t+15;
        if($('flight-example'))graph($('flight-example'),f,1,[{x:0,y:15,label:'Start'},{x:1,y:20,label:'Peak'},{x:3,y:0,label:'Landing'}],[],undefined,[0,3]);
        if($('threshold-example'))graph($('threshold-example'),f,1,[{x:0,y:15,label:'t = 0'},{x:2,y:15,label:'t = 2'}],[[0,15,3,15]],undefined,[0,3]);
    }
    return {number,quadratic,intervals,bind};
});
