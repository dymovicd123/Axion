(function () {
    const $ = id => document.getElementById(id);
    const fmt = n => String(Number(n.toFixed(6))).replace(/-/g, '−');
    const graph = (target, curves, points = [], guides = []) => QuadraticFoundations.plot(target, curves, { xmin: -1, xmax: 7, ymin: -50, ymax: 12 }, points, guides);
    function table(target, headings, values) {
        const t = document.createElement('table');
        t.className = 'math-table quad-table';
        const tr = t.createTHead().insertRow();
        for (const name of headings) {
            const th = document.createElement('th'); th.textContent = name; th.scope = 'col'; tr.append(th);
        }
        const body = t.createTBody();
        values.forEach(r => { const tr = body.insertRow(); r.forEach(n => { tr.insertCell().textContent = fmt(n); }); });
        target.replaceChildren(t);
    }
    function area() {
        let complete = false;
        const select = $('area-b'), toggle = $('area-toggle');
        function draw() {
            const b = Number(select.value), p = b / 2, q = p * p;
            const x = 6, scale = 22, start = 42, top = 28, X = x * scale, P = p * scale;
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 450 315');
            svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', `x squared, two ${p}x rectangles, corner of area ${q}`);
            function el(name, attrs, text) {
                const e = document.createElementNS(svg.namespaceURI, name);
                Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
                if (text !== undefined) e.textContent = text;
                svg.append(e);
            }
            function rect(x, y, w, h, fill, dashed = false) {
                el('rect', { x, y, width: w, height: h, fill, stroke: 'var(--accent)', 'stroke-width': 1.5, ...(dashed ? { 'stroke-dasharray': '5 4' } : {}) });
            }
            function text(x, y, value, anchor = 'middle') {
                el('text', { x, y, fill: 'var(--ink)', 'font-size': 14, 'text-anchor': anchor, 'dominant-baseline': 'middle' }, value);
            }
            rect(start, top, X, X, 'var(--accent-soft)');
            rect(start + X, top, P, X, 'var(--subtle)');
            rect(start, top + X, X, P, 'var(--subtle)');
            rect(start + X, top + X, P, P, complete ? 'var(--accent-soft)' : 'none', !complete);
            text(start + X / 2, top + X / 2, 'x²');
            text(start + X + P / 2, top + X / 2, `${fmt(p)}x`);
            text(start + X / 2, top + X + P / 2, `${fmt(p)}x`);
            text(start + X + P / 2, top + X + P / 2, complete ? fmt(q) : '?');
            text(start + X / 2, top - 12, 'x');
            text(start + X + P / 2, top - 12, fmt(p));
            text(start - 15, top + X / 2, 'x');
            text(start - 15, top + X + P / 2, fmt(p));
            text(325, 67, 'Two rectangles', 'start');
            text(325, 91, `${fmt(p)}x + ${fmt(p)}x`, 'start');
            text(325, 115, `= ${b}x`, 'start');
            text(325, 169, 'Missing corner', 'start');
            text(325, 193, `${fmt(p)} × ${fmt(p)}`, 'start');
            text(325, 217, `= ${fmt(q)}`, 'start');
            $('square-area').replaceChildren(svg);
            toggle.setAttribute('aria-pressed', String(complete));
            toggle.textContent = complete ? 'Remove the corner' : 'Complete the square';
            const expression = complete ? `x^2+${b}x+${q}=(x+${p})^2` : `x^2+${b}x`;
            $('area-explanation').replaceChildren(NotebookNotation.display(expression), document.createTextNode(complete ? `. The corner contributes ${fmt(q)} square units.` : `. Each rectangle is ${fmt(p)}x, so the corner must have sides ${fmt(p)} and ${fmt(p)}.`));
        }
        toggle.addEventListener('click', () => { complete = !complete; draw(); });
        select.addEventListener('change', () => { complete = false; draw(); });
        draw();
    }
    function balance() {
        const select = $('balance-form'), target = $('balance-graph');
        const f = x => x * x + 6 * x + 5;
        function draw() {
            const balanced = select.value === 'balanced';
            const g = x => (x + 3) ** 2 - (balanced ? 4 : 0);
            QuadraticFoundations.plot(target, [{ f }, { f: g, reference: true }], { xmin: -7, xmax: 1, ymin: -6, ymax: 18 }, [{ x: -3, y: -4, label: 'Original vertex' }]);
            table($('balance-table'), ['x', 'Original f(x)', 'Selected form', 'Difference'], [-5, -3, 0].map(x => [x, f(x), g(x), g(x) - f(x)]));
            $('balance-explanation').textContent = balanced ? 'The correction makes the graphs coincide. All three sampled differences are zero; the identity proves this for every x.' : 'The perfect square alone is 4 units above the original at every x. It needs a correction of −4, not a change to the bracket.';
        }
        select.addEventListener('change', draw); draw();
    }
    function repair() {
        const form = document.querySelector('[data-exercise="repair"]'), input = form.querySelector('[name="expression"]');
        const f = x => -2 * x * x + 12 * x - 13, proposed = x => -2 * (x - 3) ** 2 - 13;
        function draw(g, isOriginal) {
            graph($('repair-graph'), [{ f }, { f: g, reference: true }], [{ x: 3, y: f(3), label: 'Original maximum' }]);
            table($('repair-table'), ['x', 'Original f(x)', isOriginal ? 'Proposed g(x)' : 'Your expression'], [0, 1, 3, 5].map(x => [x, f(x), g(x)]));
            $('repair-status').textContent = isOriginal ? 'The proposed curve is below the original. Find and explain the difference before correcting it.' : 'Preview only. Matching the graph is a useful check; expand your expression and use Check solution for the mathematical verification.';
        }
        function preview() {
            $('repair-notation').replaceChildren();
            if (input.value.trim()) $('repair-notation').append(NotebookNotation.display(input.value));
        }
        form.addEventListener('input', () => {
            preview();
            if (!input.value.trim()) draw(proposed, true);
            else $('repair-status').textContent = 'The expression has changed. Preview it to update the graph and table.';
        });
        $('repair-preview').addEventListener('click', () => {
            try {
                const p = WorkshopMath.coefficients(NotebookNotation.normalize(input.value));
                if (p.length !== 3) throw Error('Enter a quadratic expression in x.');
                const c = p.map(WorkshopMath.num);
                if (c.some(n => Math.abs(n) > 1000)) throw Error('Use coefficients within the investigation range.');
                draw(x => c[0] + c[1] * x + c[2] * x * x, false);
            } catch (e) { $('repair-status').textContent = e.message; }
        });
        $('repair-original').addEventListener('click', () => draw(proposed, true));
        preview(); draw(proposed, true);
    }
    function bind() {
        document.querySelectorAll('[data-notation]').forEach(el => el.append(NotebookNotation.display(el.dataset.notation)));
        area(); balance(); repair();
        document.querySelectorAll('input[name="expression"]:not([data-raw-preview])').forEach(input => {
            if (input.closest('[data-exercise="repair"]')) return;
            const view = document.createElement('div'); view.className = 'square-answer-preview';
            input.closest('label').after(view);
            const draw = () => { view.replaceChildren(); if (input.value.trim()) view.append(NotebookNotation.display(input.value)); };
            input.addEventListener('input', draw); draw();
        });
    }
    window.CompletingSquare = { bind };
})();
