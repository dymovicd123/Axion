(function () {
    const W = {};
    W.el = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls)
            e.className = cls;
        if (text !== undefined)
            e.textContent = text;
        return e;
    };
    W.button = (label, fn, primary = false) => {
        const b = W.el('button', primary ? 'primary' : 'secondary', label);
        b.type = 'button';
        b.addEventListener('click', fn);
        return b;
    };
    W.field = (label, value = '', options = null) => {
        const wrap = W.el('label', 'ws-field', label), input = W.el(options ? 'select' : 'input');
        if (options)
            for (const [v, l] of options) {
                const o = W.el('option', null, l);
                o.value = v;
                input.append(o);
            }
        else {
            input.type = 'text';
            input.autocomplete = 'off';
            input.spellcheck = false;
            input.maxLength = 140;
        }
        input.value = value;
        wrap.append(input);
        return { wrap, input };
    };
    W.panel = title => {
        const e = W.el('section', 'ws-panel');
        if (title)
            e.append(W.el('h2', null, title));
        return e;
    };
    W.mathNotebook = (read, change) => {
        const element = W.el('div', 'ws-calculations'), list = W.el('div', 'ws-calc-list');
        const get = () => Array.isArray(read()) ? read().slice(0, 40) : [];
        function render(focusIndex = -1) {
            list.replaceChildren();
            const rows = get();
            if (!rows.length) list.append(W.el('p', 'ws-muted', 'No calculation lines yet. Add a line to work through the mathematics.'));
            rows.forEach((value, i) => {
                const row = W.el('div', 'ws-calc-row'), f = W.field('Line ' + (i + 1), value);
                f.input.maxLength = 300;
                const tools = W.el('div', 'ws-toolbar');
                const update = values => { change(values); render(); };
                const up = W.button('↑', () => { const a = get(); [a[i-1], a[i]] = [a[i], a[i-1]]; update(a); });
                up.title = 'Move line up'; up.disabled = i === 0;
                const down = W.button('↓', () => { const a = get(); [a[i], a[i+1]] = [a[i+1], a[i]]; update(a); });
                down.title = 'Move line down'; down.disabled = i === rows.length - 1;
                const copy = W.button('Duplicate', () => { const a = get(); if (a.length >= 40) return; a.splice(i+1, 0, a[i]); change(a); render(i+1); });
                copy.disabled = rows.length >= 40;
                const remove = W.button('Remove', () => { const a = get(); a.splice(i,1); update(a); });
                tools.append(up, down, copy, remove);
                if (window.AlgebraWorkshop) {
                    const transform = W.button('Equation tools', () => {
                        const existing = row.querySelector('.ws-calc-tools');
                        if (existing) { existing.remove(); return; }
                        const panel = W.el('div', 'ws-calc-tools ws-stack');
                        const operation = W.field('Operation on both sides', 'subtract', [['add','Add'],['subtract','Subtract'],['multiply','Multiply'],['divide','Divide']]);
                        const operand = W.field('Expression or constant');
                        const output = W.el('p', 'ws-muted');
                        let next = '';
                        const insert = W.button('Insert result as next line', () => {
                            if (!next) return;
                            const a = get(); if (a.length >= 40) return;
                            a.splice(i+1,0,next); change(a); render(i+1);
                        });
                        function preview() {
                            next = ''; insert.disabled = true; output.replaceChildren();
                            if (!operand.input.value.trim()) { output.textContent = 'Enter a value. Multiplication and division require a nonzero constant.'; return; }
                            try {
                                const A = window.AlgebraWorkshop, M = window.WorkshopMath;
                                const result = A.transform(A.initial(f.input.value), { branch:0, op:operation.input.value, value:operand.input.value });
                                const eq = result.branches[0]; next = M.text(eq.left) + '=' + M.text(eq.right);
                                output.append(MathField.display(next)); insert.disabled = get().length >= 40;
                            } catch (e) { output.textContent = e.message; }
                        }
                        panel.append(operation.wrap, operand.wrap, output, insert, W.button('Close', () => panel.remove()));
                        row.append(panel); MathField.mount(operand.input);
                        operation.input.onchange = preview; operand.input.addEventListener('input',preview); f.input.addEventListener('input',preview); preview();
                    });
                    transform.title = 'Apply the same operation to both sides of this equation';
                    tools.prepend(transform);
                }
                row.append(f.wrap, tools); list.append(row);
                f.input.addEventListener('input', () => { const a = get(); a[i] = f.input.value.slice(0,300); change(a); });
                const math = MathField.mount(f.input);
                if (i === focusIndex) math.focus();
            });
            add.disabled = rows.length >= 40;
        }
        const add = W.button('+ Add calculation line', () => { const a = get(); if (a.length >= 40) return; a.push(''); change(a); render(a.length-1); });
        element.append(list, add); render();
        return { element, render };
    };
    W.storage = window.AxionStorage || localStorage;
    W.read = (key, def) => {
        try {
            return JSON.parse(W.storage.getItem(key) || 'null') ?? def;
        }
        catch {
            return def;
        }
    };
    W.save = (key, value) => {
        try {
            W.storage.setItem(key, JSON.stringify(value));
        }
        catch (e) {
            console.error(e);
        }
    };
    W.api = async (path, body) => {
        const r = await fetch('/api/workshops/' + path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const data = await r.json();
        if (!r.ok)
            throw Error(data.error || 'Could not save result.');
        return data;
    };
    W.header = () => {
        const h = document.getElementById('course-header');
        h.className = 'site-header';
        h.innerHTML = '<div class="header-inner"><a class="brand" href="index.html"><span class="brand-mark">A</span>Axion</a><nav class="main-nav"><a href="index.html">Courses</a><a href="course-progress.html?view=review">Review</a><a href="course-progress.html">Progress</a></nav><button class="theme-toggle" type="button"></button></div>';
        const b = h.querySelector('button');
        const theme = () => {
            const dark = document.documentElement.dataset.theme === 'dark';
            b.textContent = dark ? 'Light mode' : 'Dark mode';
        };
        document.documentElement.dataset.theme = W.storage.getItem('axion-theme') === 'dark' ? 'dark' : 'light';
        theme();
        b.onclick = () => {
            document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
            W.storage.setItem('axion-theme', document.documentElement.dataset.theme);
            theme();
        };
    };
    W.init = (kind, tasks) => {
        W.header();
        const params = new URLSearchParams(location.search), id = params.get('task');
        const free = id === 'free', task = free ? null : tasks.find(t => t.id === id) || tasks[0];
        const picker = document.getElementById('ws-task-picker');
        let done = new Set();
        function renderOptions() {
            picker.replaceChildren();
            tasks.forEach((t, i) => {
                const o = W.el('option', null, `${i + 1}. ${t.title}${done.has(t.id) ? ' — solved' : ''}`);
                o.value = t.id;
                picker.append(o);
            });
            const opt = W.el('option', null, 'Free workspace');
            opt.value = 'free';
            picker.append(opt);
            picker.value = free ? 'free' : task.id;
        }
        renderOptions();
        picker.onchange = async () => {
            const next = picker.value;
            picker.disabled = true;
            try {
                if (window.AxionAccount && !(await window.AxionAccount.flush())) {
                    alert('Your work could not be saved. Retry synchronization before switching tasks.');
                    picker.value = free ? 'free' : task.id;
                    return;
                }
                location.href = `${kind}-workshop.html?task=${encodeURIComponent(next)}`;
            }
            finally {
                picker.disabled = false;
            }
        };
        const progress = document.getElementById('ws-progress');
        async function refresh() {
            try {
                const rows = await W.api('results');
                done = new Set(rows.filter(r => r.workshop === kind && r.correct).map(r => r.id));
                renderOptions();
                progress.textContent = `${done.size}/${tasks.length} tasks solved`;
            }
            catch {
                progress.textContent = 'Progress unavailable';
            }
        }
        refresh();
        return { task, free, key: `axion-workshop-${kind}-${free ? 'free' : task.id}`, refresh };
    };
    W.results = (root, items, correct) => {
        root.replaceChildren();
        const heading = W.el('h3', null, correct ? 'Solution accepted' : 'Check your work');
        root.append(heading);
        root.append(W.el('p', 'ws-muted', `${items.filter(item => item.correct).length} of ${items.length} requirements met`));
        for (const item of items) {
            const div = W.el('div', 'ws-result-item ' + (item.correct ? 'good' : 'bad'));
            div.append(W.el('strong', null, item.title || 'Solution'), W.el('p', null, item.message));
            root.append(div);
        }
    };
    window.WorkshopUI = W;
})();
