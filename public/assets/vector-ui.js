(function () {
    const M = window.VectorMath;
    const ns = 'http://www.w3.org/2000/svg';
    const make = (tag, text, cls) => { const n = document.createElement(tag); if (text !== undefined)
        n.textContent = text; if (cls)
        n.className = cls; return n; };
    function svgNode(tag, attrs = {}, text) { const el = document.createElementNS(ns, tag); for (const [key, value] of Object.entries(attrs))
        el.setAttribute(key, value); if (text !== undefined)
        el.textContent = text; return el; }
    const fmt = n => Math.abs(n) < 1e-9 ? '0' : Number(n.toFixed(4)).toString().replace(/-/g, '−');
    const tuple = a => '⟨' + a.map(fmt).join(', ') + '⟩';
    const palette = ['#3478bc', '#bc772b', '#218567', '#9a58a9'];
    function value(input) {
        const raw = input?.value.trim().replace(/−/g, '-');
        if (!raw)
            return NaN;
        const n = Number(raw);
        if (Number.isFinite(n))
            return n;
        const m = raw.match(/^\(?([+-]?\d+)\)?\s*\/\s*\(?([+-]?\d+)\)?$/);
        return m && Number(m[2]) ? Number(m[1]) / Number(m[2]) : NaN;
    }
    function button(text, fn, parent) { const b = make('button', text, 'secondary'); b.type = 'button'; b.addEventListener('click', fn); parent.append(b); return b; }
    function drawGrid(host, kind, cfg) {
        const svg = svgNode('svg', { viewBox: '0 0 620 370', role: 'img', 'aria-label': kind === 'route' ? 'Coordinate grid for choosing waypoint W' : 'Vector diagram' });
        let arrows = cfg.arrows || [], points = cfg.points || [], segments = cfg.segments || [];
        if (kind === 'projection') {
            const projection = M.project(cfg.v, cfg.u);
            arrows = [{ tail: [0, 0], head: cfg.v, label: 'v' }, { tail: [0, 0], head: projection, label: 'projᵤ v' }, { tail: projection, head: cfg.v, label: 'remainder' }];
            segments = [[[0, 0], M.scale(cfg.u, 2.2)]];
            points = [];
        }
        const route = kind === 'route', bounds = cfg.bounds || (route ? [-5, 5, -1, 8] : [-5, 5, -5, 5]), [xmin, xmax, ymin, ymax] = bounds;
        // A uniform scale is necessary: unequal x and y scales distort angles and lengths.
        const k = Math.min(560 / (xmax - xmin), 310 / (ymax - ymin)), ox = 310 - (xmin + xmax) * k / 2, oy = 180 + (ymin + ymax) * k / 2;
        const x = n => ox + n * k, y = n => oy - n * k;
        let lines = svgNode('g');
        svg.append(lines);
        const step = Math.max(1, Math.ceil(Math.max(xmax-xmin,ymax-ymin)/10));
        for (let i = xmin; i <= xmax; i+=step) {
            lines.append(svgNode('line', { x1: x(i), x2: x(i), y1: y(ymin), y2: y(ymax), class: i === 0 ? 'v-axis' : 'v-grid' }));
            lines.append(svgNode('text', { x: x(i), y: y(ymin) + 17, 'text-anchor': 'middle' }, String(i)));
        }
        for (let i = ymin; i <= ymax; i+=step) {
            lines.append(svgNode('line', { x1: x(xmin), x2: x(xmax), y1: y(i), y2: y(i), class: i === 0 ? 'v-axis' : 'v-grid' }));
            lines.append(svgNode('text', { x: x(xmin) - 12, y: y(i) + 4, 'text-anchor': 'end' }, String(i)));
        }
        lines.append(svgNode('text', { x: x(xmax) + 17, y: y(0) + 4 }, 'x'), svgNode('text', { x: x(0) + 8, y: y(ymax) - 8 }, 'y'));
        const group = svgNode('g');
        svg.append(group);
        function line(a, b, cls = 'v-dash', color) { group.append(svgNode('line', { x1: x(a[0]), y1: y(a[1]), x2: x(b[0]), y2: y(b[1]), class: cls, ...(color ? { stroke: color } : {}) })); }
        function mark(p, label, color = '#3478bc') {
            group.append(svgNode('circle', { cx: x(p[0]), cy: y(p[1]), r: 4.8, fill: color, stroke: 'var(--paper)', 'stroke-width': 1.8 }));
            if (label)
                group.append(svgNode('text', { x: x(p[0]) + 8, y: y(p[1]) - 9, class: 'v-label' }, label));
        }
        function arrow(a, b, label, color) {
            const xa = x(a[0]), ya = y(a[1]), xb = x(b[0]), yb = y(b[1]), len = Math.hypot(xb - xa, yb - ya);
            if (len < .01) {
                mark(a, label, color);
                return;
            }
            const dx = (xb - xa) / len, dy = (yb - ya) / len;
            group.append(svgNode('line', { x1: xa, y1: ya, x2: xb, y2: yb, stroke: color, 'stroke-width': 2.8, 'stroke-linecap': 'round' }));
            group.append(svgNode('path', { d: `M${xb} ${yb} L${xb - 11 * dx + 4 * dy} ${yb - 11 * dy - 4 * dx} L${xb - 11 * dx - 4 * dy} ${yb - 11 * dy + 4 * dx} Z`, fill: color }));
            if (label)
                group.append(svgNode('text', { x: (xa + xb) / 2 + 9, y: (ya + yb) / 2 - 9, class: 'v-label' }, label));
        }
        host.replaceChildren(svg);
        if (!route) {
            segments.forEach(([a, b]) => line(a, b));
            arrows.forEach((a, i) => arrow(a.tail, a.head, a.label, kind === 'projection' ? palette[[0, 2, 3][i]] : palette[i % palette.length]));
            points.forEach(p => mark(p.slice(0, 2), p[2]));
            if (kind === 'projection')
                host.append(make('p', 'Green: projection onto direction u (dashed line). Purple: the perpendicular remainder.', 'vector-caption'));
            return;
        }
        const form = host.closest('form'), inputs = ['a1', 'a2'].map(k => form.querySelector(`[name="${k}"]`));
        const message = make('div', 'Select a grid intersection to place W, or type the two coordinates below.', 'vector-status');
        message.setAttribute('role','status');
        const tools = make('div',undefined,'vector-lab-tools');
        const analysis = make('div',undefined,'vector-lab-checks');
        const endpointInputs = ['a3','a4'].map(k=>form.querySelector(`[name="${k}"]`));
        let guides=false, inspected=false, predicted=null;
        host.append(tools,message,analysis);
        const guideButton=button('Show direction guides',()=>{guides=!guides;guideButton.textContent=guides?'Hide direction guides':'Show direction guides';update();},tools);
        button('Build from my multipliers',()=>{
            const [a,b]=endpointInputs.map(value);
            if(!Number.isFinite(a)||!Number.isFinite(b)){message.textContent='Enter your two calculated multipliers a and b below first.';return;}
            const w=M.scale([2,1],a),end=M.add(w,M.scale([-1,2],b));
            if(w[0]<xmin||w[0]>xmax||w[1]<ymin||w[1]>ymax||end[0]<xmin||end[0]>xmax||end[1]<ymin||end[1]>ymax){message.textContent='Your calculated route is outside the grid. Recheck the multipliers.';return;}
            inputs.forEach((el,i)=>el.value=String(w[i]));inputs[1].dispatchEvent(new Event('input',{bubbles:true}));predicted=end;inspected=true;update();
        },tools);
        button('Inspect proposed route',()=>{inspected=true;update();},tools);
        button('Copy vectors to notebook',()=>{
            const w=inputs.map(value),lines=['u=⟨2,1⟩','v=⟨-1,2⟩','d=⟨-1,7⟩'];
            if(w.every(Number.isFinite))lines.push('p='+tuple(w),'q=d-p');
            form.querySelector('.quad-notebook')?.axionAddLines?.(lines);
        },tools);
        button('Clear waypoint',()=>{inputs.forEach(el=>el.value='');inputs[1].dispatchEvent(new Event('input',{bubbles:true}));},tools);
        const caption = make('p', 'Blue: first leg. Orange: second leg. Place W on the grid (integer coordinates), or enter calculated multipliers and build the route from them. The destination T is fixed.', 'vector-caption');
        host.prepend(caption);
        svg.dataset.clickable = 'true';
        function update() {
            group.replaceChildren();
            mark([0, 0], 'O');
            mark([-1, 7], 'T', palette[2]);
            arrow([0, 0], [2, 1], 'u', palette[0]);
            arrow([0, 0], [-1, 2], 'v', palette[1]);
            if(guides){line([0,0],[4,2],'v-dash',palette[0]);line([-1,7],[3,-1],'v-dash',palette[1]);}
            analysis.replaceChildren();
            const w = inputs.map(value);
            if (w.some(n => !Number.isFinite(n))) {
                message.textContent = 'Place waypoint W. Then use the two leg directions to determine the multipliers.';
                return;
            }
            if (w[0] < xmin || w[0] > xmax || w[1] < ymin || w[1] > ymax) {
                message.textContent = 'Waypoint is outside the displayed grid. Choose coordinates inside the grid.';
                return;
            }
            const result = M.route(w);
            arrow([0, 0], w, 'OW', palette[0]);
            arrow(w, predicted || [-1, 7], predicted?'b v':'WT', palette[1]);
            mark(w, 'W ' + tuple(w));
            message.textContent = `W = (${w.map(fmt).join(', ')}). ${inspected?'Review both direction tests below.':'Calculate the multipliers and inspect the proposed route.'}`;
            if(predicted){const hit=M.norm(M.subtract(predicted,[-1,7]))<1e-8;mark(predicted,hit?'T — reached':'Calculated endpoint',palette[3]);if(!hit)line(predicted,[-1,7],'v-dash',palette[3]);}
            if(inspected) {
                const legs=[['First leg OW',w,result.firstOK,'u'],['Second leg WT',result.remaining,result.secondOK,'v']];
                for(const [name,leg,ok,dir] of legs){const item=make('div');item.append(make('strong',name+' = '+tuple(leg)),make('span',ok?`Parallel to ${dir}, moving forward.`:`Not a positive multiple of ${dir}. Check the ratio of the components.`,ok?'good':'bad'));analysis.append(item);}
                if(predicted){const item=make('div');const hit=M.norm(M.subtract(predicted,[-1,7]))<1e-8;item.append(make('strong','Endpoint from a u + b v'),make('span',tuple(predicted)+(hit?' — reaches T.':' — does not reach T.'),hit?'good':'bad'));analysis.append(item);}
            }
        }
        svg.addEventListener('click', event => { const pt = svg.createSVGPoint(); pt.x = event.clientX; pt.y = event.clientY; const p = pt.matrixTransform(svg.getScreenCTM().inverse()); const xx = Math.round((p.x - ox) / k), yy = Math.round((oy - p.y) / k); if (xx < xmin || xx > xmax || yy < ymin || yy > ymax)
            return; inputs[0].value = String(xx); inputs[1].value = String(yy); inputs[1].dispatchEvent(new Event('input', { bubbles: true })); update(); });
        form.addEventListener('input', event => { if([...inputs,...endpointInputs].includes(event.target)){inspected=false;predicted=null;update();} });
        update();
    }
    function bindScene(root, kind, cfg) {
        const toolbar = make('div', undefined, 'vector-toolbar'), host = make('div', 'Preparing 3D view…', 'vector-render'), status = make('p', 'Rotate the model to inspect its spatial relationships.', 'vector-caption');
        root.replaceChildren(toolbar, host, status);
        let viewer = null, initialising = false, selected = 'A', data = { kind, ...cfg }, lastValid = null, disposed=false;
        const orbit = button('Reset view', () => viewer?.reset(), toolbar);
        const top = button('Top (xy)', () => viewer?.reset('top'), toolbar);
        const front = button('Front (xz)', () => viewer?.reset('front'), toolbar);
        const legend = make('div', undefined, 'vector-legend');
        for (const [name, color] of [['u', palette[0]], ['v', palette[1]], ['w', palette[2]], ['normal / height', palette[3]]]) {
            const el = make('span', name);
            el.style.setProperty('--swatch', color);
            legend.append(el);
        }
        root.append(legend);
        if (kind === 'points' || kind === 'line')
            legend.hidden = true;
        const metrics = make('div', undefined, 'vector-metrics');
        root.append(metrics);
        function displayMetrics(m) { metrics.replaceChildren(); if (!m)
            return; for (const [label, v] of [['Base area', m.area], ['Signed volume', m.signed], ['Perpendicular height', m.height], ['Volume', m.volume]]) {
            const item = make('div');
            item.append(make('span', label), make('strong', fmt(v)));
            metrics.append(item);
        } }
        async function init() { if (initialising || viewer || disposed)
            return; initialising = true; try {
            const mod = await import('/assets/vector-three.js');
            viewer = await mod.createVectorView(host, data);
            if(disposed){viewer.dispose();return;}
            status.textContent = 'Drag to rotate · scroll or pinch to zoom · right-drag to pan.';
        }
        catch (e) {
            host.textContent = '3D renderer is unavailable. You can still complete the mathematical calculation.';
            status.textContent = 'The model could not be displayed: ' + e.message;
        }
        finally {
            initialising = false;
        } }
        function change(next) { data = next; viewer?.set(data); }
        if (kind === 'design') {
            const form = root.closest('form');
            const selectButtons = {};
            const result = make('div', 'Enter your edge coordinates above, or place them using a coordinate plane. Then compare the constructions.', 'vector-status');
            root.append(result);
            const fields = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map(key => form.querySelector(`[name="${key}"]`));
            const compareHost=make('div',undefined,'vector-compare');
            const criteria=make('div',undefined,'vector-lab-checks');
            root.append(criteria,compareHost);
            const measures=new Map();
            let showHeight=true, showNormal=true, baseOnly=false;
            function comparison() {
                compareHost.replaceChildren();
                const table=make('table',undefined,'vector-compare-table');
                const head=table.createTHead().insertRow();for(const title of ['Measurement','A','B'])head.append(make('th',title));
                for(const [name,key] of [['Top edge','edge'],['Base area','area'],['Perpendicular height','height'],['Signed triple product','signed'],['Volume','volume']]){
                    const tr=table.insertRow();tr.append(make('td',name));
                    for(const which of ['A','B']){const saved=measures.get(which),edge=read(which);tr.append(make('td',key==='edge'?(edge?tuple(edge):'Not set'):saved?fmt(saved[key]):'Measure model'));}
                }
                compareHost.append(table);
                if(measures.has('A')&&measures.has('B')){
                    const a=measures.get('A'),b=measures.get('B');
                    compareHost.append(make('p',Math.abs(a.volume-b.volume)<1e-8?'The volumes match. Compare the top edges and the perpendicular heights.':'The volumes differ. Use the signed triple products to revise the edges.','vector-caption'));
                }
            }
            // The two projections let the student construct the endpoint without guessing a point in perspective.
            const placement = make('details', undefined, 'vector-placement');
            placement.append(make('summary', 'Place the top-edge endpoint on a coordinate plane'));
            const planeTools = make('div', undefined, 'vector-toolbar');
            const planeCaption = make('p', '', 'vector-caption');
            const planeHost = make('div', undefined, 'vector-grid');
            placement.append(planeTools, planeCaption, planeHost);
            root.append(placement);
            let plane = 'xz';
            const planeButtons = {};
            function drawPlacement() {
                const cube = selected === 'Cube' || selected === 'Compare';
                planeHost.replaceChildren();
                placement.hidden = cube;
                if (cube)
                    return;
                const axes = plane === 'xz' ? [0, 2] : [0, 1], names = plane === 'xz' ? ['x', 'z'] : ['x', 'y'];
                for (const [k, b] of Object.entries(planeButtons))
                    b.setAttribute('aria-pressed', String(k === plane));
                planeCaption.textContent = `Construction ${selected}: click a grid intersection to set ${names[0]} and ${names[1]}. The remaining coordinate is kept (or set to zero if empty).`;
                const svg = svgNode('svg', { viewBox: '0 0 400 330', 'data-clickable': 'true', 'aria-label': `Coordinate plane ${plane}, select endpoint` });
                const k = 34, ox = 200, oy = 163, x = n => ox + n * k, y = n => oy - n * k;
                for (let i = -4; i <= 4; i++) {
                    svg.append(svgNode('line', { x1: x(i), x2: x(i), y1: y(-4), y2: y(4), class: i === 0 ? 'v-axis' : 'v-grid' }), svgNode('line', { x1: x(-4), x2: x(4), y1: y(i), y2: y(i), class: i === 0 ? 'v-axis' : 'v-grid' }));
                    svg.append(svgNode('text', { x: x(i), y: y(-4) + 17, 'text-anchor': 'middle' }, String(i)), svgNode('text', { x: x(-4) - 10, y: y(i) + 4, 'text-anchor': 'end' }, String(i)));
                }
                svg.append(svgNode('text', { x: x(4) + 12, y: y(0) }, names[0]), svgNode('text', { x: x(0) + 10, y: y(4) - 8 }, names[1]));
                const edge = fields.slice(selected === 'A' ? 0 : 3, selected === 'A' ? 3 : 6);
                const coords = edge.map(value);
                if (axes.every(i => Number.isFinite(coords[i]) && Math.abs(coords[i]) <= 4)) {
                    const px = x(coords[axes[0]]), py = y(coords[axes[1]]);
                    svg.append(svgNode('line', { x1: ox, y1: oy, x2: px, y2: py, stroke: palette[2], 'stroke-width': 3 }), svgNode('circle', { cx: px, cy: py, r: 5, fill: palette[2] }), svgNode('text', { x: px + (px > 310 ? -72 : 8), y: py - 9, class: 'v-label' }, `W${selected} (${fmt(coords[axes[0]])}, ${fmt(coords[axes[1]])})`));
                }
                svg.addEventListener('click', event => {
                    const pt = svg.createSVGPoint();
                    pt.x = event.clientX;
                    pt.y = event.clientY;
                    const p = pt.matrixTransform(svg.getScreenCTM().inverse());
                    const a = Math.round((p.x - ox) / k), b = Math.round((oy - p.y) / k);
                    if (Math.abs(a) > 4 || Math.abs(b) > 4)
                        return;
                    edge[axes[0]].value = String(a);
                    edge[axes[1]].value = String(b);
                    const remaining = [0, 1, 2].find(i => !axes.includes(i));
                    if (!Number.isFinite(value(edge[remaining])))
                        edge[remaining].value = '0';
                    edge[axes[0]].dispatchEvent(new Event('input', { bubbles: true }));
                });
                planeHost.append(svg);
            }
            for (const [k, label] of [['xz', 'XZ plane'], ['xy', 'XY plane']])
                planeButtons[k] = button(label, () => { plane = k; drawPlacement(); }, planeTools);
            function read(which) { const a = fields.slice(which === 'A' ? 0 : 3, which === 'A' ? 3 : 6).map(value); return a.every(v => Number.isFinite(v) && Math.abs(v) <= 4) ? a : null; }
            function update() {
                drawPlacement();
                for (const [key, b] of Object.entries(selectButtons))
                    b.setAttribute('aria-pressed', String(key === selected));
                const a = read('A'), b = read('B');
                comparison(); criteria.replaceChildren();
                for(const [label,edge] of [['A',a],['B',b]]){
                    const item=make('div');item.append(make('strong','Construction '+label));
                    const valid=edge?.every(Number.isInteger);
                    item.append(make('span',!edge?'Set all three coordinates.':!valid?'Use integer components between −4 and 4.':label==='B'&&a&&edge[0]===a[0]?'Choose an x-component different from A.':'Coordinates satisfy the input constraints. Check the signed volume.',!edge?'':valid&&(label!=='B'||!a||edge[0]!==a[0])?'good':'bad'));criteria.append(item);
                }
                const w = selected === 'B' ? b : a;
                if (!w) {
                    lastValid = null;
                    measure.hidden = true;
                    change({ kind: 'base', ...cfg, showNormal });
                    displayMetrics(null);
                    result.textContent = `Enter three coordinates for construction ${selected === 'B' ? 'B' : 'A'} (between −4 and 4). The fixed base is displayed.`;
                    return;
                }
                const model = M.solid(cfg.u, cfg.v, w);
                lastValid = model;
                const fitPoints = [...([a, b].filter(Boolean).flatMap(edge => M.solid(cfg.u, cfg.v, edge).vertices))];
                if (a) {
                    const side = Math.cbrt(M.solid(cfg.u, cfg.v, a).volume);
                    if (side > 0)
                        fitPoints.push(...M.solid([side, 0, 0], [0, side, 0], [0, 0, side]).vertices);
                }
                if (selected === 'Cube') {
                    if (model.volume === 0) {
                        change({ kind: 'solid', ...cfg, w, fitPoints });
                        result.textContent = 'A zero-volume solid has no positive-volume cube.';
                    }
                    else {
                        const s = Math.cbrt(model.volume);
                        lastValid = M.solid([s, 0, 0], [0, s, 0], [0, 0, s]);
                        change({ kind: 'solid', u: [s, 0, 0], v: [0, s, 0], w: [0, 0, s], cube: true, extent: cfg.extent, fitPoints });
                        result.textContent = `Cube with the same volume as construction A: side ≈ ${fmt(s)}. It is not the same shape.`;
                    }
                }
                else if(selected==='Compare') {
                    change({kind:'solid',...cfg,w,fitPoints,compareW:b||null,showHeight,showNormal,baseOnly});
                    result.textContent=b?'Both constructions share the same base. Blue: A; orange wireframe: B. Rotate or isolate the base to compare.':'Set construction B before comparing.';
                } else {
                    change({ kind: 'solid', ...cfg, w, fitPoints,showHeight,showNormal,baseOnly });
                    result.textContent = `Construction ${selected}: w = ${tuple(w)}. ${a && b ? 'Compare A and B using the overlay or measure each model.' : 'Enter the other edge to compare shapes.'}`;
                }
                // Geometry is previewed, but numerical measurements are revealed only on request.
                displayMetrics(null);
                measure.hidden = false;
            }
            for (const [key, label] of [['A', 'Construction A'], ['B', 'Construction B'], ['Compare','Overlay A & B'], ['Cube', 'Equal-volume cube (A)']])
                selectButtons[key] = button(label, () => { selected = key; update(); }, toolbar);
            const measure = button('Measure this model', () => {
                if(!lastValid)return;
                displayMetrics(lastValid);
                if(selected==='A'||selected==='B')measures.set(selected,lastValid);
                if(selected==='Compare')for(const key of ['A','B']){const edge=read(key);if(edge)measures.set(key,M.solid(cfg.u,cfg.v,edge));}
                comparison();
            }, toolbar);
            const geometryTools=make('div',undefined,'vector-lab-tools');root.append(geometryTools);
            const heightButton=button('Hide perpendicular height',()=>{showHeight=!showHeight;heightButton.textContent=showHeight?'Hide perpendicular height':'Show perpendicular height';update();},geometryTools);
            const normalButton=button('Hide unit normal',()=>{showNormal=!showNormal;normalButton.textContent=showNormal?'Hide unit normal':'Show unit normal';update();},geometryTools);
            const baseButton=button('Isolate base',()=>{baseOnly=!baseOnly;baseButton.textContent=baseOnly?'Show solid':'Isolate base';update();},geometryTools);
            button('Copy vectors to notebook',()=>{const a=read('A'),b=read('B'),lines=['u='+tuple(cfg.u),'v='+tuple(cfg.v)];if(a)lines.push('w1='+tuple(a));if(b)lines.push('w2='+tuple(b));form.querySelector('.quad-notebook')?.axionAddLines?.(lines);},geometryTools);
            measure.hidden = true;
            form.addEventListener('input', e => { const i=fields.indexOf(e.target);if(i>=0){measures.delete(i<3?'A':'B');update();} });
            update();
        }
        else if (kind === 'solid')
            displayMetrics(M.solid(cfg.u, cfg.v, cfg.w));
        const observer = new IntersectionObserver(entries => { if (entries.some(e => e.isIntersecting)) {
            observer.disconnect();
            init();
        } }, { rootMargin: '100px' });
        observer.observe(root);
        const dispose=()=>{if(disposed)return;disposed=true;observer.disconnect();viewer?.dispose();};
        window.addEventListener('pagehide', dispose, { once: true });
        return dispose;
    }
    function bind() {
        for (const host of document.querySelectorAll('[data-vector-grid]'))
            drawGrid(host, host.dataset.vectorGrid, JSON.parse(host.dataset.config));
        for (const root of document.querySelectorAll('[data-vector-scene]'))
            bindScene(root, root.dataset.vectorScene, JSON.parse(root.dataset.config));
    }
    function preview(host,vector) {
        host.replaceChildren();
        if(vector.some(v=>!Number.isFinite(v)||Math.abs(v)>1000))throw Error('Use finite components between −1000 and 1000 for a drawing.');
        if(vector.length===2){
            const n=Math.max(3,Math.ceil(Math.max(...vector.map(Math.abs))+1));
            drawGrid(host,'arrows',{bounds:[-n,n,-n,n],arrows:[{tail:[0,0],head:vector,label:'v'}],points:[[0,0,'O'],[...vector,'P']]});
            return null;
        }
        const scene=make('div',undefined,'vector-scene');host.append(scene);
        return bindScene(scene,'points',{points:[[0,0,0,'O'],[...vector,'P']],arrows:[[[0,0,0],vector,'v']],extent:Math.max(3,...vector.map(Math.abs))});
    }
    window.VectorUI = { bind, preview };
})();
