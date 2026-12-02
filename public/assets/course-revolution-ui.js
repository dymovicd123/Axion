(function () {
    const M = window.RevolutionModel;
    const $ = (s, r) => r.querySelector(s);
    const $$ = (s, r) => Array.from(r.querySelectorAll(s));
    const NS = 'http://www.w3.org/2000/svg';
    function el(tag, text, cls) {
        const n = document.createElement(tag);
        if (text !== undefined)
            n.textContent = text;
        if (cls)
            n.className = cls;
        return n;
    }
    function btn(text, action, cls = 'secondary') {
        const b = el('button', text, cls);
        b.type = 'button';
        b.addEventListener('click', action);
        return b;
    }
    function set(form, key, value) {
        const n = form.elements.namedItem(key);
        n.value = value;
        n.dispatchEvent(new Event('input', { bubbles: true }));
    }
    function get(form, key) {
        return form.elements.namedItem(key)?.value || '';
    }
    function shape(svg, tag, attrs, text) {
        const n = document.createElementNS(NS, tag);
        for (const [k, v] of Object.entries(attrs))
            n.setAttribute(k, v);
        if (text !== undefined)
            n.textContent = text;
        svg.append(n);
        return n;
    }
    function graph(kind, options = {}) {
        const task = M.tasks[kind], svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 420 330');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Plane region and selectable generating segments');
        const X = x => 105 + 43 * x, Y = y => 227 - 43 * y;
        const point = (t, v) => task.horizontal ? [v, t] : [t, v];
        function line(a, b, cls) {
            return shape(svg, 'line', { x1: X(a[0]), y1: Y(a[1]), x2: X(b[0]), y2: Y(b[1]), class: cls });
        }
        function poly(coords, cls) {
            return shape(svg, 'polygon', { points: coords.map(([x, y]) => `${X(x)},${Y(y)}`).join(' '), class: cls });
        }
        for (let x = -1; x <= 5; x++) {
            line([x, -2], [x, 5], 'rv-grid');
            shape(svg, 'text', { x: X(x), y: Y(0) + 16, 'text-anchor': 'middle' }, String(x));
        }
        for (let y = -2; y <= 5; y++) {
            line([-1, y], [5, y], 'rv-grid');
            if (y !== 0)
                shape(svg, 'text', { x: X(0) - 8, y: Y(y) + 4, 'text-anchor': 'end' }, String(y));
        }
        line([-1.2, 0], [5.2, 0], 'rv-coordinate');
        line([0, -2.1], [0, 5.05], 'rv-coordinate');
        shape(svg, 'text', { x: X(5.1), y: Y(0) - 7 }, 'x');
        shape(svg, 'text', { x: X(0) + 9, y: Y(5.0) + 9 }, 'y');
        const ts = Array.from({ length: 65 }, (_, i) => task.end * i / 64);
        poly([...ts.map(t => point(t, task.upper(t))), ...ts.slice().reverse().map(t => point(t, task.lower(t)))], 'rv-region');
        for (const p of options.pieces || []) {
            const a = task.lower(p.mid), b = task.upper(p.mid);
            poly([point(p.lo, a), point(p.lo, b), point(p.hi, b), point(p.hi, a)], p.selected ? 'rv-piece selected' : 'rv-piece');
        }
        for (const fn of [task.upper, task.lower])
            shape(svg, 'polyline', { points: ts.map(t => point(t, fn(t))).map(([x, y]) => `${X(x)},${Y(y)}`).join(' '), class: 'rv-boundary' });
        shape(svg, 'text', { x: 412, y: 317, 'text-anchor': 'end' }, task.boundary);
        if (options.guide) {
            const t = task.sample;
            const a = task.horizontal ? [-.8, t] : [t, -1.8], b = task.horizontal ? [4.8, t] : [t, 4.8];
            line(a, b, 'rv-guide-line');
            shape(svg, 'text', { x: X(b[0]) + 4, y: Y(b[1]) - 8, class: 'rv-axis-label' }, `${task.variable} = ${t}`);
        }
        const axis = options.axis || (options.showAxis ? task.axis : '');
        if (axis) {
            const vertical = axis === 'y-axis';
            const k = axis === 'y=-1' ? -1 : 0;
            line(vertical ? [0, -2] : [-1, k], vertical ? [0, 5] : [5, k], 'rv-rotation-axis');
            shape(svg, 'text', { x: vertical ? X(0) + 24 : X(4.6), y: vertical ? Y(4.5) : Y(k) - 10, 'text-anchor': vertical ? 'start' : 'end', class: 'rv-axis-label' }, 'axis');
        }
        if (options.sample !== undefined) {
            let t = options.sample;
            line(point(t, task.lower(t)), point(t, task.upper(t)), 'rv-slice');
        }
        if (options.compareY !== undefined) {
            const y = options.compareY;
            line([0, y], [Math.sqrt(4 - y), y], 'rv-slice');
        }
        if (options.clickPoints) {
            const selected = options.selected || [];
            const pts = selected.map(s => task.points.find(p => p[0] === s)).filter(Boolean);
            if (pts.length === 2)
                line(pts[0].slice(1), pts[1].slice(1), 'rv-slice');
            for (const [name, x, y] of task.points) {
                const g = shape(svg, 'g', { class: selected.includes(name) ? 'rv-pick active' : 'rv-pick', tabindex: '0', role: 'button', 'aria-label': `${name} (${x}, ${y})` });
                shape(g, 'circle', { cx: X(x), cy: Y(y), r: 9 });
                shape(g, 'text', { x: X(x) + 12, y: Y(y) - 11 }, name);
                g.addEventListener('click', () => options.clickPoints(name));
                g.addEventListener('keydown', e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        options.clickPoints(name);
                    }
                });
            }
        }
        if (options.partition) {
            const n = options.partition;
            for (let i = 0; i < n; i++) {
                const p = M.piece(kind, n, i), at = point(p.mid, (task.lower(p.mid) + task.upper(p.mid)) / 2);
                const g = shape(svg, 'g', { class: 'rv-pick rv-partition', tabindex: '0', role: 'button', 'aria-label': `Piece ${i + 1}` });
                shape(g, 'circle', { cx: X(at[0]), cy: Y(at[1]), r: 10 });
                shape(g, 'text', { x: X(at[0]), y: Y(at[1]) + 4, 'text-anchor': 'middle' }, String(i + 1));
                g.addEventListener('click', () => options.pickPiece(i));
                g.addEventListener('keydown', e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        options.pickPiece(i);
                    }
                });
            }
        }
        if (options.pickSample) {
            svg.classList.add('rv-inspect-plot');
            svg.addEventListener('click', e => {
                const p = svg.createSVGPoint();
                p.x = e.clientX;
                p.y = e.clientY;
                const q = p.matrixTransform(svg.getScreenCTM().inverse());
                const raw = task.horizontal ? (227 - q.y) / 43 : (q.x - 105) / 43;
                options.pickSample(Math.max(0, Math.min(task.end, Math.round(raw * 4) / 4)));
            });
        }
        return svg;
    }
    function viewer(kind, initial = {}) {
        return window.createRevolutionViewer(kind, initial);
    }
    function pair(root, title, left, right) {
        const grid = el('div', undefined, 'rv-pair');
        const a = el('div'), b = el('div');
        a.append(el('h5', 'Plane region'), left);
        b.append(el('h5', title), right);
        grid.append(a, b);
        root.append(grid);
        return a;
    }
    function construct(root, form, kind) {
        const task = M.tasks[kind], plot = el('div', undefined, 'rv-plot'), panel = el('div', undefined, 'rv-toolbar'), status = el('p', undefined, 'rv-note');
        const v = viewer(kind, { construct: true });
        const axis = form.elements.namedItem('axis'), direction = form.elements.namedItem('direction'), method = form.elements.namedItem('method');
        const geometry = axis.closest('.rev-geometry');
        axis.closest('label').hidden = true;
        direction.closest('label').hidden = true;
        const axisText = task.axis === 'y-axis' ? 'y-axis (x = 0)' : 'y = −1';
        const guide = el('p', `Rotation axis: ${axisText} · Select the two endpoints on the boundary of the shaded region along the dashed line ${task.variable} = ${task.sample}.`, 'rv-construction-guide');
        geometry.before(guide);
        method.closest('label').childNodes[0].textContent = 'Name the section you constructed ';
        const order = (a, b) => kind === 'shell' ? a[2] - b[2] : kind === 'washer' ? a[2] - b[2] : a[1] - b[1];
        function draw() {
            const selected = [get(form, 'first'), get(form, 'second')].filter(Boolean), pts = selected.map(s => task.points.find(p => p[0] === s)).filter(Boolean);
            plot.replaceChildren(graph(kind, { axis: task.axis, selected, clickPoints: pick, guide: true }));
            const segment = pts.length === 2 ? window.RevolutionMesh.generatingSegment(task.axis, pts[0].slice(1), pts[1].slice(1)) : null;
            v.update({ construct: true, segment });
            status.textContent = pts.length === 0 ? 'Select the two ends of the strip on the diagram.' : pts.length === 1 ? `Selected ${pts[0][0]} (${pts[0][1]}, ${pts[0][2]}). Select the other endpoint.` : `Segment ${pts.map(p => p[0]).join('–')} · ${get(form, 'direction') || 'Not horizontal or vertical'}. ${segment ? 'The 3D preview shows the section formed by your segment. Choose its type above.' : 'Choose two points on a horizontal or vertical line.'}`;
            if (selected.length === 2 && method.value) {
                const match = segment && segment.type === method.value;
                status.textContent += match ? ' The chosen method matches the shape.' : ' The selected method does not match the generated shape.';
            }
            panel.querySelectorAll('[data-point]').forEach(b => b.setAttribute('aria-pressed', String(selected.includes(b.dataset.point))));
        }
        function pick(name) {
            const a = get(form, 'first'), b = get(form, 'second');
            if (!a || b) {
                set(form, 'first', name);
                set(form, 'second', '');
                set(form, 'direction', '');
            }
            else if (name !== a) {
                const pts = [task.points.find(p => p[0] === a), task.points.find(p => p[0] === name)].sort(order);
                set(form, 'first', pts[0][0]);
                set(form, 'second', pts[1][0]);
                set(form, 'direction', pts[0][2] === pts[1][2] ? 'horizontal' : pts[0][1] === pts[1][1] ? 'vertical' : '');
            }
            draw();
        }
        for (const [name, x, y] of task.points) {
            const b = btn(`${name} (${x}, ${y})`, () => pick(name));
            b.dataset.point = name;
            panel.append(b);
        }
        panel.append(btn('Clear segment', () => {
            set(form, 'first', '');
            set(form, 'second', '');
            set(form, 'direction', '');
            draw();
        }));
        pair(root, 'Your generating section in 3D', plot, v.root);
        root.append(panel, status, geometry);
        form.addEventListener('input', e => {
            if (['axis', 'first', 'second', 'direction', 'method'].includes(e.target.name))
                draw();
        });
        form.addEventListener('click', e => {
            if (e.target.closest('.clear-answer')) {
                set(form, 'axis', task.axis);
                draw();
            }
        });
        if (axis.value !== task.axis)
            set(form, 'axis', task.axis);
        draw();
    }
    function inspect(root, form, kind) {
        const task = M.tasks[kind], v = viewer(kind, { sample: task.sample }), plot = el('div'), tools = el('div', undefined, 'rv-toolbar'), caption = el('p', undefined, 'rv-note'), readout = el('p', undefined, 'rv-measurement');
        let sample = task.sample, measured = false;
        function draw() {
            plot.replaceChildren(graph(kind, { sample, showAxis: true, pickSample: t => {
                    sample = t;
                    measured = false;
                    draw();
                } }));
            v.update({ sample });
            caption.textContent = `Exploring ${task.variable} = ${M.fraction(sample)}. The graded numerical fields refer to ${task.variable} = ${task.sample}. Click the plane to move the section.`;
            readout.textContent = measured ? (kind === 'shell' ? `Radius = ${M.fraction(sample)} cm · Height = ${M.fraction(task.upper(sample))} cm` : `Outer radius = ${M.fraction(M.profile(kind, sample)[1])} cm · Inner radius = ${M.fraction(M.profile(kind, sample)[0])} cm`) : '';
        }
        tools.append(btn('Previous slice', () => {
            sample = Math.max(0, sample - .25);
            measured = false;
            draw();
        }), btn('Next slice', () => {
            sample = Math.min(task.end, sample + .25);
            measured = false;
            draw();
        }), btn('Return to task section', () => {
            sample = task.sample;
            measured = false;
            draw();
        }), btn('Measure section', () => {
            measured = true;
            draw();
        }));
        pair(root, kind === 'shell' ? 'Cylindrical shell' : 'Cross-section', plot, v.root);
        root.append(tools, caption, readout);
        draw();
    }
    function assembly(root, form, kind) {
        let n = 4, active = -1;
        const controls = el('div', undefined, 'rv-toolbar'), plot = el('div'), v = viewer(kind, { pieces: [] }), summary = el('p', undefined, 'rv-note'), table = el('table', undefined, 'lesson-table'), wrap = el('div', undefined, 'math-table-scroll');
        wrap.append(table);
        const choice = [4, 8].map(k => btn(`${k} pieces`, () => {
            n = k;
            active = -1;
            draw();
        }));
        controls.append(...choice, btn('Place all pieces', () => {
            set(form, 'mask' + n, '1'.repeat(n));
            active = 0;
            draw();
        }), btn('Clear partition', () => {
            set(form, 'mask' + n, '0'.repeat(n));
            active = -1;
            draw();
        }));
        const picks = el('div', undefined, 'rv-toolbar');
        root.append(controls, el('p', 'Choose a partition. Place all pieces or add them individually. Click a piece in the 3D view or its View button in the table to inspect it; Section only isolates the selected piece.', 'rv-note'));
        pair(root, 'Assembled solid', plot, v.root);
        root.append(picks, summary, wrap);
        function mask(k) {
            const s = get(form, 'mask' + k);
            return new RegExp(`^[01]{${k}}$`).test(s) ? s : '0'.repeat(k);
        }
        function toggle(i) {
            const chars = mask(n).split('');
            chars[i] = chars[i] === '1' ? '0' : '1';
            set(form, 'mask' + n, chars.join(''));
            active = chars[i] === '1' ? i : -1;
            draw();
        }
        function draw() {
            choice.forEach((b, i) => b.setAttribute('aria-pressed', String([4, 8][i] === n)));
            const pieces = Array.from({ length: n }, (_, i) => ({ ...M.piece(kind, n, i), index: i, selected: i === active })).filter(p => mask(n)[p.index] === '1');
            plot.replaceChildren(graph(kind, { showAxis: true, pieces, partition: n, pickPiece: toggle }));
            v.update({ pieces, onPick: i => {
                    active = i;
                    draw();
                } });
            picks.replaceChildren(...Array.from({ length: n }, (_, i) => {
                const b = btn(`${mask(n)[i] === '1' ? 'Remove' : 'Add'} ${i + 1}`, () => toggle(i));
                b.setAttribute('aria-pressed', String(mask(n)[i] === '1'));
                return b;
            }));
            const head = el('thead'), row = el('tr');
            for (const h of ['Piece', 'Midpoint', 'Width', 'Volume / π', 'Inspect'])
                row.append(el('th', h));
            head.append(row);
            const body = el('tbody');
            for (const p of pieces) {
                const tr = el('tr');
                for (const text of [p.index + 1, M.fraction(p.mid), M.fraction(p.width), M.fraction(p.coefficient)])
                    tr.append(el('td', String(text)));
                const td = el('td');
                td.append(btn('View', () => {
                    active = p.index;
                    draw();
                }));
                tr.append(td);
                body.append(tr);
            }
            table.replaceChildren(head, body);
            summary.textContent = `${pieces.length}/${n} pieces placed · 4-piece partition: ${mask(4).split('1').length - 1}/4 · 8-piece partition: ${mask(8).split('1').length - 1}/8. Add the recorded coefficients to find each approximation.`;
        }
        form.addEventListener('input', e => {
            if (['mask4', 'mask8'].includes(e.target.name))
                draw();
        });
        draw();
    }
    function compare(root) {
        const left = el('div'), v = viewer('shell', { sample: 2, compare: true });
        let y = 2;
        const buttons = el('div', undefined, 'rv-toolbar');
        function draw() {
            left.replaceChildren(graph('shell', { showAxis: true, compareY: y }));
            v.update({ sample: y, compare: true });
            buttons.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.textContent === `y = ${y}`)));
        }
        for (const t of [1, 2, 3])
            buttons.append(btn(`y = ${t}`, () => {
                y = t;
                draw();
            }));
        root.append(buttons);
        pair(root, 'Horizontal disk inside the same paraboloid', left, v.root);
        draw();
    }
    function design(root, form) {
        const modes = [['start', 'Set left radius'], ['end', 'Set right radius'], ['inner', 'Set bore radius']];
        let mode = 'start';
        const tools = el('div', undefined, 'rv-toolbar'), plot = el('div'), v = viewer('washer', { pieces: [] }), status = el('p', undefined, 'rv-note');
        const buttons = modes.map(([key, title]) => btn(title, () => {
            mode = key;
            draw();
        }));
        tools.append(...buttons);
        root.append(tools);
        pair(root, 'Your component', plot, v.root);
        root.append(status);
        function number(key) {
            const text = get(form, key).trim();
            if (!text || /[xy]/i.test(text))
                return NaN;
            try {
                return window.AxionExpression.compile(text.replace(/−/g, '-').replace(/,/g, '.'))(0);
            }
            catch {
                return NaN;
            }
        }
        function draw() {
            buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(modes[i][0] === mode)));
            const a = number('start'), b = number('end'), c = number('inner'), valid = [a, b, c].every(Number.isFinite) && Math.min(a, b) > c && c >= 0 && Math.max(a, b) <= 5.5;
            const svg = document.createElementNS(NS, 'svg');
            svg.setAttribute('viewBox', '0 0 420 330');
            svg.setAttribute('aria-label', 'Click a radius on the grid to construct the profile');
            svg.classList.add('rv-design-plot');
            const X = x => 142 + 45 * x, Y = y => 280 - 45 * y;
            for (let x = 0; x <= 3; x++) {
                shape(svg, 'line', { x1: X(x), y1: Y(0), x2: X(x), y2: Y(5.5), class: 'rv-grid' });
                shape(svg, 'text', { x: X(x), y: 303, 'text-anchor': 'middle' }, x);
            }
            for (let y = 0; y <= 5; y++) {
                shape(svg, 'line', { x1: X(0), y1: Y(y), x2: X(3), y2: Y(y), class: 'rv-grid' });
                shape(svg, 'text', { x: 128, y: Y(y) + 4, 'text-anchor': 'end' }, y);
            }
            shape(svg, 'line', { x1: X(0), y1: Y(0), x2: X(3.5), y2: Y(0), class: 'rv-rotation-axis' });
            shape(svg, 'text', { x: 309, y: 275 }, 'x');
            shape(svg, 'text', { x: 116, y: 27 }, 'radius');
            if (valid)
                shape(svg, 'polygon', { points: [[0, c], [0, a], [3, b], [3, c]].map(([x, y]) => `${X(x)},${Y(y)}`).join(' '), class: 'rv-region' });
            if (Number.isFinite(c) && c >= 0 && c <= 5.5)
                shape(svg, 'line', { x1: X(0), y1: Y(c), x2: X(3), y2: Y(c), class: 'rv-boundary' });
            if (Number.isFinite(a) && Number.isFinite(b) && Math.min(a, b) >= 0 && Math.max(a, b) <= 5.5)
                shape(svg, 'line', { x1: X(0), y1: Y(a), x2: X(3), y2: Y(b), class: 'rv-boundary' });
            for (const [key, x, y] of [['start', 0, a], ['end', 3, b], ['inner', 1.5, c]])
                if (Number.isFinite(y) && y >= 0 && y <= 5.5) {
                    shape(svg, 'circle', { cx: X(x), cy: Y(y), r: 7, class: 'rv-design-point' });
                    shape(svg, 'text', { x: X(x) + (key === 'end' ? -12 : 12), y: Y(y) - 10, 'text-anchor': key === 'end' ? 'end' : 'start' }, y.toFixed(2));
                }
            const at = mode === 'start' ? 0 : mode === 'end' ? 3 : 1.5;
            shape(svg, 'line', { x1: X(at), x2: X(at), y1: Y(0), y2: Y(5.5), class: 'rv-slice', 'stroke-dasharray': '4 5' });
            svg.addEventListener('click', event => {
                const point = svg.createSVGPoint();
                point.x = event.clientX;
                point.y = event.clientY;
                const local = point.matrixTransform(svg.getScreenCTM().inverse());
                if (local.y < Y(5.5) - 5 || local.y > Y(0) + 5)
                    return;
                const value = Math.max(0, Math.min(5.5, Math.round((280 - local.y) / 45 * 4) / 4));
                set(form, mode, String(value));
            });
            plot.replaceChildren(svg);
            if (valid) {
                const profile = t => [c, a + (b - a) * t / 3];
                v.update({ end: 3, profile });
                let estimate = 0;
                for (let i = 0; i < 32; i++) {
                    const [, R] = profile(3 * (i + .5) / 32);
                    estimate += (R * R - c * c) * 3 / 32;
                }
                status.textContent = `Estimated V/π: ${estimate.toFixed(3)} (target 25) · Smallest wall: ${(Math.min(a, b) - c).toFixed(2)} cm · Taper: ${Math.abs(a - b).toFixed(2)} cm. Derive the exact answer below.`;
            }
            else {
                v.update({ pieces: [] });
                status.textContent = 'Define both outer radii and the bore. A preview requires positive wall thickness at each end.';
            }
        }
        form.addEventListener('input', e => {
            if (['start', 'end', 'inner'].includes(e.target.name))
                draw();
        });
        form.addEventListener('click', e => {
            if (e.target.closest('.clear-answer'))
                draw();
        });
        draw();
    }
    const widgets = { construct, inspect, assemble: assembly, compare };
    function bind(form) {
        const stages = $$('.rev-stage', form), nav = $('.rev-stage-nav', form), accepted = stages.map(() => false);
        let active = 0, busy = false;
        const controls = $('.exercise-actions', form), submit = $('button[type="submit"]', form);
        const buttons = stages.map((s, i) => btn($('h4', s).textContent, () => {
            active = i;
            refresh();
        }));
        nav.append(...buttons);
        function refresh() {
            stages.forEach((s, i) => {
                s.hidden = i !== active;
                buttons[i].disabled = busy;
                buttons[i].setAttribute('aria-current', i === active ? 'step' : 'false');
                buttons[i].classList.toggle('rev-accepted', accepted[i]);
            });
            submit.disabled = busy;
            controls?.classList.add('rev-ready');
        }
        for (const [i, s] of stages.entries()) {
            const widget = $('[data-rev-tool]', s);
            if (widget)
                widgets[widget.dataset.revTool](widget, form, form.dataset.revKind);
            const check = $('.rev-check', s), feedback = $('.rev-stage-feedback', s);
            if (i > 0)
                $('.rev-stage-actions', s).prepend(btn('Previous part', () => {
                    active = i - 1;
                    refresh();
                }));
            if (i < stages.length - 1)
                $('.rev-stage-actions', s).append(btn('Next part', () => {
                    active = i + 1;
                    refresh();
                }));
            check.textContent = 'Check this section';
            check.addEventListener('click', async () => {
                if (busy)
                    return;
                const inputs = $$('input[name],select[name]', s), answers = Object.fromEntries(inputs.map(n => [n.name, n.value]));
                if (inputs.some(n => !n.value.trim())) {
                    feedback.textContent = 'Complete the construction and all answer fields first.';
                    feedback.className = 'rev-stage-feedback bad';
                    return;
                }
                busy = true;
                check.disabled = true;
                refresh();
                feedback.textContent = 'Checking…';
                try {
                    const r = await fetch('/api/course/' + document.body.dataset.lesson + '/practice-step', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: form.dataset.exercise, key: 'stage-' + (i + 1), value: answers }) });
                    const result = await r.json();
                    if (!r.ok)
                        throw Error(result.error || 'Check failed.');
                    if (inputs.some(n => n.value !== answers[n.name])) {
                        feedback.textContent = 'Answers changed. Check again.';
                        return;
                    }
                    inputs.forEach(n => {
                        if (result.fields?.[n.name] === false)
                            n.setAttribute('aria-invalid', 'true');
                        else
                            n.removeAttribute('aria-invalid');
                    });
                    const wrong = inputs.filter(n => result.fields?.[n.name] === false).map(n => n.closest('label')?.textContent.trim().split('Choose')[0].trim() || ({ first: 'First endpoint', second: 'Second endpoint', mask4: '4-piece assembly', mask8: '8-piece assembly', direction: 'Strip direction', axis: 'Rotation axis' }[n.name] || n.name));
                    feedback.textContent = result.correct ? 'This part is correct. You can continue or revise any part.' : (wrong.length ? `Review: ${wrong.join('; ')}. ` : '') + result.message;
                    feedback.className = 'rev-stage-feedback ' + (result.correct ? 'good' : 'bad');
                    accepted[i] = result.correct;
                }
                catch (e) {
                    feedback.textContent = e.message;
                    feedback.className = 'rev-stage-feedback bad';
                }
                finally {
                    busy = false;
                    check.disabled = false;
                    refresh();
                }
            });
        }
        form.addEventListener('input', e => {
            if (!e.target.name)
                return;
            const stage = e.target.closest('.rev-stage');
            if (!stage)
                return;
            const i = stages.indexOf(stage);
            accepted[i] = false;
            $('.rev-stage-feedback', stage).textContent = '';
            refresh();
        });
        form.addEventListener('click', e => {
            if (e.target.closest('.clear-answer')) {
                accepted.fill(false);
                active = 0;
                refresh();
                for (const key of ['first', 'second', 'mask4', 'mask8'])
                    form.elements.namedItem(key)?.dispatchEvent(new Event('input', { bubbles: true }));
            }
        });
        submit.textContent = 'Check complete solution';
        const finalFeedback = $(':scope > .feedback', form);
        if (finalFeedback)
            new MutationObserver(() => {
                if (!finalFeedback.classList.contains('bad'))
                    return;
                const wrong = $$('[aria-invalid=true]', form).find(n => n.closest('.rev-stage'));
                if (wrong) {
                    active = stages.indexOf(wrong.closest('.rev-stage'));
                    refresh();
                    const current = stages[active];
                    $('.rev-stage-feedback', current).textContent = 'Review the marked fields in this part. You can correct them without restarting.';
                    $('.rev-stage-feedback', current).className = 'rev-stage-feedback bad';
                }
            }).observe(finalFeedback, { attributes: true, childList: true, subtree: true, attributeFilter: ['class'] });
        form.addEventListener('submit', e => {
            const missing = $$('input[name],select[name]', form).find(n => n.required && !n.value.trim());
            if (missing) {
                const stage = missing.closest('.rev-stage');
                if (stage) {
                    active = stages.indexOf(stage);
                    refresh();
                    $('.rev-stage-feedback', stage).textContent = 'Complete the missing fields or construction in this section.';
                }
            }
        }, true);
        refresh();
    }
    document.addEventListener('DOMContentLoaded', () => {
        for (const root of $$('[data-rev-theory]', document)) {
            const kind = root.dataset.revTheory, task = M.tasks[kind], v = viewer(kind, { sample: task.sample });
            pair(root, 'Rotated region', graph(kind, { sample: task.sample, showAxis: true }), v.root);
            root.append(el('figcaption', 'The highlighted generating segment rotates into the highlighted cross-section or shell. The axis and coordinate scale are shown on the plane.'));
        }
        $$('.rev-workspace', document).forEach(bind);
        $$('[data-rev-design]', document).forEach(root => design(root, root.closest('form')));
    });
})();
