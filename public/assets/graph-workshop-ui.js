(function () {
    const W = WorkshopUI, M = WorkshopMath, G = GraphWorkshop, E = AxionExpression;
    const { task, free, key, refresh } = W.init('graph', G.tasks);
    const initial = { objects: [], answer: '', notes: '', rows: [], next: 1 };
    let saved = W.read(key, initial), state = { ...initial, ...saved }, history = [], future = [], tool = 'select', editing = null, chosen = null, view = task?.bounds.slice() || [-5, 5, -5, 5];
    try {
        G.validateObjects(state.objects);
    }
    catch {
        state = { ...initial, objects: [] };
    }
    const maxId = Math.max(0, ...state.objects.map(o => Number(o.id.slice(1))));
    state.next = Math.max(maxId + 1, Number(state.next) || 1);
    const names = { point: 'Point', maximum: 'Local maximum', minimum: 'Local minimum', inflection: 'Inflection point', increasing: 'Increasing', decreasing: 'Decreasing', 'concave-up': 'Concave up', 'concave-down': 'Concave down' };
    const pretty = v => typeof v === 'number' ? String(Number(v.toPrecision(8))) : v === '-inf' ? '−∞' : v === 'inf' ? '+∞' : v;
    const colors = ['#2678d5', '#188755', '#c77919', '#8751ba', '#ca5361'];
    const functionColor = o => colors[(state.objects.filter(a => a.kind === 'function').findIndex(a => a.id === o.id) + (task?.given && task.id !== 'recover' ? 1 : 0)) % colors.length];
    const taskBox = document.getElementById('ws-task');
    taskBox.append(W.el('h2', null, task?.title || 'Free workspace'));
    if (task?.given)
        taskBox.append(W.el('p', 'ws-given', `${task.givenLabel || 'f(x)'} = ${task.given.replace(/\^3/g, '³').replace(/\^2/g, '²').replace(/-/g, '−')}`));
    taskBox.append(W.el('p', null, task?.description || 'Create functions, points, tangents, lines and intervals. Your constructions are saved without grading.'));
    const root = document.getElementById('ws-workspace');
    root.className = 'ws-grid';
    const left = W.el('div'), right = W.el('div');
    root.append(left, right);
    const drawing = W.panel('Coordinate plane'), toolbar = W.el('div', 'ws-toolbar'), hint = W.el('p', 'ws-help'), plot = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    plot.setAttribute('viewBox', '0 0 760 465');
    plot.setAttribute('class', 'ws-plot');
    plot.setAttribute('aria-label', 'Coordinate plane');
    plot.setAttribute('role', 'img');
    const viewbar = W.el('div', 'ws-toolbar');
    viewbar.style.marginTop = '9px';
    const changeView = (scale, dx = 0, dy = 0) => {
        const [a, b, c, d] = view, xc = (a + b) / 2 + dx * (b - a), yc = (c + d) / 2 + dy * (d - c);
        if ((b - a) * scale < .2 || (b - a) * scale > 2000)
            return;
        view = [xc - (b - a) * scale / 2, xc + (b - a) * scale / 2, yc - (d - c) * scale / 2, yc + (d - c) * scale / 2];
        draw();
    };
    viewbar.append(W.button('Zoom +', () => changeView(.75)), W.button('Zoom −', () => changeView(4 / 3)), W.button('←', () => changeView(1, -.2)), W.button('→', () => changeView(1, .2)), W.button('↑', () => changeView(1, 0, .2)), W.button('↓', () => changeView(1, 0, -.2)), W.button('Reset view', () => {
        view = task?.bounds.slice() || [-5, 5, -5, 5];
        draw();
    }));
    ['Zoom in', 'Zoom out', 'Pan left', 'Pan right', 'Pan up', 'Pan down', 'Reset view'].forEach((label, i) => {
        viewbar.children[i].setAttribute('aria-label', label);
        viewbar.children[i].title = label;
    });
    const editor = W.el('div', 'ws-editor ws-inline-editor');
    drawing.append(toolbar, hint, editor, plot, viewbar);
    left.append(drawing);
    const notebook = W.panel('Solution notebook');
    notebook.id = 'solution-notebook';
    const jump = W.el('a', 'secondary ws-small', 'Calculation notebook ↓');
    jump.href = '#solution-notebook';
    viewbar.append(jump);
    if (task?.answerLabel) {
        const f = W.field(task.answerLabel, state.answer);
        f.input.id = 'ws-derivative';
        f.input.placeholder = 'Enter an expression in x';
        f.input.addEventListener('input', () => {
            state.answer = f.input.value;
            save();
            clearResults();
        });
        notebook.append(f.wrap);
        MathField.mount(f.input);
    }
    const notes = W.el('textarea', 'ws-note');
    notes.value = state.notes || '';
    notes.placeholder = 'Write your calculations and reasoning here.';
    notes.setAttribute('aria-label', 'Solution notes');
    notes.maxLength = 12000;
    notes.addEventListener('input', () => {
        state.notes = notes.value;
        save();
    });
    const work = W.mathNotebook(() => state.rows, rows => { state.rows = rows; save(); });
    notebook.append(W.el('p', 'ws-muted', 'Use calculation lines for equations and transformations. Only the requested formula and constructions are graded.'), work.element, W.el('h3', null, 'Reasoning (optional)'), notes);
    left.append(notebook);
    const objectsPanel = W.panel('Objects'), given = W.el('div', 'ws-muted'), list = W.el('div', 'ws-object-list');
    objectsPanel.append(given, list);
    right.append(objectsPanel);
    const checkPanel = W.panel(free ? 'Workspace' : 'Solution check'), result = W.el('div', 'ws-result');
    const checkButton = W.button('Check solution', check, true);
    if (!free) {
        const requirements = W.el('ul', 'ws-requirements');
        task.requirements.forEach(r => requirements.append(W.el('li', null, r)));
        const instructions = {
            stationary: 'Use the notebook to find f′(x)=0, then use the graph to show what that result means.',
            inflection: 'Submit the second derivative in the notebook, a classified inflection point, its tangent and two concavity intervals.',
            asymptotes: 'Use Add line for the asymptotes and Add point to mark the classified stationary points.',
            derivative: 'Use Add function to plot your derivative and Add point to mark and classify the stationary points of the original curve.',
            recover: 'Use Add function to plot your recovered function. Mark and classify its stationary points.',
            design: 'Use Add function to plot your cubic. Add and classify the two extrema of your own graph.'
        };
        const actions = W.el('div','ws-task-actions');
        actions.append(W.el('p','ws-muted',instructions[task.id]),checkButton);
        taskBox.append(actions);
        if (task.id === 'stationary') {
            const plan = W.el('ol', 'ws-requirements');
            for (const text of [
                'Write the derivative in Solution notebook and solve f′(x)=0 in your calculation lines.',
                'Evaluate f(x) at each root. Use Add point, then Classify point in Objects. A change from + to − in f′ means a maximum; − to + means a minimum.',
                'Use Construct tangent here on each point. Its slope is the derivative at that point.',
                'Use Mark interval for the three open intervals separated by the roots. Choose Increasing or Decreasing from the sign of f′.'
            ]) plan.append(W.el('li', null, text));
            const details = document.createElement('details');
            const summary = document.createElement('summary');
            summary.textContent = 'How the mathematics connects to the tools';
            details.append(summary, plan);
            taskBox.append(details);
        }
        checkPanel.append(requirements);
    }
    else
        checkPanel.append(W.el('p', 'ws-muted', 'Your objects are saved to your account. There is no required solution in free workspace.'));
    checkPanel.append(result);
    right.append(checkPanel);
    const buttons = {};
    for (const [id, label] of [['select', 'Select / edit'], ['point', 'Add point'], ['tangent', 'Add tangent'], ['line', 'Add line'], ['interval', 'Mark interval'], ['function', 'Add function']]) {
        const b = W.button(label, () => choose(id));
        buttons[id] = b;
        toolbar.append(b);
    }
    const undo = W.button('Undo', () => {
        if (!history.length)
            return;
        future.push(snapshot());
        restore(history.pop());
    }), redo = W.button('Redo', () => {
        if (!future.length)
            return;
        history.push(snapshot());
        restore(future.pop());
    });
    toolbar.append(undo, redo, W.button('Reset task', () => {
        if (!confirm('Remove all your constructions and notes for this task?'))
            return;
        mutate(() => {
            state.objects = [];
            state.answer = '';
            state.notes = '';
            state.rows = [];
        });
        notes.value = '';
        work.render();
        const a = document.getElementById('ws-derivative');
        if (a)
            a.value = '';
    }));
    function save() {
        W.save(key, state);
    }
    const snapshot = () => JSON.parse(JSON.stringify(state));
    function restore(s) {
        state = s;
        editing = null;
        chosen = null;
        tool = 'select';
        notes.value = state.notes;
        work.render();
        const a = document.getElementById('ws-derivative');
        if (a)
            a.value = state.answer;
        save();
        clearResults();
        render();
    }
    function mutate(fn) {
        history.push(snapshot());
        if (history.length > 60)
            history.shift();
        future = [];
        fn();
        save();
        clearResults();
        render();
    }
    function clearResults() {
        result.replaceChildren();
    }
    function choose(id) {
        tool = id;
        editing = null;
        if (id !== 'tangent') chosen = null;
        render();
    }
    function edit(id) {
        const o = state.objects.find(o => o.id === id);
        if (!o)
            return;
        chosen = id;
        editing = id;
        tool = o.kind;
        render();
        editor.scrollIntoView({ block: 'nearest' });
    }
    function remove(id) {
        const dependent = state.objects.some(o => o.kind === 'tangent' && o.point === id);
        if (dependent && !confirm('Remove this point and its attached tangents?'))
            return;
        editing = null;
        chosen = null;
        mutate(() => state.objects = state.objects.filter(o => o.id !== id && !(o.kind === 'tangent' && o.point === id)));
    }
    const label = o => o.kind === 'point' ? `P${o.id.slice(1)} (${pretty(o.x)}, ${pretty(o.y)})` : o.kind === 'tangent' ? `Tangent at P${o.point.slice(1)}` : o.kind === 'line' ? o.vertical ? `x = ${pretty(o.x)}` : `y = ${pretty(o.m)}x ${o.b < 0 ? '−' : '+'} ${pretty(Math.abs(o.b))}` : o.kind === 'interval' ? `(${pretty(o.lo)}, ${pretty(o.hi)})` : o.formula;
    function render() {
        for (const [id, b] of Object.entries(buttons))
            b.setAttribute('aria-pressed', String(tool === id));
        undo.disabled = !history.length;
        redo.disabled = !future.length;
        hint.textContent = { select: 'Choose a tool to construct an object. Use Edit or the classification menu on an existing point.', point: 'Click the plane for approximate coordinates, or enter exact values in the point form.', tangent: 'Choose a constructed point and enter the slope you calculated.', line: 'Enter the equation of a vertical or nonvertical line.', interval: 'Enter the open x-interval and choose its mathematical property.', function: 'Enter a function of x to add its graph.' }[tool];
        plot.classList.toggle('add-point', tool === 'point' && !editing);
        given.replaceChildren();
        if (task?.given) {
            const dot = W.el('span', 'ws-color');
            dot.style.background = task.id === 'recover' ? colors[1] : colors[0];
            given.append(dot, document.createTextNode(`Given: ${task.givenLabel || 'f(x)'} = ${task.given}`));
        }
        list.replaceChildren();
        if (!state.objects.length)
            list.append(W.el('p', 'ws-muted', 'No constructions yet. Add a point, line, interval or function above the graph.'));
        for (const o of state.objects) {
            const row = W.el('div', 'ws-object' + (chosen === o.id ? ' active' : '')), b = W.el('button', 'ws-object-main');
            b.type = 'button';
            if (o.kind === 'function') {
                const dot = W.el('span', 'ws-color');
                dot.style.background = functionColor(o);
                b.append(dot);
            }
            b.append(W.el('strong', null, label(o)), W.el('small', null, o.kind === 'point' ? names[o.role] : o.kind === 'interval' ? names[o.property] : o.kind === 'tangent' ? `Slope ${pretty(o.m)}` : o.kind === 'line' ? 'Line' : 'Function'));
            b.onclick = () => edit(o.id);
            const del = W.button('Delete', () => remove(o.id));
            del.classList.add('ws-small');
            del.setAttribute('aria-label', 'Delete ' + label(o));
            const controls = W.el('div', 'ws-object-actions');
            const editButton = W.button('Edit', () => edit(o.id));
            editButton.setAttribute('aria-label', 'Edit ' + label(o));
            controls.append(editButton, del);
            row.append(b, controls);
            if (o.kind === 'point') {
                const role = W.field('Classify point', o.role, G.roles.map(r => [r, names[r]]));
                role.input.setAttribute('aria-label', 'Classify ' + label(o));
                role.input.onchange = () => {
                    const value = role.input.value;
                    editing = null; chosen = o.id; tool = 'select';
                    mutate(() => state.objects = state.objects.map(a => a.id === o.id ? { ...a, role: value } : a));
                };
                const tangent = W.button('Construct tangent here', () => {
                    chosen = o.id; editing = null; tool = 'tangent'; render();
                    editor.scrollIntoView({ block: 'nearest' });
                    editor.querySelector('[name=m]')?.focus();
                });
                row.append(role.wrap, tangent);
            }
            list.append(row);
        }
        renderEditor();
        draw();
    }
    const constant = s => {
        if (!String(s).trim())
            throw Error('Complete every required field.');
        let v = M.value(s);
        if (!Number.isFinite(v) || Math.abs(v) > 100000)
            throw Error('Enter a finite number within ±100000.');
        return v;
    };
    const bound = s => {
        const v = s.trim().replace(/−/g, '-').replace(/\s/g, '');
        return ['-inf', '-∞'].includes(v) ? '-inf' : ['inf', '+inf', '∞', '+∞'].includes(v) ? 'inf' : constant(v);
    };
    function renderEditor() {
        editor.replaceChildren();
        editor.hidden = tool === 'select';
        if (tool === 'select') return;
        const o = state.objects.find(o => o.id === editing);
        const form = W.el('form', 'ws-stack'), error = W.el('p', 'ws-error');
        error.setAttribute('role', 'status');
        const fields = {};
        function field(name, label, value = '', options = null) {
            const f = W.field(label, value, options);
            f.input.name = name;
            fields[name] = f.input;
            form.append(f.wrap);
            return f.input;
        }
        editor.append(W.el('h3', null, (o ? 'Edit ' : 'New ') + ({ point: 'point', tangent: 'tangent', line: 'line', interval: 'interval', function: 'function' }[tool])));
        if (tool === 'point') {
            field('x', 'x-coordinate', o ? pretty(o.x) : '');
            field('y', 'y-coordinate', o ? pretty(o.y) : '');
            field('role', 'Classification', o?.role || 'point', G.roles.map(r => [r, names[r]]));
        }
        else if (tool === 'tangent') {
            const pts = state.objects.filter(p => p.kind === 'point');
            if (!pts.length) {
                editor.append(W.el('p', 'ws-muted', 'Add a point first. A tangent is attached to that point.'), W.button('Add point', () => choose('point')));
                return;
            }
            field('point', 'Point', o?.point || (pts.some(p => p.id === chosen) ? chosen : pts[0].id), pts.map(p => [p.id, label(p)]));
            field('m', 'Slope m', o ? pretty(o.m) : '');
        }
        else if (tool === 'line') {
            const type = field('vertical', 'Line equation', o?.vertical ? 'vertical' : 'slope', [['slope', 'y = mx + b'], ['vertical', 'x = a']]);
            const a = field('x', 'a (vertical line)', o?.vertical ? pretty(o.x) : '');
            const m = field('m', 'Slope m', o && !o.vertical ? pretty(o.m) : '');
            const b = field('b', 'Intercept b', o && !o.vertical ? pretty(o.b) : '');
            const toggle = () => {
                a.parentNode.hidden = type.value !== 'vertical';
                m.parentNode.hidden = b.parentNode.hidden = type.value === 'vertical';
            };
            type.addEventListener('change', toggle);
            toggle();
        }
        else if (tool === 'interval') {
            const lo = field('lo', 'Left endpoint', o ? pretty(o.lo) : '');
            const hi = field('hi', 'Right endpoint', o ? pretty(o.hi) : '');
            const inf = W.el('div', 'ws-toolbar');
            inf.append(W.button('Left: −∞', () => lo.value = '-inf'), W.button('Right: +∞', () => hi.value = 'inf'));
            form.append(inf);
            const pts = state.objects.filter(p => p.kind === 'point');
            if (pts.length) {
                for (const [input, side] of [[lo,'Left'],[hi,'Right']]) {
                    const picker = W.field(side + ' endpoint from point', '', [['','Choose point x'], ...pts.map(p => [p.id, `${label(p)} → x = ${pretty(p.x)}`])]);
                    picker.input.onchange = () => { const p = pts.find(p => p.id === picker.input.value); if (p) input.value = pretty(p.x); };
                    form.append(picker.wrap);
                }
            }
            field('property', 'Property', o?.property || '', [['','Choose property'], ...G.intervalKinds.map(r => [r, names[r]])]);
        }
        else {
            const f = field('formula', 'Expression in x', o?.formula || '');
            f.placeholder = 'e.g. x^2 - 1';
        }
        const actions = W.el('div', 'ws-toolbar'), submit = W.el('button', 'primary', o ? 'Save changes' : ({ point: 'Add point', tangent: 'Construct tangent', line: 'Add line', interval: 'Add interval', function: 'Plot function' }[tool]));
        submit.type = 'submit';
        actions.append(submit);
        actions.append(W.button('Cancel', () => {
                editing = null;
                chosen = null;
                tool = 'select';
                render();
            }));
        form.append(actions, error);
        if (tool === 'function') MathField.mount(fields.formula);
        if (tool === 'tangent') fields.m.placeholder = 'e.g. 0 or 1/2';
        editor.append(form);
        if (tool === 'point')
            form.addEventListener('input', draw);
        form.onsubmit = e => {
            e.preventDefault();
            try {
                const v = name => fields[name].value, id = o?.id || `o${state.next}`;
                let obj = { id, kind: tool };
                if (tool === 'point')
                    Object.assign(obj, { x: constant(v('x')), y: constant(v('y')), role: v('role') });
                if (tool === 'tangent')
                    Object.assign(obj, { point: v('point'), m: constant(v('m')) });
                if (tool === 'line')
                    Object.assign(obj, v('vertical') === 'vertical' ? { vertical: true, x: constant(v('x')) } : { vertical: false, m: constant(v('m')), b: constant(v('b')) });
                if (tool === 'interval')
                    Object.assign(obj, { lo: bound(v('lo')), hi: bound(v('hi')), property: v('property') });
                if (tool === 'function')
                    Object.assign(obj, { formula: v('formula').trim() });
                const updated = o ? state.objects.map(a => a.id === id ? obj : a) : [...state.objects, obj];
                G.validateObjects(updated);
                editing = null;
                chosen = id;
                tool = 'select';
                mutate(() => {
                    state.objects = updated;
                    if (!o)
                        state.next++;
                });
            }
            catch (e) {
                error.textContent = e.message;
            }
        };
    }
    const NS = 'http://www.w3.org/2000/svg', L = 54, R = 736, T = 19, B = 380;
    const sv = (tag, attrs = {}, text) => {
        const n = document.createElementNS(NS, tag);
        Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
        if (text !== undefined)
            n.textContent = text;
        return n;
    };
    const X = x => L + (x - view[0]) / (view[1] - view[0]) * (R - L), Y = y => B - (y - view[2]) / (view[3] - view[2]) * (B - T);
    const invX = x => view[0] + (x - L) / (R - L) * (view[1] - view[0]), invY = y => view[2] + (B - y) / (B - T) * (view[3] - view[2]);
    const nice = range => {
        const raw = range / 9, p = 10 ** Math.floor(Math.log10(raw)), n = raw / p;
        return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
    };
    function draw() {
        plot.replaceChildren();
        const defs = sv('defs'), clip = sv('clipPath', { id: 'ws-clip' });
        clip.append(sv('rect', { x: L, y: T, width: R - L, height: B - T }));
        defs.append(clip);
        plot.append(defs);
        const grid = sv('g', { 'stroke': 'var(--grid)', 'stroke-width': 1 }), labels = sv('g', { fill: 'var(--muted)', 'font-size': 11 });
        for (const axis of ['x', 'y']) {
            const [lo, hi] = axis === 'x' ? view.slice(0, 2) : view.slice(2), step = nice(hi - lo);
            for (let i = Math.ceil(lo / step); i <= Math.floor(hi / step); i++) {
                const v = i * step;
                if (axis === 'x') {
                    grid.append(sv('line', { x1: X(v), x2: X(v), y1: T, y2: B }));
                    labels.append(sv('text', { x: X(v), y: B + 17, 'text-anchor': 'middle' }, pretty(v)));
                }
                else {
                    grid.append(sv('line', { x1: L, x2: R, y1: Y(v), y2: Y(v) }));
                    labels.append(sv('text', { x: L - 8, y: Y(v) + 4, 'text-anchor': 'end' }, pretty(v)));
                }
            }
        }
        plot.append(grid, labels);
        const axes = sv('g', { stroke: 'var(--axis)', 'stroke-width': 1.4 });
        if (view[0] <= 0 && view[1] >= 0)
            axes.append(sv('line', { x1: X(0), x2: X(0), y1: T, y2: B }));
        if (view[2] <= 0 && view[3] >= 0)
            axes.append(sv('line', { x1: L, x2: R, y1: Y(0), y2: Y(0) }));
        plot.append(axes);
        const curves = sv('g', { 'clip-path': 'url(#ws-clip)' });
        plot.append(curves);
        function selectable(el, o) {
            if (!o)
                return;
            el.classList.add('ws-target');
            el.addEventListener('click', event => {
                event.stopPropagation();
                if (tool === 'point' && !editing) {
                    fillPoint(event);
                    return;
                }
                edit(o.id);
            });
        }
        function curve(formula, color, o) {
            let fn;
            try {
                fn = E.compile(formula);
            }
            catch {
                return;
            }
            let d = '', prev = null;
            const span = view[3] - view[2];
            for (let i = 0; i <= 800; i++) {
                const x = view[0] + (view[1] - view[0]) * i / 800, y = fn(x);
                if (!Number.isFinite(y) || Math.abs(y) > Math.max(Math.abs(view[2]), Math.abs(view[3]), 1) * 100) {
                    prev = null;
                    continue;
                }
                const move = prev === null || Math.abs(y - prev) > span * .8;
                d += `${move ? 'M' : 'L'}${X(x).toFixed(2)} ${Y(y).toFixed(2)} `;
                prev = y;
            }
            const path = sv('path', { d, fill: 'none', stroke: color, 'stroke-width': o && chosen === o.id ? 3.5 : 2.5, 'stroke-linejoin': 'round' });
            curves.append(path);
            selectable(path, o);
        }
        if (task?.given)
            curve(task.given, task.id === 'recover' ? colors[1] : colors[0]);
        state.objects.filter(o => o.kind === 'function').forEach(o => curve(o.formula, functionColor(o), o));
        for (const o of state.objects.filter(o => o.kind === 'line' || o.kind === 'tangent')) {
            let attrs;
            if (o.kind === 'line' && o.vertical)
                attrs = { x1: X(o.x), x2: X(o.x), y1: T, y2: B };
            else {
                const p = o.kind === 'tangent' ? state.objects.find(p => p.id === o.point) : null, b = p ? p.y - o.m * p.x : o.b;
                attrs = { x1: L, x2: R, y1: Y(o.m * view[0] + b), y2: Y(o.m * view[1] + b) };
            }
            const line = sv('line', { ...attrs, stroke: o.kind === 'tangent' ? 'var(--good)' : 'var(--graph-secondary)', 'stroke-width': chosen === o.id ? 3.5 : 2, 'stroke-dasharray': '7 5' });
            curves.append(line);
            selectable(line, o);
        }
        for (const o of state.objects.filter(o => o.kind === 'point')) {
            const circle = sv('circle', { cx: X(o.x), cy: Y(o.y), r: chosen === o.id ? 7 : 5.5, fill: o.role === 'maximum' ? 'var(--good)' : o.role === 'minimum' ? 'var(--bad)' : 'var(--accent)', stroke: 'var(--paper)', 'stroke-width': 2 });
            curves.append(circle, sv('text', { x: X(o.x) + 9, y: Y(o.y) - 9, fill: 'var(--ink)', 'font-size': 12, class: 'point-label' }, `P${o.id.slice(1)}${o.role === 'point' ? '' : ' · ' + ({maximum:'max',minimum:'min',inflection:'inflection'}[o.role])}`));
            circle.classList.add('ws-target');
            circle.addEventListener('click', e => {
                e.stopPropagation();
                if (tool === 'tangent' && !editing) {
                    chosen = o.id;
                    renderEditor();
                    draw();
                }
                else
                    edit(o.id);
            });
        }
        if (tool === 'point' && !editing) {
            const x = editor.querySelector('[name=x]'), y = editor.querySelector('[name=y]');
            try {
                const px = constant(x?.value || ''), py = constant(y?.value || '');
                if (px >= view[0] && px <= view[1] && py >= view[2] && py <= view[3]) {
                    curves.append(sv('path', { d: `M${X(px)} ${T}V${B} M${L} ${Y(py)}H${R}`, stroke: 'var(--axis)', 'stroke-width': 1, 'stroke-dasharray': '3 5', fill: 'none', 'pointer-events': 'none' }), sv('circle', { cx: X(px), cy: Y(py), r: 6, fill: 'var(--paper)', stroke: 'var(--accent)', 'stroke-width': 2, 'pointer-events': 'none' }));
                }
            }
            catch {
            }
        }
        const band = sv('g');
        plot.append(band);
        band.append(sv('text', { x: L, y: 419, fill: 'var(--muted)', 'font-size': 11 }, 'Marked x-intervals'));
        for (const [i, o] of state.objects.filter(o => o.kind === 'interval').entries()) {
            const lo = o.lo === '-inf' ? view[0] : Math.max(view[0], o.lo), hi = o.hi === 'inf' ? view[1] : Math.min(view[1], o.hi);
            if (lo >= hi)
                continue;
            const y = 425 + (i % 2) * 17, color = o.property === 'increasing' || o.property === 'concave-up' ? 'var(--good)' : 'var(--bad)';
            const rect = sv('rect', { x: X(lo), y, width: X(hi) - X(lo), height: 15, rx: 3, fill: color, 'fill-opacity': .16, stroke: color, 'stroke-opacity': .7 });
            band.append(rect, sv('text', { x: (X(lo) + X(hi)) / 2, y: y + 11, 'text-anchor': 'middle', 'font-size': 10, fill: color }, names[o.property]));
            selectable(rect, o);
        }
    }
    function fillPoint(event) {
        if (tool !== 'point' || editing)
            return;
        const p = plot.createSVGPoint();
        p.x = event.clientX;
        p.y = event.clientY;
        const local = p.matrixTransform(plot.getScreenCTM().inverse());
        if (local.x < L || local.x > R || local.y < T || local.y > B)
            return;
        const x = editor.querySelector('[name=x]'), y = editor.querySelector('[name=y]');
        if (x && y) {
            x.value = String(Math.round(invX(local.x) * 10) / 10);
            y.value = String(Math.round(invY(local.y) * 10) / 10);
            draw();
            x.focus();
        }
    }
    plot.addEventListener('click', fillPoint);
    async function check() {
        checkButton.disabled = true;
        result.textContent = 'Checking…';
        try {
            const r = await W.api('check', { kind: 'graph', id: task.id, objects: state.objects, answer: state.answer });
            W.results(result, r.results, r.correct);
            checkPanel.scrollIntoView({ block: 'nearest' });
            if (r.correct)
                refresh();
        }
        catch (e) {
            result.textContent = e.message;
        }
        finally {
            checkButton.disabled = false;
        }
    }
    document.getElementById('ws-reference').innerHTML = `<h3>Stationary points and local extrema</h3><p>A stationary point is a point in the domain where the first derivative equals zero. A stationary point is not necessarily an extremum: f(x) = x³ has f′(0) = 0, but it increases on both sides. A positive-to-negative change of f′ gives a local maximum; a negative-to-positive change gives a local minimum. Where f″ is continuous and nonzero at a stationary point, f″ &lt; 0 gives a maximum and f″ &gt; 0 gives a minimum. A zero second derivative is inconclusive.</p><div class="worked"><h3>Example: f(x) = x³ − 12x</h3><p>Differentiate: f′(x) = 3x² − 12. The equation f′(x) = 0 gives x = −2 and x = 2. Substitution gives (−2,16) and (2,−16). The derivative is positive outside (−2,2) and negative inside it. Therefore the first point is a maximum and the second is a minimum. Their tangent lines are y = 16 and y = −16.</p></div><h3>Tangents and concavity</h3><p>The tangent at a differentiable point (a,f(a)) has equation y − f(a) = f′(a)(x − a). Concavity concerns changes of slope, not whether the function is rising. Positive f″ means slopes increase; negative f″ means slopes decrease. An inflection point requires a change of concavity at a point on the graph. For f(x)=x³+2x, f″(x)=6x changes sign at 0, and the tangent there is y=2x.</p><h3>Asymptotes</h3><p>A vertical asymptote x=a requires an infinite one-sided limit. A zero denominator that cancels may produce a removable hole instead. A line y=mx+b is an oblique asymptote if f(x)−(mx+b) tends to zero as x approaches positive or negative infinity. Polynomial division gives the candidate for rational functions: (x²+1)/(x−2)=x+2+5/(x−2), so x=2 and y=x+2 are asymptotes.</p><h3>Derivatives and antiderivatives</h3><p>Differentiate each polynomial term using d(xⁿ)/dx=nxⁿ⁻¹. Integration reverses that operation: an antiderivative of xⁿ is xⁿ⁺¹/(n+1) when n≠−1. All antiderivatives on a connected interval differ by a constant. For g′(x)=6x−4 and g(1)=5, g(x)=3x²−4x+C; substitution gives C=6. Without the initial value, infinitely many vertical translations are valid.</p><h3>Designing a cubic</h3><p>If a cubic has stationary points at a and b, its derivative is k(x−a)(x−b) for nonzero k. Integrate the expanded polynomial, then use the given point to fix the additive constant. The sign of k determines which stationary point is a maximum. Different positive values of k give different valid designs when the requested signs allow them.</p><p class="ws-muted">Constructed functions accept the existing Axion expression syntax. Graded derivative and cubic tasks use exact rational polynomial coefficients; general transcendental equations are not symbolically graded.</p>`;
    render();
})();
