(function (root, factory) {
    const model = factory(typeof module === 'object' && module.exports ? require('./workshop-math') : root.WorkshopMath);
    if (typeof module === 'object' && module.exports)
        module.exports = model;
    else
        root.AlgebraWorkshop = model;
})(globalThis, function (M) {
    const tasks = [
        { id: 'linear', title: 'Expand and solve', equation: '3(x-2)+4=2x+7', goal: 'Isolate x. Preserve equality while expanding brackets and collecting terms.' },
        { id: 'two-sides', title: 'Expressions on both sides', equation: '2(x+3)=5(x-1)', goal: 'Solve for x. You can begin on either side of the equation.' },
        { id: 'fractions', title: 'Clear a denominator', equation: 'x/3+2=5', goal: 'Find x using equivalent operations on both sides.' },
        { id: 'factor', title: 'Two roots', equation: 'x^2-5x+6=0', goal: 'Factor the quadratic, split the product into equations and solve both branches.' },
        { id: 'zero-root', title: 'Keep the zero root', equation: '3x^2=12x', goal: 'Find every real root without dividing by x.' },
        { id: 'scaled', title: 'A non-monic quadratic', equation: '2x^2-8x+6=0', goal: 'Find all real roots. You can divide by a constant before factoring.' }
    ];
    function parseEquation(source) {
        if (typeof source !== 'string' || source.length > 280)
            throw Error('Enter a short equation in x.');
        const parts = source.split('=');
        if (parts.length !== 2)
            throw Error('Use one equals sign, for example 2x+1=7.');
        const [left, right] = parts.map(M.parse);
        if ([left, right].some(n => M.poly(n).length > 3))
            throw Error('This workshop supports linear and quadratic equations.');
        return { left, right };
    }
    function initial(source) {
        return { branches: [parseEquation(source)], split: false };
    }
    function mono(t) {
        const p = M.poly(M.signed(t)), degrees = p.map((a, i) => a[0] ? i : -1).filter(i => i >= 0);
        return degrees.length <= 1 ? { degree: degrees[0] ?? 0, value: p[degrees[0] ?? 0] } : null;
    }
    function simple(t) {
        const n = t.node;
        return !(n.type === 'binary' && ['+', '-'].includes(n.op)) && !!mono(t);
    }
    function collect(ts) {
        const out = [], slots = new Map();
        ts.forEach(t => {
            const m = simple(t) ? mono(t) : null;
            if (!m) {
                out.push(t);
                return;
            }
            if (!slots.has(m.degree)) {
                slots.set(m.degree, out.length);
                out.push({ degree: m.degree, value: m.value });
            }
            else {
                const i = slots.get(m.degree);
                out[i].value = M.plus([out[i].value], [m.value])[0];
            }
        });
        return out.flatMap(t => Object.hasOwn(t, 'degree') ? (t.value[0] ? M.terms(M.monomial(t.value, t.degree)) : []) : [t]);
    }
    function replace(ts, indices, replacement) {
        const at = Math.min(...indices);
        return M.sum(ts.flatMap((t, i) => i === at ? replacement : indices.includes(i) ? [] : [t]));
    }
    function factors(n) {
        if (n.type === 'binary' && n.op === '*')
            return [...factors(n.left), ...factors(n.right)];
        if (n.type === 'binary' && n.op === '^' && M.poly(n.right).length === 1 && M.num(M.poly(n.right)[0]) === 2)
            return [n.left, n.left];
        if (n.type === 'unary')
            return factors(n.child);
        return [n];
    }
    const isZero = n => M.poly(n).length === 1 && !M.poly(n)[0][0];
    function splitEquation(eq) {
        const product = isZero(eq.right) ? eq.left : isZero(eq.left) ? eq.right : null;
        if (!product)
            throw Error('Move all terms to one side so the other side equals zero.');
        const fs = factors(product), nonconstant = fs.filter(n => M.poly(n).length > 1);
        if (fs.some(isZero) || nonconstant.length !== 2 || nonconstant.some(n => M.poly(n).length !== 2))
            throw Error('First factor the quadratic into two linear factors.');
        return nonconstant.map(left => ({ left, right: M.node(0) }));
    }
    function transform(state, c) {
        if (!c || !Number.isInteger(c.branch) || !state.branches[c.branch])
            throw Error('Select an equation first.');
        const eq = state.branches[c.branch];
        let next = { ...eq };
        if (c.op === 'split') {
            if (state.split)
                throw Error('The quadratic has already been split.');
            return { branches: splitEquation(eq), split: true };
        }
        if (['add', 'subtract', 'multiply', 'divide'].includes(c.op)) {
            const operand = M.coefficients(c.value);
            if (operand.length > 3)
                throw Error('Use a linear or quadratic expression.');
            if (['multiply', 'divide'].includes(c.op) && (operand.length !== 1 || !operand[0][0]))
                throw Error('Use a nonzero constant. Multiplying or dividing by x can change the solutions.');
            for (const side of ['left', 'right']) {
                const ts = M.terms(eq[side]);
                if (c.op === 'add' || c.op === 'subtract')
                    next[side] = M.sum(collect([...ts, ...M.polyTerms(c.op === 'subtract' ? operand.map(M.neg) : operand)]));
                else {
                    const k = c.op === 'divide' ? M.div(M.one(), operand[0]) : operand[0];
                    next[side] = M.sum(ts.flatMap(t => {
                        const p = M.poly(M.signed(t));
                        if (simple(t))
                            return M.polyTerms(p.map(v => M.mul(v, k)));
                        return M.terms(M.binary('*', M.polyNode([k]), M.signed(t)));
                    }));
                }
            }
        }
        else {
            const side = c.side;
            if (!['left', 'right'].includes(side))
                throw Error('Select terms on one side of the equation.');
            const ts = M.terms(eq[side]);
            const indices = c.indices;
            if (!Array.isArray(indices) || !indices.length || indices.some(i => !Number.isInteger(i) || i < 0 || i >= ts.length) || new Set(indices).size !== indices.length)
                throw Error('Select the terms to transform.');
            const selected = indices.map(i => ts[i]);
            if (c.op === 'move') {
                const other = side === 'left' ? 'right' : 'left';
                next[side] = M.sum(ts.filter((_, i) => !indices.includes(i)));
                next[other] = M.sum(collect([...M.terms(eq[other]), ...selected.map(t => ({ ...t, sign: -t.sign }))]));
            }
            else if (c.op === 'expand') {
                if (selected.length !== 1 || simple(selected[0]))
                    throw Error('Select one product or power that contains brackets.');
                next[side] = replace(ts, indices, M.polyTerms(M.poly(M.signed(selected[0]))));
            }
            else if (c.op === 'combine') {
                const ms = selected.map(t => simple(t) ? mono(t) : null);
                if (ms.length < 2 || ms.some(m => !m || m.degree !== ms[0].degree))
                    throw Error('Select at least two like terms on the same side.');
                const v = ms.reduce((a, m) => M.plus([a], [m.value])[0], M.zero());
                next[side] = replace(ts, indices, v[0] ? M.terms(M.monomial(v, ms[0].degree)) : []);
            }
            else if (c.op === 'factor') {
                const source = M.sum(selected), candidate = M.parse(c.value);
                if (!M.same(M.poly(source), M.poly(candidate)))
                    throw Error('The proposed product does not expand to the selected expression.');
                if (!['binary', 'unary'].includes(candidate.type) || factors(candidate).length < 2)
                    throw Error('Enter a product, for example (x-2)(x-3).');
                next[side] = replace(ts, indices, M.terms(candidate));
            }
            else
                throw Error('Unknown transformation.');
        }
        for (const n of [next.left, next.right])
            if (M.poly(n).length > 3)
                throw Error('Keep both sides at degree 2 or lower.');
        if (M.text(eq.left) === M.text(next.left) && M.text(eq.right) === M.text(next.right))
            throw Error('This operation would not change the equation.');
        return { ...state, branches: state.branches.map((b, i) => i === c.branch ? next : b) };
    }
    function replay(source, actions) {
        if (!Array.isArray(actions) || actions.length > 80)
            throw Error('Use at most 80 transformations.');
        let state = initial(source);
        for (const c of actions)
            state = transform(state, c);
        return state;
    }
    function isolated(eq) {
        for (const [a, b] of [[eq.left, eq.right], [eq.right, eq.left]]) {
            const p = M.poly(b);
            if (a.type === 'name' && a.value === 'x' && p.length === 1)
                return p[0];
        }
        return null;
    }
    function check(source, actions) {
        const state = replay(source, actions), roots = state.branches.map(isolated);
        const eq = parseEquation(source), p = M.plus(M.poly(eq.left), M.poly(eq.right).map(M.neg));
        const messages = [];
        if (p.length === 3 && !state.split)
            messages.push('The quadratic still needs both linear branches. Factor it and apply the zero-product rule.');
        roots.forEach((r, i) => {
            if (!r)
                messages.push(`Equation ${i + 1}: isolate x on one side and a constant on the other.`);
            else if (Math.abs(M.evaluate(p, M.num(r))) > 1e-7)
                messages.push(`Equation ${i + 1}: the value is not a root of the original equation.`);
        });
        if (p.length < 2)
            messages.push('The original equation does not have an isolated finite solution set.');
        if (p.length === 2 && state.branches.length !== 1)
            messages.push('A linear equation needs one solution.');
        if (p.length === 3 && state.branches.length !== 2)
            messages.push('Both factors must be considered.');
        return { correct: !messages.length, messages: messages.length ? messages : ['All branches preserve equality and all roots have been found.'], roots: roots.filter(Boolean).map(M.ratText) };
    }
    return { tasks, parseEquation, initial, transform, replay, check, isolated };
});
