(function () {
    const $ = (id) => document.getElementById(id);
    const fmt = n => Number(n.toPrecision(7)).toString().replace(/-/g, '−');
    const create = (tag, text, cls) => {
        const node = document.createElement(tag);
        if (text !== undefined)
            node.textContent = text;
        if (cls)
            node.className = cls;
        return node;
    };
    const button = (text, action, cls = 'secondary') => {
        const b = create('button', text, cls);
        b.type = 'button';
        b.addEventListener('click', action);
        return b;
    };
    const numeric = text => {
        try {
            if (!text.trim())
                return NaN;
            return WorkshopMath.value(text.replace(',', '.'));
        }
        catch {
            return NaN;
        }
    };
    function table(target, headings, rows, choose, selected) {
        const t = create('table', undefined, 'math-table quad-table');
        const head = t.createTHead().insertRow();
        for (const text of headings)
            head.append(create('th', text));
        const body = t.createTBody();
        rows.forEach((row, i) => {
            const tr = body.insertRow();
            if (i === selected)
                tr.classList.add('selected');
            row.forEach((value, j) => {
                const td = tr.insertCell();
                if (choose && j === 0) {
                    const b = button(String(value), () => choose(i), 'quad-row-select');
                    b.setAttribute('aria-pressed', String(i === selected));
                    td.append(b);
                }
                else
                    td.textContent = String(value);
            });
        });
        target.replaceChildren(t);
    }
    let plotId = 0;
    function plot(target, curves, bounds, points = [], guides = [], onClick) {
        const { xmin, xmax, ymin, ymax } = bounds;
        const L = 49, R = 572, T = 17, B = 300;
        const px = x => L + (x - xmin) / (xmax - xmin) * (R - L);
        const py = y => B - (y - ymin) / (ymax - ymin) * (B - T);
        const tag = (name, attrs, text) => {
            const el = document.createElementNS('http://www.w3.org/2000/svg', name);
            for (const [k, v] of Object.entries(attrs || {}))
                el.setAttribute(k, v);
            if (text !== undefined)
                el.textContent = text;
            return el;
        };
        const svg = tag('svg', { viewBox: '0 0 590 332', role: 'img', 'aria-label': target.getAttribute('aria-label') || 'Function graph' });
        const id = 'quad-plot-' + ++plotId;
        const clip = tag('clipPath', { id });
        clip.append(tag('rect', { x: L, y: T, width: R - L, height: B - T }));
        const defs = tag('defs');
        defs.append(clip);
        svg.append(defs);
        const line = (x1, y1, x2, y2, attrs) => tag('line', { x1: px(x1), y1: py(y1), x2: px(x2), y2: py(y2), ...attrs });
        function ticks(lo, hi) {
            const raw = (hi - lo) / 7;
            const power = 10 ** Math.floor(Math.log10(raw));
            const step = ([1, 2, 5, 10].find(n => n * power >= raw) || 10) * power;
            const arr = [];
            for (let n = Math.ceil(lo / step); n * step <= hi + step * 1e-8; n++)
                arr.push(n * step);
            return arr;
        }
        for (const x of ticks(xmin, xmax)) {
            svg.append(line(x, ymin, x, ymax, { stroke: x === 0 ? 'var(--axis)' : 'var(--grid)', 'stroke-width': x === 0 ? 1.5 : 1 }));
            svg.append(tag('text', { x: px(x), y: B + 19, 'text-anchor': 'middle' }, fmt(x)));
        }
        for (const y of ticks(ymin, ymax)) {
            svg.append(line(xmin, y, xmax, y, { stroke: y === 0 ? 'var(--axis)' : 'var(--grid)', 'stroke-width': y === 0 ? 1.5 : 1 }));
            svg.append(tag('text', { x: L - 8, y: py(y) + 4, 'text-anchor': 'end' }, fmt(y)));
        }
        svg.append(tag('text', { x: R, y: B + 30, 'text-anchor': 'end' }, 'x (input)'));
        svg.append(tag('text', { x: L + 5, y: T - 4 }, 'y (output)'));
        const g = tag('g', { 'clip-path': `url(#${id})` });
        guides.forEach(([x1, y1, x2, y2]) => g.append(line(x1, y1, x2, y2, { stroke: 'var(--axis)', 'stroke-dasharray': '5 4', 'stroke-width': 1.8 })));
        curves.forEach(({ f, reference, breakJumps }) => {
            let d = '', drawing = false, previousY = NaN;
            for (let i = 0; i <= 300; i++) {
                const x = xmin + (xmax - xmin) * i / 300, y = f(x);
                if (!Number.isFinite(y) || Math.abs(y) > 1e9) {
                    drawing = false;
                    continue;
                }
                if (breakJumps && drawing && Math.abs(y - previousY) > (ymax - ymin) * .45) drawing = false;
                previousY = y;
                d += `${drawing ? 'L' : 'M'}${px(x).toFixed(2)} ${py(Math.max(ymin - 10 * (ymax - ymin), Math.min(ymax + 10 * (ymax - ymin), y))).toFixed(2)} `;
                drawing = true;
            }
            g.append(tag('path', { d, fill: 'none', stroke: reference ? 'var(--graph-secondary)' : 'var(--accent)', 'stroke-width': reference ? 2 : 3, 'stroke-dasharray': reference ? '6 5' : 'none' }));
        });
        for (const p of points) {
            g.append(tag('circle', { cx: px(p.x), cy: py(p.y), r: p.active ? 6 : 4, fill: 'var(--accent)', stroke: 'var(--paper)', 'stroke-width': 1.5 }));
            if (p.label)
                g.append(tag('text', { x: px(p.x) + (p.x > (xmin + xmax) / 2 ? -9 : 9), y: py(p.y) + (p.y > (ymin + ymax) / 2 ? 17 : -10), 'text-anchor': p.x > (xmin + xmax) / 2 ? 'end' : 'start' }, p.label));
        }
        svg.append(g);
        if (onClick)
            svg.addEventListener('click', event => {
                const matrix = svg.getScreenCTM();
                if (!matrix)
                    return;
                const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
                if (p.x < L || p.x > R || p.y < T || p.y > B)
                    return;
                onClick(Math.round(xmin + (p.x - L) / (R - L) * (xmax - xmin)), Math.round(ymax - (p.y - T) / (B - T) * (ymax - ymin)));
            });
        target.replaceChildren(svg);
    }
    function mapping() {
        let selected = 1;
        const xs = [-2, -1, 0, 1, 2];
        function draw() {
            const square = $('mapping-rule').value === 'square', f = square ? x => x * x : x => 2 * x + 1;
            const x = xs[selected], y = f(x);
            table($('mapping-table'), ['Input x', 'Output f(x)'], xs.map(t => [fmt(t), fmt(f(t))]), i => {
                selected = i;
                draw();
            }, selected);
            plot($('mapping-graph'), [{ f }], { xmin: -3, xmax: 3, ymin: -5, ymax: 10 }, xs.map(t => ({ x: t, y: f(t), active: t === x, label: t === x ? `(${fmt(x)}, ${fmt(y)})` : '' })), [[x, 0, x, y], [0, y, x, y]]);
            $('mapping-explanation').textContent = square ? `f(${fmt(x)}) = (${fmt(x)})² = ${fmt(y)}. The point is (${fmt(x)}, ${fmt(y)}).` : `f(${fmt(x)}) = 2(${fmt(x)}) + 1 = ${fmt(y)}. The point is (${fmt(x)}, ${fmt(y)}).`;
        }
        $('mapping-rule').addEventListener('change', draw);
        draw();
    }
    function differences() {
        let selected = 1;
        function draw() {
            const linear = $('difference-rule').value === 'linear', g = linear ? x => 2 * x : x => 2 * x * x - x + 1, f = x => x * x;
            table($('difference-table'), ['Input interval', 'Rise of x²', linear ? 'Rise of 2x' : 'Rise of 2x² − x + 1'], [0, 1, 2, 3].map(x => [`${x} → ${x + 1}`, fmt(f(x + 1) - f(x)), fmt(g(x + 1) - g(x))]), i => {
                selected = i;
                draw();
            }, selected);
            const x = selected, y = f(x), z = f(x + 1);
            plot($('difference-graph'), [{ f: g, reference: true }, { f }], { xmin: -.5, xmax: 4.5, ymin: -3, ymax: linear ? 22 : 42 }, [{ x, y, active: true }, { x: x + 1, y: z, active: true }], [[x, y, x + 1, y], [x + 1, y, x + 1, z], [x, g(x), x + 1, g(x)], [x + 1, g(x), x + 1, g(x + 1)]]);
            $('difference-explanation').textContent = `Blue: x² rises by ${fmt(z - y)}. Dashed: the comparison rises by ${fmt(g(x + 1) - g(x))}. ${linear ? 'The dashed line has the same rise in every unit interval.' : 'Both are quadratics, but their constant second differences are 2 and 4.'}`;
        }
        $('difference-rule').addEventListener('change', draw);
        draw();
    }
    function formula(a, h, k) {
        const term = h === 0 ? 'x' : `(x ${h < 0 ? '+' : '−'} ${fmt(Math.abs(h))})`;
        return `f(x) = ${a === 1 ? '' : a === -1 ? '−' : fmt(a)}${term}²${k === 0 ? '' : ` ${k < 0 ? '−' : '+'} ${fmt(Math.abs(k))}`}`;
    }
    function compare() {
        function draw() {
            const a = numeric($('compare-a').value);
            if (!Number.isFinite(a) || Math.abs(a) > 10) {
                $('comparison-caption').textContent = 'Enter a number between −10 and 10 (fractions are accepted).';
                $('comparison-graph').replaceChildren();
                $('compare-table').replaceChildren();
                return;
            }
            plot($('comparison-graph'), [{ f: x => x * x, reference: true }, { f: x => a * x * x }], { xmin: -3, xmax: 3, ymin: -12, ymax: 12 }, [-2, -1, 0, 1, 2].map(x => ({ x, y: a * x * x, active: x === 0 })));
            $('comparison-caption').textContent = a === 0 ? 'f(x) = 0 is a constant function, not a quadratic. The squared term has disappeared.' : `${formula(a, 0, 0)}. ${a > 0 ? 'Opens upward; minimum' : 'Opens downward; maximum'} at (0, 0). ${Math.abs(a) > 1 ? 'Greater vertical stretch.' : Math.abs(a) < 1 ? 'Smaller vertical stretch.' : 'Same vertical scale.'}`;
            table($('compare-table'), ['x', 'Original x²', 'New ax²'], [-2, -1, 0, 1, 2].map(x => [fmt(x), fmt(x * x), fmt(a * x * x)]));
        }
        $('compare-a').addEventListener('input', draw);
        draw();
    }
    function translation() {
        const ids = ['translate-a', 'translate-h', 'translate-k'];
        function draw() {
            const [a, h, k] = ids.map(id => numeric($(id).value));
            if (![a, h, k].every(Number.isFinite) || a === 0 || Math.abs(a) > 5 || Math.abs(h) > 5 || Math.abs(k) > 8) {
                $('translation-caption').textContent = 'Enter a nonzero a between −5 and 5, h between −5 and 5, and k between −8 and 8.';
                $('translation-graph').replaceChildren();
                $('translation-table').replaceChildren();
                return;
            }
            const f = x => a * (x - h) ** 2 + k;
            const points = [-1, 0, 1].map(u => ({ x: u + h, y: a * u * u + k, active: u === 0, label: u === 0 ? `V (${fmt(h)}, ${fmt(k)})` : '' }));
            plot($('translation-graph'), [{ f: x => x * x, reference: true }, { f }], { xmin: -6, xmax: 6, ymin: -12, ymax: 12 }, points, [[h, -12, h, 12]], (x, y) => {
                if (Math.abs(x) > 5 || Math.abs(y) > 8) {
                    $('translation-caption').textContent = 'Choose a vertex within −5 ≤ h ≤ 5 and −8 ≤ k ≤ 8.';
                    return;
                }
                $('translate-h').value = x;
                $('translate-k').value = y;
                draw();
            });
            $('translation-caption').textContent = `${formula(a, h, k)}. Axis x = ${fmt(h)}. ${a > 0 ? 'Minimum' : 'Maximum'} value ${fmt(k)}, range y ${a > 0 ? '≥' : '≤'} ${fmt(k)}.`;
            table($('translation-table'), ['Original point (u, u²)', 'New point (u+h, au²+k)'], [-1, 0, 1].map(u => [`(${fmt(u)}, ${fmt(u * u)})`, `(${fmt(u + h)}, ${fmt(a * u * u + k)})`]));
        }
        ids.forEach(id => $(id).addEventListener('input', draw));
        $('translate-reset').addEventListener('click', () => {
            ids.forEach((id, i) => $(id).value = [1, 0, 0][i]);
            draw();
        });
        draw();
    }
    // A separate scratch notebook for each exercise; its rows are deliberately not answer fields.
    function notebook(container, id, task = null, options = {}) {
        const lesson = document.body.dataset.lesson;
        const vectorMode = /^vectors-/.test(lesson) && !!window.VectorSymbolic;
        const symbolicMode = /^(vectors|curved|plane)-/.test(lesson) && !!window.VectorSymbolic;
        const key = task ? 'axion-notebook-' + task.id : 'axion-notebook-' + lesson + '-' + id;
        const storage = window.AxionStorage || localStorage;
        const blank = () => ({ type: 'math', value: '' });
        let rows = [blank()], rootAnswers = ['', ''];
        try {
            const data = JSON.parse(storage.getItem(key) || 'null') || task?.latest;
            if (task?.type === 'limit' && typeof data?.answer === 'string') rootAnswers[0] = data.answer;
            if (task?.type === 'equation' && Array.isArray(data?.answer)) rootAnswers = [0, 1].map(i => NotebookNotation.readable(String(data.answer[i] || '')));
            if (Array.isArray(data?.rows) && typeof data.rows[0] === 'string') data.rows = data.rows.map(value => ({ type: 'math', value }));
            if (Array.isArray(data?.rows) && data.rows.length)
                rows = data.rows.slice(0, 40).filter(r => ['math', 'text'].includes(r.type) && typeof r.value === 'string').map(r => ({ type: r.type, value: (r.type === 'math' ? NotebookNotation.readable(r.value) : r.value).slice(0, 500) }));
            if (!rows.length)
                rows = [blank()];
        }
        catch {
        }
        let selected = 0, editing = true, before = [], after = [], entries = [], busy = false;
        const clearChecks = () => {
            if (!task) return;
            entries.forEach(e => { e.checkMessage.textContent = ''; e.checkMessage.className = 'quad-line-feedback'; });
            const result = panel.querySelector(':scope > .quad-notebook-body > .feedback');
            if (result) { result.textContent = ''; result.className = 'feedback'; }
        };
        const panel = create('details', undefined, 'quad-notebook');
        panel.append(create('summary', task ? 'Notebook — check your transformations' : 'Notebook — work out your solution'));
        if (task) panel.open = true;
        const body = create('div', undefined, 'quad-notebook-body');
        panel.append(body);
        body.append(create('p', task ? (task.type === 'limit' ? 'Write equivalent expressions near the target, one per math line. Keep the excluded input in mind. End with an expression that can be evaluated at the target, then enter the limit.' : task.type === 'equation' ? 'Write an equivalent equation, including the equals sign, on each math line. Keep both possible roots until you can list them separately below. Text notes are not graded.' : 'Write equivalent expressions in separate math lines. Check each step or the whole transformation. Text notes are not graded.') : (vectorMode ? 'Write vectors with the 2D or 3D vector keys. Name a vector (for example, u = ⟨2, 1⟩) to reuse it in later lines. Use the operation tools to write an expression, then calculate or check it. Enter adds a line; Alt + ↑/↓ switches lines.' : /^integral-/.test(lesson) ? 'Write your working in separate lines. Use the math keys for algebra or insert ∫, ∑ and Δ for integral notation. For a full integral or a substitution with bounds, use a text line if needed. Algebra tools check expressions, not integral symbols. Enter adds a line.' : 'Write your working in separate lines. Type normally or use the math keys. Use the visual fraction, power and root keys, or type / and ^. Arrow keys move between parts; Enter adds a line. Text mode is available for unusual notation.'), 'small'));
        if (options.scratchOnly) body.firstElementChild.textContent = 'Write your working here using mathematical and text lines. Use the visual math keys, edit any line and press Enter to add a line. Automatic solving tools are not available in an examination.';
        const top = create('div', undefined, 'quad-actions quad-note-top');
        const toolbar = create('div', undefined, 'quad-actions quad-notebook-tools');
        const list = create('div', undefined, 'quad-notebook-rows');
        const actions = create('div', undefined, 'quad-actions quad-math-actions');
        const lineActions = create('div', undefined, 'quad-actions quad-line-actions');
        const status = create('p', '', 'quad-note-status');
        status.setAttribute('role', 'status');
        const graph = create('div', undefined, 'graph');
        let disposePlot = null;
        graph.setAttribute('aria-label', 'Graph of selected notebook expression');
        const plotBox = create('div', undefined, 'quad-note-plot');
        plotBox.hidden = true;
        const plotCaption = create('p', '', 'small');
        plotBox.append(plotCaption, graph, button('Hide plot', () => {
            plotBox.hidden = true;
            disposePlot?.(); disposePlot = null;
        }));
        function save() {
            try {
                storage.setItem(key, JSON.stringify(task?.type === 'equation' ? { rows, answer: rootAnswers } : task?.type === 'limit' ? { rows, answer: rootAnswers[0] } : { rows }));
            }
            catch {
                status.textContent = 'Could not save this notebook.';
            }
        }
        function snapshot() {
            return JSON.stringify(rows);
        }
        function remember() {
            before.push(snapshot());
            if (before.length > 100)
                before.shift();
            after = [];
        }
        function focus(index, pos) {
            selected = Math.max(0, Math.min(rows.length - 1, index));
            editing = true;
            highlight();
            const input = entries[selected]?.input;
            if (entries[selected]?.editor) {
                entries[selected].editor.focus(true);
            } else if (input) {
                input.focus();
                const n = pos ?? input.value.length;
                input.setSelectionRange(n, n);
            }
        }
        function highlight() {
            entries.forEach((entry, i) => {
                const active = i === selected && editing;
                entry.row.classList.toggle('active', active);
                entry.input.hidden = !active || !!entry.editor;
                if (entry.editor) entry.editor.element.hidden = !active;
                entry.edit.hidden = active;
                entry.preview.hidden = true;
                entry.controls.hidden = !active;
                if (active) {
                    entry.controls.append(toolbar, lineActions, actions, status);
                    toolbar.hidden = rows[i].type !== 'math' || !!entry.editor;
                    actions.hidden = rows[i].type !== 'math' || options.scratchOnly === true;
                    if(symbolicMode) refreshVectorTools();
                }
            });
            up.disabled = selected === 0;
            down.disabled = selected === rows.length - 1;
        }
        function refreshButtons() {
            undo.disabled = !before.length;
            redo.disabled = !after.length;
        }
        function change(action, index = selected) {
            remember();
            clearChecks();
            action();
            selected = Math.max(0, Math.min(rows.length - 1, index));
            editing = true;
            status.textContent = '';
            render();
            save();
            focus(selected);
        }
        function history(back) {
            const source = back ? before : after, dest = back ? after : before;
            if (!source.length)
                return;
            dest.push(snapshot());
            rows = JSON.parse(source.pop());
            clearChecks();
            selected = Math.min(selected, rows.length - 1);
            editing = true;
            status.textContent = '';
            render();
            save();
            focus(selected);
        }
        const undo = button('Undo', () => history(true)), redo = button('Redo', () => history(false));
        function add(type = 'math', value = '') {
            if (rows.length >= (task ? 24 : 40)) {
                status.textContent = 'Notebook is full. Remove a line to add another.';
                return;
            }
            change(() => rows.splice(selected + 1, 0, { type, value }), selected + 1);
        }
        const up = button('Move up', () => change(() => {
            [rows[selected - 1], rows[selected]] = [rows[selected], rows[selected - 1]];
        }, selected - 1));
        const down = button('Move down', () => change(() => {
            [rows[selected], rows[selected + 1]] = [rows[selected + 1], rows[selected]];
        }, selected + 1));
        top.append(button('+ Math line', () => add()), button('+ Text line', () => add('text')), undo, redo);
        if (!options.scratchOnly && /^(quadratic|limits|derivative|integral|plane|vectors|curved)-/.test(lesson || '')) {
            const reference = create('a', 'Handbook ↗', 'secondary');
            reference.href = 'exam-center.html?view=handbook&topic=' + lesson.split('-')[0];
            reference.target = '_blank'; reference.rel = 'noopener';
            top.append(reference);
        }
        lineActions.append(button('Done editing', () => { editing = false; highlight(); entries[selected].edit.focus(); }), up, down, button('Duplicate line', () => add(rows[selected].type, rows[selected].value)), button('Delete line', () => change(() => {
            rows.splice(selected, 1);
            if (!rows.length)
                rows = [blank()];
        }, selected)));
        function insert(template) {
            const r = rows[selected];
            if (r.type !== 'math') {
                status.textContent = 'Select a math line first.';
                return;
            }
            const input = entries[selected].input, a = input.selectionStart, b = input.selectionEnd, s = r.value.slice(a, b);
            const [text, offset] = template(s);
            remember();
            clearChecks();
            r.value = (r.value.slice(0, a) + text + r.value.slice(b)).slice(0, 500);
            render();
            save();
            focus(selected, Math.min(a + offset, r.value.length));
        }
        toolbar.append(button('Fraction', () => insert(s => [s ? `(${s})/()` : '()/()', s ? s.length + 4 : 1])), button('Power', () => insert(s => [s ? `(${s})^()` : '^()', s ? s.length + 4 : 2])), button('√', () => insert(s => [s ? `√(${s})` : '√()', s ? s.length + 3 : 2])), button('±', () => insert(() => ['±', 1])), button('≤', () => insert(() => ['≤', 1])), button('≥', () => insert(() => ['≥', 1])), button('π', () => insert(() => ['π', 1])), button('∞', () => insert(() => ['∞', 1])));
        function expression(index = selected) {
            let text = rows[index].value.trim();
            if (rows[index].type !== 'math' || !text)
                throw Error('Select a nonempty math line.');
            const match = text.match(/^(?:f\(x\)|g\(x\)|y)\s*=\s*(.+)$/i);
            if (match)
                text = match[1];
            if (text.includes('='))
                throw Error('Select an expression or a function of the form y = …, not an equation to solve.');
            return NotebookNotation.normalize(text);
        }
        function display(target, row) {
            target.replaceChildren();
            if (!row.value.trim()) {
                target.append(create('span', row.type === 'math' ? 'Empty math line' : 'Empty text line', 'small'));
                return;
            }
            if (row.type === 'text') {
                target.append(document.createTextNode(row.value));
                return;
            }
            target.append(vectorMode ? MathField.display(row.value, true) : NotebookNotation.display(row.value));
        }
        function refresh(entry, r) {
            display(entry.preview, r);
            display(entry.edit, r);
            entry.edit.append(create('span', 'Edit', 'quad-edit-label'));
            entry.preview.hidden = !!entry.editor || r.type === 'text' || !r.value.trim();
        }
        function render() {
            list.replaceChildren();
            entries = [];
            rows.forEach((r, i) => {
                const row = create('div', undefined, 'quad-note-row');
                const n = create('span', String(i + 1), 'quad-note-number');
                const area = create('div', undefined, 'quad-note-content');
                const edit = button('', () => {
                    status.textContent = '';
                    focus(i);
                }, 'quad-note-edit');
                edit.setAttribute('aria-label', `Edit line ${i + 1}`);
                const input = create(r.type === 'math' ? 'input' : 'textarea');
                if (r.type === 'math')
                    input.type = 'text';
                else
                    input.rows = 2;
                input.maxLength = 500;
                input.value = r.value;
                input.placeholder = r.type === 'text' ? 'Explain your reasoning…' : 'e.g. 2(x−1)²−1';
                input.setAttribute('aria-label', `${r.type === 'math' ? 'Math' : 'Text'} line ${i + 1}`);
                input.spellcheck = r.type === 'text';
                input.autocomplete = 'off';
                if (vectorMode && r.type === 'math') input.dataset.vectorLine = 'true';
                const view = create('div', undefined, 'quad-note-preview');
                const controls = create('div', undefined, 'quad-note-controls');
                const checkMessage = create('p', '', 'quad-line-feedback');
                area.append(edit, input, view, controls, checkMessage);
                row.append(n, area);
                list.append(row);
                const editor = r.type === 'math' && window.MathField ? MathField.mount(input) : null;
                const entry = { row, input, preview: view, edit, controls, checkMessage, editor };
                entries.push(entry);
                refresh(entry, r);
                input.addEventListener('focus', () => {
                    if (selected !== i) {
                        selected = i;
                        highlight();
                    }
                });
                input.addEventListener('input', event => {
                    event.stopPropagation();
                    remember();
                    clearChecks();
                    const cursor = input.selectionStart;
                    r.value = r.type === 'math' && !entry.editor ? NotebookNotation.readable(input.value) : input.value;
                    if (r.value !== input.value) {
                        const position = Math.min(r.value.length, cursor + r.value.length - input.value.length);
                        input.value = r.value;
                        input.setSelectionRange(position, position);
                    }
                    refresh(entry, r);
                    save();
                    refreshButtons();
                    if(symbolicMode) refreshVectorTools();
                    status.textContent = '';
                });
                (editor?.element || input).addEventListener('keydown', event => {
                    if (event.target.tagName === 'BUTTON') return;
                    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
                        event.preventDefault();
                        history(!event.shiftKey);
                    }
                    else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
                        event.preventDefault();
                        history(false);
                    }
                    else if (event.key === 'Escape') {
                        editing = false;
                        highlight();
                        entry.edit.focus();
                    }
                    else if (event.key === 'Enter' && r.type === 'math') {
                        event.preventDefault();
                        selected = i;
                        add();
                    }
                    else if (event.key === 'ArrowUp' && event.altKey) {
                        event.preventDefault();
                        focus(i - 1);
                    }
                    else if (event.key === 'ArrowDown' && event.altKey) {
                        event.preventDefault();
                        focus(i + 1);
                    }
                });
            });
            highlight();
            refreshButtons();
        }
        function useMath(operation) {
            try {
                const text = expression();
                if (operation === 'compare') {
                    let previous = selected - 1;
                    while (previous >= 0 && (rows[previous].type !== 'math' || !rows[previous].value.trim()))
                        previous--;
                    if (previous < 0)
                        throw Error('Write another math line above this one to compare.');
                    const equivalent = WorkshopMath.same(WorkshopMath.coefficients(text), WorkshopMath.coefficients(expression(previous)));
                    status.textContent = equivalent ? 'The two polynomial expressions are equivalent.' : 'The expressions differ. Check expansion, signs and coefficients. This comparison is not an equation-solving check.';
                    return;
                }
                if (operation === 'evaluate') {
                    try {
                        const p = WorkshopMath.coefficients(text);
                        if (p.length !== 1)
                            throw Error('A constant expression must not depend on x.');
                        add('math', WorkshopMath.ratText(p[0]));
                        status.textContent = 'Exact value added on a new line.';
                    }
                    catch (e) {
                        const ast = AxionExpression.parse(text);
                        const usesX = n => n.type === 'name' && n.value === 'x' || [n.left, n.right, n.child, n.argument].some(v => v && usesX(v));
                        if (usesX(ast))
                            throw Error('A constant expression must not depend on x.');
                        const v = AxionExpression.compile(text)(0);
                        if (!Number.isFinite(v))
                            throw Error('This expression has no finite real value.');
                        add('math', String(Number(v.toPrecision(10))));
                        status.textContent = 'Numerical value added on a new line (rounded to 10 significant digits if necessary).';
                    }
                    return;
                }
                if (operation === 'plot' && lesson.startsWith('limits-')) {
                    const f = AxionExpression.compile(text);
                    const center = task?.type === 'limit' ? task.at : 0;
                    const xmin = center - 5, xmax = center + 5;
                    const samples = Array.from({ length: 301 }, (_, i) => f(xmin + (xmax - xmin) * i / 300)).filter(v => Number.isFinite(v) && Math.abs(v) < 1e7).sort((a, b) => a - b);
                    if (!samples.length) throw Error('No finite real values in this plotting window.');
                    const low = Math.min(0, samples[Math.floor((samples.length - 1) * .05)]);
                    const high = Math.max(0, samples[Math.ceil((samples.length - 1) * .95)]);
                    const pad = Math.max(1, (high - low) * .12);
                    plotBox.hidden = false;
                    plot(graph, [{ f, breakJumps: true }], { xmin, xmax, ymin: low - pad, ymax: high + pad });
                    plotCaption.replaceChildren(document.createTextNode('Approximate plot of '), NotebookNotation.display(text));
                    status.textContent = 'This sampled graph is a visual check only. Holes or rapid changes may be missed; use algebra to justify a limit.';
                    plotBox.scrollIntoView({ block: 'nearest' });
                    return;
                }
                const p = WorkshopMath.coefficients(text);
                if (operation === 'differentiate' || operation === 'integrate') {
                    const coeff = operation === 'differentiate' ? WorkshopMath.derivative(p) : [WorkshopMath.zero(), ...p.map((c,i)=>WorkshopMath.div(c,WorkshopMath.rational(BigInt(i+1))))];
                    add('math', WorkshopMath.text(WorkshopMath.polyNode(coeff)) + (operation === 'integrate' ? '+C' : ''));
                    status.textContent = operation === 'differentiate' ? 'Polynomial derivative added. Compare it with your own calculation.' : 'One antiderivative plus an arbitrary constant C added.';
                    return;
                }
                if (operation === 'expand') {
                    const result = WorkshopMath.text(WorkshopMath.polyNode(p));
                    add('math', NotebookNotation.readable(result));
                    status.textContent = 'Equivalent expanded polynomial added on a new line.';
                }
                else {
                    if (p.length > 3)
                        throw Error('This lesson plots constant, linear and quadratic expressions.');
                    const coeff = p.map(WorkshopMath.num), f = x => coeff.reduceRight((v, c) => v * x + c, 0);
                    const h = p.length === 3 ? -coeff[1] / (2 * coeff[2]) : 0;
                    if (!Number.isFinite(h) || Math.abs(h) > 1000)
                        throw Error('The vertex is outside the notebook plotting range.');
                    const xmin = Math.min(-5, Math.floor(h) - 3), xmax = Math.max(5, Math.ceil(h) + 3);
                    let vals = [0, f(xmin), f(xmax), f(h)];
                    if (vals.some(v => !Number.isFinite(v) || Math.abs(v) > 1e8))
                        throw Error('Choose smaller coefficients to plot this expression.');
                    const lo = Math.min(...vals), hi = Math.max(...vals), pad = Math.max(1, (hi - lo) * .12);
                    plotBox.hidden = false;
                    plot(graph, [{ f }], { xmin, xmax, ymin: lo - pad, ymax: hi + pad }, p.length === 3 ? [{ x: h, y: f(h), label: `V (${fmt(h)}, ${fmt(f(h))})`, active: true }] : []);
                    plotCaption.replaceChildren(document.createTextNode('Plot of '), NotebookNotation.display(text));
                    status.textContent = 'The plot below shows this expression, not a checked solution.';
                    plotBox.scrollIntoView({ block: 'nearest' });
                }
            }
            catch (e) {
                status.textContent = e.message;
            }
        }
        function transformEquation(moveLeft) {
            try {
                const row = rows[selected];
                if (row.type !== 'math') throw Error('Select a math line.');
                const sides = NotebookNotation.normalize(row.value).split('=');
                if (sides.length !== 2 || sides.some(s => !s.trim())) throw Error('Write an equation with two sides.');
                const left = WorkshopMath.coefficients(sides[0]), right = WorkshopMath.coefficients(sides[1]);
                const format = p => WorkshopMath.text(WorkshopMath.polyNode(p));
                const result = moveLeft ? format(WorkshopMath.plus(left, right.map(WorkshopMath.neg))) + '=0' : format(left) + '=' + format(right);
                if (NotebookNotation.normalize(row.value).replace(/\s/g, '') === result.replace(/\s/g, '')) throw Error('The equation is already in this form.');
                add('math', NotebookNotation.readable(result));
                status.textContent = moveLeft ? 'Both sides were reduced by the original right side.' : 'Both sides expanded on a new line.';
            } catch (e) { status.textContent = e.message; }
        }
        let vectorNames, operationSelect, operands, vectorHelp, vectorTool;
        function earlier(index=selected) {
            return VectorSymbolic.context(rows.slice(0,index).filter(r=>r.type==='math').map(r=>r.value));
        }
        function refreshVectorTools() {
            if(!vectorNames) return;
            const context = earlier();
            vectorNames.replaceChildren();
            if (!context.size) vectorNames.append(create('span',vectorMode?'No named values yet. Define u = ⟨2, 1⟩ on a line above this one.':'No named quantities yet. Write r=3 on an earlier line.','small'));
            else for(const [name,value] of context) {
                const chip=create('span',undefined,'vector-name');
                chip.append(MathField.display(name+'='+VectorSymbolic.format(value),true));vectorNames.append(chip);
            }
            operands.forEach((select,i)=>{
                const keep=select.value;
                select.replaceChildren();
                const option=create('option',`Choose ${i===0?'first':i===1?'second':'third'} vector…`); option.value='';select.append(option);
                for(const [name,value] of context) if(VectorSymbolic.isVec(value)) {const op=create('option',name);op.value=name;select.append(op);}
                if([...select.options].some(o=>o.value===keep)) select.value=keep;
                else if(select.options.length>i+1) select.selectedIndex=i+1;
            });
        }
        function vectorAction(action) {
            try {
                const V=VectorSymbolic, text=rows[selected].value.trim(), context=earlier();
                if(!text)throw Error('Write a vector or an expression first.');
                if(action==='check') {
                    const declaration=text.match(/^([a-zA-Z][a-zA-Z0-9]*)\s*=/);
                    if(declaration&&!context.has(declaration[1])&&text.split('=').length===2) throw Error('This is a definition. Use Calculate / simplify, or write an equality using a name defined on an earlier line.');
                    status.textContent=V.check(text,context)?'The equality is algebraically correct wherever both sides are defined.':'The two sides are different. Check the components and operations.';
                    return;
                }
                const result=V.evaluate(text,context);
                if(action==='compare') {
                    let prev=selected-1;while(prev>=0&&(rows[prev].type!=='math'||!rows[prev].value.trim()))prev--;
                    if(prev<0)throw Error('Write another mathematical line above this one.');
                    const old=V.evaluate(rows[prev].value,earlier(prev));
                    status.textContent=V.equal(result,old)?'Both lines have the same algebraic value wherever defined.':'The results differ. Check each component or the scalar expression.';
                    return;
                }
                if(action==='draw') {
                    const values=V.numericVector(result);
                    disposePlot?.(); disposePlot=null;
                    plotBox.hidden=false;
                    plotCaption.textContent='Vector from the origin to its endpoint';
                    disposePlot=window.VectorUI?.preview(graph,values) || null;
                    status.textContent='Drawing of the selected vector. Numerical components are required.';
                    plotBox.scrollIntoView({block:'nearest'});return;
                }
                if(action==='length'||action==='unit') {
                    const length=V.length(result);
                    if(action==='unit'&&length==='0')throw Error('The zero vector has no unit direction.');
                    add('math', action==='length'?length:'⟨'+result.map(c=>'('+V.format(c)+')/('+length+')').join(', ')+'⟩');
                    status.textContent=action==='length'?'Magnitude added in exact square-root form.':'Unit vector written as the original vector divided by its magnitude. A nonzero vector is required.';
                    return;
                }
                const formatted=V.format(result);
                add('math',formatted);
                status.textContent='Exact result added. Symbolic denominators must be nonzero.';
            } catch(e) { status.textContent=e.message; }
        }
        if (symbolicMode) {
            actions.append(button('Calculate / simplify',()=>vectorAction('calculate')),button('Check equality',()=>vectorAction('check')),button('Compare previous line',()=>vectorAction('compare')));
            if(vectorMode)actions.append(button('Draw vector',()=>vectorAction('draw')));
            vectorTool=create('details',undefined,'vector-note-tools');
            vectorTool.append(create('summary',vectorMode?'Vector operations and named values':'Named quantities and equations'));
            vectorNames=create('div',undefined,'vector-note-names');vectorTool.append(vectorNames);
            const controls=create('div',undefined,'vector-op-controls');
            operationSelect=create('select');operationSelect.setAttribute('aria-label','Vector operation');
            const operations=[['add','Sum u + v',2],['subtract','Difference u − v',2],['dot','Dot product u · v',2],['cross','Cross product u × v',2],['proj','Projection of u onto v',2],['perp','Perpendicular remainder',2],['det','Signed area (2D determinant)',2],['triple','Triple product (u × v) · w',3],['norm2','Squared magnitude',1]];
            for(const [key,label] of operations){const opt=create('option',label);opt.value=key;operationSelect.append(opt);}
            operands=Array.from({length:3},(_,i)=>{const sel=create('select');sel.setAttribute('aria-label',`Operand ${i+1}`);return sel;});
            const update=()=>{const arity=operations.find(o=>o[0]===operationSelect.value)[2];operands.forEach((o,i)=>o.hidden=i>=arity);};
            operationSelect.addEventListener('change',update);update();
            controls.append(operationSelect,...operands,button('Insert operation',()=>{
                const op=operationSelect.value,arity=operations.find(o=>o[0]===op)[2],args=operands.slice(0,arity).map(o=>o.value);
                if(args.some(v=>!v)){status.textContent='Define the required vectors on earlier lines, then choose them here.';return;}
                const [a,b,c]=args;
                const expression=op==='add'?`${a}+${b}`:op==='subtract'?`${a}-${b}`:op==='dot'?`${a}·${b}`:op==='cross'?`${a}×${b}`:op==='triple'?`(${a}×${b})·${c}`:`${op}(${args.join(',')})`;
                if(!rows[selected].value.trim())change(()=>rows[selected].value=expression);else add('math',expression);
                status.textContent='Operation inserted. You can calculate it yourself or use Calculate / simplify.';
            }));
            vectorHelp=create('p','Operations use the named values defined above the active line. To work with parameters, use single letters such as t, a or b. Projection requires a nonzero direction.','small');
            if(vectorMode)vectorTool.append(controls,vectorHelp,button('Magnitude of selected vector',()=>vectorAction('length')),button('Unit direction',()=>vectorAction('unit')));
            else vectorTool.append(create('p','Define a quantity on a previous line, such as r=3 or h=4. Write V=π*r^2*h and calculate to get the exact value. The tools support π and square roots of rational numbers.','small'));
            const solver=create('div',undefined,'vector-solver');
            const solverLabel=create('label','Unknowns (one or two letters, e.g. a, b)');
            const unknowns=create('input');unknowns.type='text';unknowns.placeholder='a, b';unknowns.maxLength=12;unknowns.autocomplete='off';unknowns.spellcheck=false;unknowns.setAttribute('aria-label','Linear equation unknowns');solverLabel.append(unknowns);
            function solveLinear(count){
                try{
                    const vars=unknowns.value.trim().split(/[\s,]+/).filter(Boolean);
                    if(vars.length!==count)throw Error(count===1?'Enter one unknown, then select the equation line.':'Enter two unknowns, then select the second equation line.');
                    if(rows[selected].type!=='math')throw Error('Select a math equation line.');
                    let first=selected;const equations=[rows[selected].value];
                    if(count===2){first--;while(first>=0&&(rows[first].type!=='math'||!rows[first].value.trim()))first--;if(first<0)throw Error('Write the first equation on a math line above the second.');equations.unshift(rows[first].value);}
                    const solutions=VectorSymbolic.solve(equations,vars,earlier(first));
                    if(rows.length+solutions.length>40)throw Error('Notebook is full. Remove some lines first.');
                    const index=selected;change(()=>rows.splice(index+1,0,...solutions.map(value=>({type:'math',value}))),index+solutions.length);
                    status.textContent='Exact unique solution added. Substitute the values back into the original equation'+(count===2?'s.':'.');
                }catch(e){status.textContent=e.message;}
            }
            const solverButtons=create('div',undefined,'quad-actions');solverButtons.append(button('Solve selected equation',()=>solveLinear(1)),button('Solve two equations',()=>solveLinear(2)));
            solverButtons.append(button('Solve quadratic',()=>{try{const v=unknowns.value.trim();const solutions=VectorSymbolic.solveQuadratic(rows[selected].value,v,earlier());if(rows.length+solutions.length>40)throw Error('Notebook is full.');const index=selected;change(()=>rows.splice(index+1,0,...solutions.map(value=>({type:'math',value}))),index+solutions.length);status.textContent='Real roots added. Check both in the original equation.';}catch(e){status.textContent=e.message;}}));
            solver.append(create('strong','Equations'),solverLabel,solverButtons,create('p','For a two-equation system, write each equation on its own line and select the second one. Linear systems must have a unique solution. Quadratic equations must have rational coefficients.','small'));
            vectorTool.append(solver);actions.append(vectorTool);
        } else if (task?.type === 'equation') {
            actions.append(button('Expand both sides', () => transformEquation(false)), button('Move all terms to left', () => transformEquation(true)));
        } else {
            actions.append(button('Expand polynomial', () => useMath('expand')), button('Evaluate constant', () => useMath('evaluate')), button('Compare with previous line', () => useMath('compare')), button('Plot selected expression', () => useMath('plot')));
            if(!task && /^(derivative|integral)-/.test(lesson)) actions.append(button('Differentiate polynomial',()=>useMath('differentiate')),button('Find polynomial antiderivative',()=>useMath('integrate')));
        }
        body.append(top, list, plotBox);
        if (task) {
            const result = create('p', '', 'feedback');
            result.setAttribute('role', 'status');
            const checkActions = create('div', undefined, 'quad-actions');
            async function verify(finish) {
                if (busy) return;
                const mathRows = rows.map((r, index) => ({ ...r, index })).filter(r => r.type === 'math' && r.value.trim() && (finish || r.index <= selected));
                if (!mathRows.length || mathRows.length > 12) {
                    result.textContent = 'Enter between 1 and 12 nonempty math lines.';
                    return;
                }
                if (finish && task.type === 'limit' && !rootAnswers[0].trim()) { result.textContent = 'Enter the limit before checking the solution.'; return; }
                if (finish && task.type === 'equation' && rootAnswers.some(v => !v.trim())) { result.textContent = 'Enter both roots before checking the solution.'; return; }
                const version = snapshot() + JSON.stringify(rootAnswers);
                busy = true;
                checkLine.disabled = checkSolution.disabled = true;
                result.textContent = 'Checking…';
                try {
                    const response = await fetch('/api/course/' + lesson + '/notebook', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: task.id, rows: mathRows.map(r => NotebookNotation.normalize(r.value)), answer: task.type === 'equation' ? rootAnswers.map(NotebookNotation.normalize) : task.type === 'limit' ? NotebookNotation.normalize(rootAnswers[0]) : null, finish }) });
                    const data = await response.json();
                    if (!response.ok) throw Error(data.error || 'Check failed.');
                    if (data.status) document.dispatchEvent(new CustomEvent('notebook-status', { detail: data.status }));
                    if (version !== snapshot() + JSON.stringify(rootAnswers)) { result.textContent = 'Your working changed. Check the current lines again.'; return; }
                    entries.forEach(e => { e.checkMessage.textContent = ''; e.checkMessage.className = 'quad-line-feedback'; });
                    data.steps.forEach((step, i) => {
                        const entry = entries[mathRows[i].index];
                        entry.checkMessage.textContent = (step.correct ? 'Correct: ' : 'Check: ') + step.message;
                        entry.checkMessage.classList.add(step.correct ? 'good' : 'bad');
                    });
                    result.textContent = finish ? data.message : data.steps.every(s => s.correct) ? (task.type === 'equation' ? 'Checked lines preserve the original equation.' : 'Checked lines preserve the original expression.') : 'Review the marked lines.';
                    result.className = 'feedback ' + ((finish ? data.complete : data.steps.every(s => s.correct)) ? 'good' : 'bad');
                    if (data.complete) panel.querySelector('summary').textContent = 'Notebook — solved ✓';
                } catch (e) { result.textContent = e.message; result.className = 'feedback bad'; }
                finally { busy = false; checkLine.disabled = checkSolution.disabled = false; }
            }
            const checkLine = button('Check through selected line', () => verify(false));
            const checkSolution = button('Check solution', () => verify(true), 'primary');
            checkActions.append(checkLine, checkSolution);
            const worked = create('details', undefined, 'optional-solution');
            worked.append(create('summary', 'Worked solution'));
            worked.addEventListener('toggle', async () => {
                if (!worked.open || worked.dataset.loaded) return;
                worked.dataset.loaded = 'true';
                try {
                    const r = await fetch('/api/course/' + lesson + '/notebook/' + task.id + '/solution');
                    const data = await r.json();
                    if (!r.ok) throw Error(data.error || 'Could not load solution.');
                    for (const line of data.rows) {
                        const p = create('p'); p.append(NotebookNotation.display(line)); worked.append(p);
                    }
                    if (task.type === 'limit') { const p = create('p', 'Limit: '); p.append(NotebookNotation.display(data.answer)); worked.append(p); }
                    if (task.type === 'equation' && Array.isArray(data.answer)) {
                        const p = create('p', 'Roots: '); data.answer.forEach((value,i) => { if(i)p.append(document.createTextNode(' or ')); p.append(NotebookNotation.display('x='+value)); }); worked.append(p);
                    }
                } catch (e) { delete worked.dataset.loaded; worked.append(create('p', e.message)); }
            });
            if (task.type === 'equation') {
                const answers = create('div', undefined, 'fields quad-root-answers');
                rootAnswers.forEach((value,i) => {
                    const label = create('label', `Root ${i+1}`), input = create('input'), preview = create('div', undefined, 'square-answer-preview');
                    input.type = 'text'; input.value = value; input.maxLength = 140; input.placeholder = 'e.g. −3+√(7)'; input.autocomplete = 'off';
                    const update = () => { preview.replaceChildren(); if (input.value.trim()) preview.append(NotebookNotation.display(input.value)); };
                    input.addEventListener('input', () => { rootAnswers[i] = input.value; clearChecks(); save(); update(); });
                    input.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); verify(true); } });
                    label.append(input, preview); answers.append(label); if (window.MathField) { MathField.mount(input); preview.hidden = true; } else update();
                });
                body.append(create('p', 'Enter the two exact roots separately, in either order.', 'small'), answers);
            }
            if (task.type === 'limit') {
                const label = create('label', 'Limit at x = ' + task.at), input = create('input');
                input.type = 'text'; input.value = rootAnswers[0]; input.maxLength = 140; input.setAttribute('aria-label', 'Limit'); label.append(input); body.append(label);
                input.addEventListener('input', () => { rootAnswers[0] = input.value; clearChecks(); save(); });
                if (window.MathField) MathField.mount(input);
            }
            body.append(checkActions, result, worked);
            if (task.solved) panel.querySelector('summary').textContent = 'Notebook — solved ✓';
        }
        render();
        // The notebook is inside the exercise but never contributes named inputs or submits it.
        panel.addEventListener('keydown', e => {
            if (e.key === 'Enter' && e.target.tagName === 'BUTTON')
                e.stopPropagation();
        });
        container.before(panel);
        if(symbolicMode) panel.axionAddLines = values => {
            if(!Array.isArray(values)||!values.length)return;
            const fresh=values.filter(v=>typeof v==='string'&&v.length<=500).map(value=>({type:'math',value}));
            if(!fresh.length)return;
            const used=rows.filter(r=>r.value.trim()).length;
            if(used+fresh.length+1>40){panel.open=true;status.textContent='Notebook is full. Remove some lines first.';return;}
            change(()=>{rows=rows.filter(r=>r.value.trim());rows.push(...fresh,blank());},used+fresh.length);
            panel.open=true; focus(rows.length-1); status.textContent='Model values copied. Use them to write your calculation.';
            panel.scrollIntoView({block:'nearest'});
        };
    }
    function bind() {
        if (document.body.dataset.lesson === 'quadratic-1') {
            mapping();
            differences();
            compare();
            translation();
        }
        document.querySelectorAll('[data-exercise]').forEach(form => {
            const anchor = form.querySelector('.vector-final-fields') || (/^(limits|derivative|integral|vectors|curved|plane)-/.test(document.body.dataset.lesson) ? form.querySelector('.answer-title,.fields,.exercise-actions') : form.querySelector('.answer-title,.fields,.input-table,.radio-option'));
            if (anchor)
                notebook(anchor, form.dataset.exercise);
        });
        if (/^(limits|derivative|integral|vectors|curved|plane)-/.test(document.body.dataset.lesson)) {
            document.querySelectorAll('.limit-reasoning').forEach((block, index) => {
                const anchor = block.querySelector('details');
                if (anchor) notebook(anchor, 'reasoning-' + index);
            });
        }
        // The assessment shares one scratchpad, separate from graded answer fields.
        const assessment = document.getElementById('assessment-form');
        if (assessment) {
            if ((['quadratic-3','quadratic-4','quadratic-5','quadratic-final'].includes(document.body.dataset.lesson) || /^(limits|derivative|integral|vectors|curved|plane)-/.test(document.body.dataset.lesson))) assessment.querySelectorAll('[data-assessment]').forEach(field => { const anchor = field.querySelector('.fields'); if(anchor) notebook(anchor, 'assessment-'+field.dataset.assessment); });
            else notebook(assessment, 'assessment');
        }
    }
    function mountChecked(task, section) {
        const card = create('div', undefined, 'notebook quad-checked-notebook');
        card.append(create('h3', task.title), create('p', task.goal));
        const problem = create('div', undefined, 'equation');
        if (task.type === 'limit') {
            const ns = 'http://www.w3.org/1998/Math/MathML';
            const math = document.createElementNS(ns, 'math'), under = document.createElementNS(ns, 'munder');
            const lim = document.createElementNS(ns, 'mi'), sub = document.createElementNS(ns, 'mrow');
            lim.textContent = 'lim';
            for (const [tag, value] of [['mi', 'x'], ['mo', '→'], ['mn', String(task.at)]]) {
                const el = document.createElementNS(ns, tag); el.textContent = value; sub.append(el);
            }
            under.append(lim, sub); math.append(under); problem.append(math, document.createTextNode(' '));
        }
        problem.append(NotebookNotation.display(task.start));
        card.append(problem);
        const anchor = create('div');
        card.append(anchor);
        section.append(card);
        notebook(anchor, task.id, task);
        anchor.remove();
    }
    window.QuadraticFoundations = { bind, plot, mountChecked, notebook };
})();
