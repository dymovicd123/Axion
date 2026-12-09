(function () {
    const ns = 'http://www.w3.org/2000/svg';
    const el = (tag, text, cls) => {
        const n = document.createElement(tag);
        if (text !== undefined)
            n.textContent = text;
        if (cls)
            n.className = cls;
        return n;
    };
    const svg = (tag, attrs) => {
        const n = document.createElementNS(ns, tag);
        for (const [k, v] of Object.entries(attrs))
            n.setAttribute(k, v);
        return n;
    };
    const round = n => String(Number(n.toFixed(6)));
    const button = (label, action) => {
        const b = el('button', label, 'secondary');
        b.type = 'button';
        b.addEventListener('click', action);
        return b;
    };
    const select = (label, options, initial) => {
        const wrapper = el('label', label), control = el('select');
        control.setAttribute('aria-label', label);
        for (const [v, text] of options) {
            const o = el('option', text);
            o.value = v;
            control.append(o);
        }
        control.value = initial;
        wrapper.append(control);
        return { wrapper, control };
    };
    function plot(root, title) {
        const node = svg('svg', { viewBox: '0 0 560 320', class: 'core-plot', role: 'img', 'aria-label': title });
        root.append(node);
        return node;
    }
    let plotId = 0;
    function plane(node, bounds, xTicks, yTicks, xLabel = 'x', yLabel = 'y') {
        const [a, b, c, d] = bounds, L = 52, T = 18, W = 484, H = 260;
        const X = x => L + (x - a) / (b - a) * W, Y = y => T + (d - y) / (d - c) * H;
        const id = 'core-clip-' + (++plotId);
        node.replaceChildren();
        const defs = svg('defs', {}), clip = svg('clipPath', { id });
        clip.append(svg('rect', { x: L, y: T, width: W, height: H }));
        defs.append(clip);
        node.append(defs);
        function label(x, y, text, anchor = 'middle') {
            const n = svg('text', { x, y, 'text-anchor': anchor });
            n.textContent = text;
            node.append(n);
        }
        const line = (x1, y1, x2, y2, cls = 'core-grid') => node.append(svg('line', { x1, y1, x2, y2, class: cls }));
        xTicks.forEach(x => { line(X(x), T, X(x), T + H); label(X(x), T + H + 17, round(x)); });
        yTicks.forEach(y => { line(L, Y(y), L + W, Y(y)); label(L - 8, Y(y) + 4, round(y), 'end'); });
        if (a <= 0 && b >= 0)
            line(X(0), T, X(0), T + H, 'core-axis');
        if (c <= 0 && d >= 0)
            line(L, Y(0), L + W, Y(0), 'core-axis');
        label(L + W, T + H + 34, xLabel, 'end');
        label(L, T - 4, yLabel, 'start');
        const g = svg('g', { 'clip-path': `url(#${id})` });
        node.append(g);
        function path(f, start = a, end = b, cls = 'core-curve') {
            const points = Array.from({ length: 161 }, (_, i) => { const x = start + (end - start) * i / 160; return `${i ? 'L' : 'M'}${X(x)} ${Y(f(x))}`; });
            g.append(svg('path', { d: points.join(' '), class: cls }));
        }
        function point(x, y, comparison = false) {
            g.append(svg('circle', { cx: X(x), cy: Y(y), r: 5, fill: comparison ? '#b57924' : 'var(--accent)', stroke: 'var(--paper)', 'stroke-width': 1.5 }));
        }
        function fill(f, start, end, cls) {
            if (end <= start)
                return;
            const pts = Array.from({ length: 81 }, (_, i) => { const x = start + (end - start) * i / 80; return `L${X(x)} ${Y(f(x))}`; });
            g.append(svg('path', { d: `M${X(start)} ${Y(0)} ${pts.join(' ')} L${X(end)} ${Y(0)} Z`, class: cls }));
        }
        function rect(x1, x2, y) {
            g.append(svg('rect', { x: X(x1), y: Math.min(Y(y), Y(0)), width: X(x2) - X(x1), height: Math.abs(Y(y) - Y(0)), class: 'core-rect' }));
        }
        return { path, point, fill, rect };
    }
    function records(root, headings) {
        const outer = el('div', undefined, 'core-measurements'), table = el('table', undefined, 'lesson-table');
        const head = el('thead'), tr = el('tr');
        headings.forEach(h => { const th = el('th', h); th.scope = 'col'; tr.append(th); });
        head.append(tr);
        const body = el('tbody');
        table.append(head, body);
        outer.append(table);
        root.append(outer);
        const empty = el('tr');
        const cell = el('td', 'No measurements recorded yet.');
        cell.colSpan = headings.length;
        empty.append(cell);
        body.append(empty);
        const seen = new Map();
        return (key, values) => {
            empty.remove();
            if (seen.has(key))
                return;
            const row = el('tr');
            values.forEach(x => row.append(el('td', x)));
            body.append(row);
            seen.set(key, row);
        };
    }
    function secant(root) {
        root.append(el('h4', 'Measure slopes from both sides'), el('p', 'Blue: position s(t)=t². Orange dashed: secant through t=3 and t=3+h. Choose h, then record the measured difference quotient. Compare positive and negative h.'));
        const graph = plot(root, 'Position curve and secant through time 3');
        const bar = el('div', undefined, 'core-controls');
        root.append(bar);
        const h = select('Offset h (s)', [['1', '1'], ['0.5', '0.5'], ['0.1', '0.1'], ['0.01', '0.01'], ['-1', '−1'], ['-0.1', '−0.1'], ['-0.01', '−0.01']], '1');
        const reading = el('p', 'Choose an offset and record the slope.', 'core-reading');
        reading.setAttribute('role', 'status');
        bar.append(h.wrapper, button('Record slope', () => {
            const n = Number(h.control.value), B = 3 + n, dy = B * B - 9;
            record(n, [round(n), round(B), round(B * B), round(dy), round(dy / n)]);
            reading.textContent = `Change in position ${round(dy)} m ÷ ${round(n)} s = ${round(dy / n)} m/s.`;
        }));
        root.append(reading);
        const record = records(root, ['h', 't₂', 's(t₂)', 'Δs', 'Δs/Δt']);
        function draw() { const n = Number(h.control.value); const g = plane(graph, [1, 5, 0, 25], [1, 2, 3, 4, 5], [0, 5, 10, 15, 20, 25], 'Time (s)', 'Position (m)'); g.path(x => x * x); g.path(x => 9 + (6 + n) * (x - 3), 1, 5, 'core-comparison'); g.point(3, 9); g.point(3 + n, (3 + n) ** 2, true); }
        h.control.addEventListener('change', () => { reading.textContent = 'Record the slope for this offset.'; draw(); });
        draw();
    }
    function signs(root) {
        root.append(el('h4', 'Check your predicted sign chart'), el('p', 'Blue: f(x)=−x³+3x. The derivative graph is hidden until requested. Test an input in each of the three intervals and compare the derivative sign with the direction of the blue curve.'));
        const graph = plot(root, 'Function and optionally its first derivative');
        const bar = el('div', undefined, 'core-controls');
        root.append(bar);
        const point = select('Test input x', [['-2', '−2'], ['0', '0'], ['2', '2'], ['-1', '−1'], ['1', '1']], '0');
        let visible = false, selected = null;
        const toggle = button('Show derivative graph', () => { visible = !visible; toggle.textContent = visible ? 'Hide derivative graph' : 'Show derivative graph'; toggle.setAttribute('aria-pressed', String(visible)); draw(); });
        toggle.setAttribute('aria-pressed', 'false');
        const result = el('p', 'Select a test input and measure the derivative.', 'core-reading');
        result.setAttribute('role', 'status');
        bar.append(point.wrapper, button('Test derivative sign', () => { selected = Number(point.control.value); const n = 3 - 3 * selected ** 2; record(selected, [round(selected), round(n), n > 0 ? 'Positive' : n < 0 ? 'Negative' : 'Zero']); result.textContent = n > 0 ? 'Positive slope: the function increases locally.' : n < 0 ? 'Negative slope: the function decreases locally.' : 'Horizontal tangent: compare signs on both sides to classify.'; draw(); }), toggle);
        root.append(result);
        const record = records(root, ['Input', 'f′(x)', 'Sign']);
        function draw() { const g = plane(graph, [-2.3, 2.3, -13, 5], [-2, -1, 0, 1, 2], [-12, -8, -4, 0, 4]); g.path(x => -(x ** 3) + 3 * x); if (visible)
            g.path(x => 3 - 3 * x * x, -2.3, 2.3, 'core-comparison'); if (selected !== null)
            g.point(selected, -(selected ** 3) + 3 * selected); }
        draw();
    }
    function rectangles(root) {
        root.append(el('h4', 'Compare two approximations'), el('p', 'Blue curve: f(x)=x². Before calculating, predict which rectangles leave gaps and which extend above the curve. Record paired sums at different partition sizes.'));
        const graph = plot(root, 'Rectangles approximating x squared from 0 to 2');
        const bar = el('div', undefined, 'core-controls');
        root.append(bar);
        const n = select('Number of intervals', [[2, '2'], [4, '4'], [8, '8'], [16, '16']], '2'), method = select('Sample location', [['left', 'Left'], ['right', 'Right'], ['midpoint', 'Midpoint']], 'left');
        const calculate = (count, m) => Array.from({ length: count }, (_, i) => ((i + (m === 'left' ? 0 : m === 'right' ? 1 : .5)) * 2 / count) ** 2 * 2 / count).reduce((a, b) => a + b, 0);
        const result = el('p', 'Record a pair to see the lower and upper bounds.', 'core-reading');
        result.setAttribute('role', 'status');
        bar.append(n.wrapper, method.wrapper, button('Record left & right sums', () => { const k = Number(n.control.value), l = calculate(k, 'left'), r = calculate(k, 'right'); record(k, [String(k), round(2 / k), round(l), round(r), round(r - l)]); result.textContent = `The integral lies between ${round(l)} and ${round(r)}; uncertainty width ${round(r - l)}.`; }));
        root.append(result);
        const record = records(root, ['n', 'Δx', 'Left', 'Right', 'Gap']);
        function draw() { const k = Number(n.control.value), m = method.control.value, g = plane(graph, [0, 2.1, 0, 4.5], [0, .5, 1, 1.5, 2], [0, 1, 2, 3, 4]); for (let i = 0; i < k; i++) {
            const w = 2 / k;
            g.rect(i * w, (i + 1) * w, ((i + (m === 'left' ? 0 : m === 'right' ? 1 : .5)) * w) ** 2);
        } g.path(x => x * x, 0, 2); }
        n.control.addEventListener('change', draw);
        method.control.addEventListener('change', draw);
        draw();
    }
    function signed(root) {
        root.append(el('h4', 'Track signed change during a trip'), el('p', 'Velocity v(t)=t−2 is negative before t=2 and positive afterward. Shaded regions represent signed contributions. Record a time before the turn, the turn itself, and the end of the trip.'));
        const graph = plot(root, 'Velocity graph with signed areas');
        const accumulation = plot(root, 'Displacement and total distance versus time');
        const bar = el('div', undefined, 'core-controls');
        root.append(bar);
        const t = select('Elapsed time (s)', [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4']], '1');
        const net = x => x * x / 2 - 2 * x, distance = x => x <= 2 ? -net(x) : 2 + (x - 2) ** 2 / 2;
        const result = el('p', 'Blue on the lower graph: displacement. Orange dashed: distance.', 'core-reading');
        result.setAttribute('role', 'status');
        bar.append(t.wrapper, button('Record position and distance', () => { const x = Number(t.control.value); record(x, [round(x), round(x - 2), round(net(x)), round(distance(x))]); result.textContent = `At t=${x}, net displacement is ${round(net(x))}, but total distance travelled is ${round(distance(x))}.`; }));
        root.append(result);
        const record = records(root, ['Time', 'Velocity', 'Displacement', 'Distance']);
        function draw() { const x = Number(t.control.value), g = plane(graph, [0, 4, -2.5, 2.5], [0, 1, 2, 3, 4], [-2, -1, 0, 1, 2], 'Time', 'Velocity'); g.fill(y => y - 2, 0, Math.min(x, 2), 'core-negative'); g.fill(y => y - 2, 2, x, 'core-positive'); g.path(y => y - 2); g.point(x, x - 2); const a = plane(accumulation, [0, 4, -2.5, 4.5], [0, 1, 2, 3, 4], [-2, 0, 2, 4], 'Time', 'Accumulation'); a.path(net, 0, x); a.path(distance, 0, x, 'core-comparison'); a.point(x, net(x)); a.point(x, distance(x), true); }
        t.control.addEventListener('change', draw);
        draw();
    }
    function bindStepChecks(form) {
        const fields = [...form.querySelectorAll('.fields > label')];
        if (fields.length < 2)
            return;
        const group = form.querySelector('.fields');
        group.classList.add('core-steps');
        const description = el('p', 'Check a single part if you are unsure, or check the whole answer when ready. Individual checks do not complete the exercise.', 'small');
        group.before(description);
        for (const field of fields) {
            const input = field.querySelector('input[name],select[name]');
            if (!input)
                continue;
            const actions = el('div', undefined, 'core-step-actions');
            const status = el('p', '', 'core-step-status');
            status.setAttribute('role', 'status');
            const check = button('Check this part', async () => {
                if (!input.value.trim()) {
                    status.textContent = 'Enter an answer first.';
                    return;
                }
                const value = input.value;
                check.disabled = true;
                try {
                    const result = await fetch('/api/course/' + document.body.dataset.lesson + '/practice-step', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ id: form.dataset.exercise, key: input.name, value })
                    });
                    const data = await result.json();
                    if (!result.ok)
                        throw Error(data.error || 'Could not check this part.');
                    if (input.value !== value)
                        return;
                    status.textContent = data.message;
                    status.dataset.state = data.correct ? 'correct' : 'incorrect';
                }
                catch (error) {
                    status.textContent = error.message;
                }
                finally {
                    check.disabled = false;
                }
            });
            actions.append(check, status);
            input.addEventListener('input', () => { status.textContent = ''; delete status.dataset.state; });
            const pair = el('div', undefined, 'core-step');
            field.before(pair);
            pair.append(field, actions);
        }
    }
    const activities = { secant, signs, rectangles, signed };
    window.CalculusUI = {
        bind() {
            document.querySelectorAll('[data-core-activity]').forEach(root => activities[root.dataset.coreActivity]?.(root));
            document.querySelectorAll('.core-exercise').forEach(bindStepChecks);
        }
    };
})();
