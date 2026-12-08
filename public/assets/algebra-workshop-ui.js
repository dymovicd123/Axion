(function () {
    const W = WorkshopUI, M = WorkshopMath, A = AlgebraWorkshop;
    const { task, free, key, refresh } = W.init('algebra', A.tasks);
    let saved = W.read(key, { source: task?.equation || '2(x+3)=5(x-1)', actions: [], cursor: 0 }), source = task?.equation || saved.source, actions = Array.isArray(saved.actions) ? saved.actions : [], cursor = Number.isInteger(saved.cursor) ? Math.min(Math.max(saved.cursor, 0), actions.length) : actions.length;
    let scratchRows = Array.isArray(saved.rows) ? saved.rows : [];
    let state, branch = 0, selected = { side: null, indices: [] }, operation = null;
    try {
        state = A.replay(source, actions.slice(0, cursor));
    }
    catch {
        source = task?.equation || '2(x+3)=5(x-1)';
        actions = [];
        cursor = 0;
        state = A.initial(source);
    }
    const taskBox = document.getElementById('ws-task');
    taskBox.append(W.el('h2', null, task?.title || 'Free workspace'), W.el('p', null, task?.goal || 'Enter a linear or factorable quadratic equation. Select terms or apply the same operation to both sides.'), W.el('p', 'ws-muted', 'Goal: isolate x in each equation. The history records every transformation; Check solution verifies all roots.'));
    if (free) {
        const f = W.field('Equation', source);
        const start = W.button('Start equation', () => {
            try {
                const next = A.initial(f.input.value);
                if (cursor && !confirm('Replace this equation and its transformation history?'))
                    return;
                source = f.input.value;
                scratchRows = []; scratch.render();
                actions = [];
                cursor = 0;
                state = next;
                resetSelection();
                save();
                render();
            }
            catch (e) {
                sourceError.textContent = e.message;
            }
        }, true), sourceError = W.el('p', 'ws-error');
        const row = W.el('div', 'ws-toolbar');
        row.append(start);
        taskBox.append(f.wrap, row, sourceError);
    }
    const root = document.getElementById('ws-workspace');
    root.className = 'ws-grid';
    const left = W.el('div'), right = W.el('div');
    root.append(left, right);
    const equationPanel = W.panel('Current equation'), branchTabs = W.el('div', 'ws-branch-tabs'), eqView = W.el('div'), selectionLine = W.el('p', 'ws-help');
    equationPanel.append(branchTabs, eqView, selectionLine);
    left.append(equationPanel);
    const historyPanel = W.panel('Solution history'), historyTools = W.el('div', 'ws-toolbar'), historyList = W.el('ol', 'ws-history');
    const undo = W.button('Undo', () => move(-1)), redo = W.button('Redo', () => move(1));
    historyTools.append(undo, redo, W.button('Reset task', () => {
        if (!confirm('Remove all transformations for this equation?'))
            return;
        actions = [];
        cursor = 0;
        state = A.initial(source);
        scratchRows = []; scratch.render();
        resetSelection();
        save();
        render();
    }));
    historyPanel.append(historyTools, historyList);
    left.append(historyPanel);
    const scratchPanel = W.panel('Scratch calculations'), scratch = W.mathNotebook(() => scratchRows, rows => { scratchRows = rows; save(); });
    scratchPanel.append(W.el('p', 'ws-muted', 'Optional space for factoring, coefficients and other calculations. These lines are not graded.'), scratch.element);
    left.append(scratchPanel);
    const operations = W.panel('Transform equation'), opList = W.el('div', 'ws-operations'), opEditor = W.el('div', 'ws-editor');
    operations.append(opList, opEditor);
    right.append(operations);
    const checkPanel = W.panel('Check solution'), checkResult = W.el('div', 'ws-result'), checkButton = W.button('Check solution', check, true);
    checkPanel.append(checkButton, checkResult);
    right.append(checkPanel);
    const labels = { move: 'Move across =', expand: 'Expand brackets', combine: 'Combine like terms', factor: 'Factor selected terms', add: 'Add to both sides', subtract: 'Subtract from both sides', multiply: 'Multiply both sides', divide: 'Divide both sides', split: 'Split into factors = 0' };
    const descriptions = { move: 'Subtract the selected signed terms from both sides. They appear with opposite signs on the other side.', expand: 'Expand only the selected product or power. Other terms stay unchanged.', combine: 'Select two or more like terms on the same side; their coefficients are added.', factor: 'Enter an equivalent product for the selected terms. It must expand to exactly the same polynomial.', add: 'Enter the expression to add to both sides.', subtract: 'Enter the expression to subtract from both sides.', multiply: 'Enter a nonzero rational constant to multiply both sides.', divide: 'Enter a nonzero rational constant to divide both sides.', split: 'When a product of two linear factors equals zero, solve each factor as its own equation.' };
    const operandOps = ['factor', 'add', 'subtract', 'multiply', 'divide'];
    function save() {
        W.save(key, { source, actions, cursor, rows: scratchRows });
    }
    function resetSelection() {
        branch = 0;
        selected = { side: null, indices: [] };
        operation = null;
    }
    function move(delta) {
        cursor = Math.max(0, Math.min(actions.length, cursor + delta));
        state = A.replay(source, actions.slice(0, cursor));
        resetSelection();
        save();
        render();
    }
    function eqText(eq) {
        return M.pretty(eq.left) + ' = ' + M.pretty(eq.right);
    }
    function select(side, index) {
        if (selected.side !== side)
            selected = { side, indices: [] };
        selected.indices = selected.indices.includes(index) ? selected.indices.filter(i => i !== index) : [...selected.indices, index].sort((a, b) => a - b);
        operation = null;
        renderEquation();
        renderOperations();
    }
    function all(side) {
        const indices = M.terms(state.branches[branch][side]).map((_, i) => i);
        selected = selected.side === side && selected.indices.length === indices.length ? { side: null, indices: [] } : { side, indices };
        operation = null;
        renderEquation();
        renderOperations();
    }
    function mathNode(n) {
        const span = W.el('span', 'ws-math');
        if (n.type === 'number' || n.type === 'name') {
            span.textContent = String(n.value);
            return span;
        }
        if (n.type === 'unary') {
            span.append(document.createTextNode(n.op === '-' ? '−' : '+'), mathChild(n.child, n, 'child'));
            return span;
        }
        if (n.op === '/') {
            const frac = W.el('span', 'ws-fraction'), top = W.el('span'), bottom = W.el('span');
            top.append(mathNode(n.left));
            bottom.append(mathNode(n.right));
            frac.append(top, bottom);
            span.append(frac);
            return span;
        }
        if (n.op === '^') {
            const sup = W.el('sup');
            sup.append(mathNode(n.right));
            span.append(mathChild(n.left, n, 'left'), sup);
            return span;
        }
        const leftNode = mathChild(n.left, n, 'left'), rightNode = mathChild(n.right, n, 'right');
        const implicit = n.op === '*' && (n.left.type === 'number' || n.right.type === 'name' || n.right.type === 'binary' && ['+', '-', '^'].includes(n.right.op) || n.left.type === 'binary' && ['+', '-'].includes(n.left.op)) && n.right.type !== 'number';
        span.append(leftNode, document.createTextNode(n.op === '*' ? (implicit ? '' : ' · ') : n.op === '-' ? ' − ' : ' + '), rightNode);
        return span;
    }
    function mathChild(n, parent, side) {
        const p = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 4 };
        const need = parent.type === 'unary' && n.type === 'binary' && ['+', '-'].includes(n.op) || n.type === 'binary' && (p[n.op] < p[parent.op] || parent.op === '-' && side === 'right' && p[n.op] === 1 || parent.op === '^' && side === 'left') || n.type === 'unary' && (parent.op === '^' || side === 'right');
        if (!need)
            return mathNode(n);
        const s = W.el('span');
        s.append(document.createTextNode('('), mathNode(n), document.createTextNode(')'));
        return s;
    }
    function renderEquation() {
        branchTabs.replaceChildren();
        if (state.branches.length > 1) {
            branchTabs.append(W.el('p', 'ws-muted', 'Solve both equations separately. Select either branch.'));
            state.branches.forEach((eq, i) => {
                const b = W.button(`Equation ${i + 1}${A.isolated(eq) ? ' — solved' : ''}`, () => {
                    branch = i;
                    selected = { side: null, indices: [] };
                    operation = null;
                    renderEquation();
                    renderOperations();
                });
                b.setAttribute('aria-pressed', String(i === branch));
                branchTabs.append(b);
            });
        }
        eqView.replaceChildren();
        const eq = state.branches[branch], line = W.el('div', 'ws-equation');
        for (const side of ['left', 'right']) {
            if (side === 'right')
                line.append(W.el('span', 'ws-equals', '='));
            const panel = W.el('div', 'ws-side'), head = W.el('div', 'ws-side-head'), title = W.el('span', 'ws-muted', side === 'left' ? 'Left side' : 'Right side'), selectAll = W.button('Select side', () => all(side));
            selectAll.classList.add('ws-small');
            head.append(title, selectAll);
            const terms = W.el('div', 'ws-terms');
            M.terms(eq[side]).forEach((t, i) => {
                const b = W.el('button', 'ws-term');
                b.type = 'button';
                b.setAttribute('aria-label', `${side} term ${i + 1}: ${t.sign < 0 ? 'minus ' : ''}${M.text(t.node)}`);
                b.setAttribute('aria-pressed', String(selected.side === side && selected.indices.includes(i)));
                if (i > 0 || t.sign < 0)
                    b.append(document.createTextNode(t.sign < 0 ? '− ' : '+ '));
                b.append(mathNode(t.node));
                b.onclick = () => select(side, i);
                terms.append(b);
            });
            panel.append(head, terms);
            line.append(panel);
        }
        eqView.append(line);
        const count = selected.indices.length;
        selectionLine.textContent = count ? `${count} selected ${count === 1 ? 'term' : 'terms'} on the ${selected.side} side. Click again to deselect.` : 'Click any term to select it, or use Select side. Operations on both sides do not require a selection.';
        if (count) selectionLine.append(document.createTextNode(' '), W.button('Clear selection', () => { selected = {side:null,indices:[]}; operation = null; renderEquation(); renderOperations(); }));
        if (A.isolated(eq)) {
            const result = W.el('p', 'ws-isolated', `Isolated solution: x = ${M.ratText(A.isolated(eq))}`);
            eqView.append(result);
        }
    }
    function ready(op) {
        if (['add', 'subtract', 'multiply', 'divide'].includes(op))
            return true;
        if (op === 'split') {
            try {
                A.transform(state, { branch, op });
                return true;
            }
            catch {
                return false;
            }
        }
        if (!selected.indices.length)
            return false;
        if (op === 'factor') {
            const terms = M.terms(state.branches[branch][selected.side]);
            const p = M.poly(M.sum(selected.indices.map(i => terms[i])));
            return selected.indices.length > 1 && p.length > 1 || selected.indices.length === 1 && p.length === 3;
        }
        if (['expand', 'combine', 'move'].includes(op)) {
            try {
                A.transform(state, { branch, op, side: selected.side, indices: selected.indices });
                return true;
            }
            catch {
                return false;
            }
        }
        return false;
    }
    function commandFor(op, value) {
        const command = { branch, op };
        if (['expand', 'combine', 'factor', 'move'].includes(op)) Object.assign(command, { side: selected.side, indices: selected.indices.slice() });
        if (operandOps.includes(op)) command.value = value.trim();
        return command;
    }
    function commit(command) {
        const next = A.transform(state, command);
        if (cursor >= 80) throw Error('Use at most 80 transformations. Undo or reset to continue.');
        actions = actions.slice(0, cursor).concat(command);
        cursor++; state = next;
        branch = Math.min(branch, state.branches.length - 1);
        selected = { side: null, indices: [] }; operation = null;
        save(); render();
    }
    function selectedExpression() {
        if (!selected.indices.length) return null;
        const terms = M.terms(state.branches[branch][selected.side]);
        return M.sum(selected.indices.map(i => terms[i]));
    }
    function renderOperations() {
        if (operation && !ready(operation)) operation = null;
        opList.replaceChildren();
        const expression = selectedExpression();
        const context = W.el('div', 'ws-transform-target');
        context.append(W.el('strong', null, expression ? 'Selected on ' + selected.side + ' side' : 'No terms selected'));
        if (expression) context.append(mathNode(expression));
        else context.append(W.el('p', 'ws-muted', 'Click a term to expand, combine, factor or move it.'));
        opList.append(context);
        function option(op) {
            const b = W.button(labels[op], () => {
                operation = op;
                renderOperations();
                opEditor.querySelector('input')?.focus();
            });
            b.classList.add('ws-choice');
            b.setAttribute('aria-pressed', String(operation === op));
            b.title = descriptions[op];
            opList.append(b);
        }
        const local = ['expand', 'combine', 'factor', 'move'].filter(ready);
        if (local.length) {
            opList.append(W.el('h3', 'ws-subheading', 'Selected terms'));
            local.forEach(option);
        }
        opList.append(W.el('h3', 'ws-subheading', 'Apply to both sides'));
        ['add','subtract','multiply','divide'].forEach(option);
        if (ready('split')) {
            opList.append(W.el('h3', 'ws-subheading', 'Product equals zero'));
            option('split');
        }
        renderOperationEditor();
    }
    function renderOperationEditor() {
        opEditor.replaceChildren();
        opEditor.hidden = !operation;
        if (!operation) return;
        const op = operation;
        opEditor.append(W.el('h3', null, labels[op]), W.el('p', 'ws-help', descriptions[op]));
        const form = W.el('form', 'ws-stack'), error = W.el('p', 'ws-error'), preview = W.el('div', 'ws-transform-preview');
        error.setAttribute('role', 'status');
        let value = null;
        if (operandOps.includes(op)) {
            const label = op === 'factor' ? 'Equivalent product' : ['multiply','divide'].includes(op) ? 'Nonzero constant' : 'Expression';
            const f = W.field(label);
            value = f.input;
            value.placeholder = op === 'factor' ? 'e.g. (x-2)(x-3)' : ['multiply','divide'].includes(op) ? 'e.g. 2 or 1/3' : 'e.g. 2x or -4';
            form.append(f.wrap);
        }
        const row = W.el('div', 'ws-toolbar'), submit = W.el('button', 'primary', 'Apply transformation');
        submit.type = 'submit';
        row.append(submit, W.button('Cancel', () => { operation = null; renderOperations(); }));
        form.append(preview, row, error); opEditor.append(form);
        function updatePreview() {
            error.textContent = ''; preview.replaceChildren();
            if (value && !value.value.trim()) { submit.disabled = true; preview.append(W.el('p','ws-muted','Enter an expression to preview the result.')); return; }
            try {
                const next = A.transform(state, commandFor(op, value?.value || ''));
                preview.append(W.el('strong', null, 'Result after applying'));
                (op === 'split' ? next.branches : [next.branches[branch]]).forEach(eq => {
                    const line = W.el('div', 'equation-text');
                    line.append(mathNode(eq.left), document.createTextNode(' = '), mathNode(eq.right)); preview.append(line);
                });
                submit.disabled = false;
            } catch (e) { preview.append(W.el('p','ws-error',e.message)); submit.disabled = true; }
        }
        if (value) { value.addEventListener('input', updatePreview); MathField.mount(value); }
        updatePreview();
        form.onsubmit = e => {
            e.preventDefault();
            try { commit(commandFor(op, value?.value || '')); }
            catch (e) { error.textContent = e.message; }
        };
    }
    function historyLabel(c) {
        return `${labels[c.op]}${c.value ? ' · ' + c.value : ''}${state.branches.length > 1 && c.op !== 'split' ? ' (equation ' + (c.branch + 1) + ')' : ''}`;
    }
    function renderHistory() {
        historyList.replaceChildren();
        let s = A.initial(source);
        const add = (s, label, i) => {
            const li = W.el('li');
            li.append(W.el('span', 'ws-muted', `${i}. ${label}`));
            s.branches.forEach((eq, k) => {
                const line = W.el('div', 'equation-text');
                if (s.branches.length > 1)
                    line.append(document.createTextNode(`${k + 1}. `));
                line.append(mathNode(eq.left), document.createTextNode(' = '), mathNode(eq.right));
                li.append(line);
            });
            historyList.append(li);
        };
        add(s, 'Original equation', 0);
        actions.slice(0, cursor).forEach((c, i) => {
            s = A.transform(s, c);
            add(s, historyLabel(c), i + 1);
        });
        historyList.scrollTop = historyList.scrollHeight;
        undo.disabled = cursor === 0;
        redo.disabled = cursor === actions.length;
    }
    function render() {
        checkResult.replaceChildren();
        renderEquation();
        renderOperations();
        renderHistory();
    }
    async function check() {
        checkButton.disabled = true;
        checkResult.textContent = 'Checking…';
        try {
            const r = free ? A.check(source, actions.slice(0, cursor)) : await W.api('check', { kind: 'algebra', id: task.id, actions: actions.slice(0, cursor) });
            W.results(checkResult, r.messages.map(m => ({ title: r.correct ? 'All roots found' : 'Not finished', message: m, correct: r.correct })), r.correct);
            if (r.roots.length)
                checkResult.append(W.el('p', null, 'Roots found: ' + [...new Set(r.roots)].join(', ')));
            if (r.correct && !free)
                refresh();
        }
        catch (e) {
            checkResult.textContent = e.message;
        }
        finally {
            checkButton.disabled = false;
        }
    }
    document.getElementById('ws-reference').innerHTML = `<h3>Equivalent equations</h3><p>Two equations are equivalent if they have the same solution set. Adding or subtracting the same expression on both sides preserves equality wherever that expression is defined. Multiplying or dividing both sides by a nonzero constant is reversible. Multiplying by a variable expression may introduce roots, and dividing by it may remove roots. This workspace allows only nonzero rational constants for multiplication and division.</p><div class="worked"><h3>Example: 4(x+1) = 2x+10</h3><p>Distribute to obtain 4x+4=2x+10. Subtract 2x from both sides: 2x+4=10. Subtract 4: 2x=6. Divide by 2: x=3. An alternative is to divide the original equation by 2 first; both routes preserve the same solution.</p></div><h3>Distribution and like terms</h3><p>The distributive law a(b+c)=ab+ac applies to every summand, including negative terms. For example, −2(x−3)=−2x+6. Like terms contain the same power of x: 3x²−x²=2x², but x²+x cannot be combined into a monomial. Factoring is the reverse of distributing. A proposed factorisation must reproduce all coefficients, including the constant term.</p><h3>The zero-product rule</h3><p>Over the real numbers, AB=0 implies A=0 or B=0. It does not apply if the product equals a nonzero number. For x²−7x+12=0, write (x−3)(x−4)=0. Solve x−3=0 and x−4=0 separately, obtaining the set {3,4}. If a factor is repeated, its root is included just once in the solution set.</p><h3>Do not lose a root</h3><p>For x²=5x, division by x assumes x is nonzero and loses x=0. Subtract 5x to obtain x²−5x=0. Factor x(x−5)=0 and solve both branches, x=0 and x=5.</p><h3>Scope of this workspace</h3><p>This is an exact rational-polynomial editor for linear equations and quadratics that factor into rational linear factors. Select whole additive terms or a complete side. It does not implement the quadratic formula for irrational roots, inequalities, unrestricted nested subexpression editing or a general symbolic solver. Both-side operations collect like monomials automatically, but leave other products available for distribution.</p>`;
    render();
})();
