(function (root, factory) {
    const math = factory(typeof module === 'object' && module.exports ? require('./expression') : root.AxionExpression);
    if (typeof module === 'object' && module.exports)
        module.exports = math;
    else
        root.WorkshopMath = math;
})(globalThis, function (Expression) {
    const gcd = (a, b) => b ? gcd(b, a % b) : (a < 0n ? -a : a);
    function rational(n, d = 1n) {
        if (!d)
            throw Error('Division by zero is not allowed.');
        if (d < 0n) {
            n = -n;
            d = -d;
        }
        const g = gcd(n, d);
        n /= g;
        d /= g;
        if ((n < 0n ? -n : n) > 1000000000000n || d > 1000000000000n)
            throw Error('Numbers are too large for this workspace.');
        return [n, d];
    }
    function decimal(value) {
        if (!Number.isFinite(value))
            throw Error('Enter a finite number.');
        const [mantissa, exponent = '0'] = String(value).toLowerCase().split('e');
        const places = (mantissa.split('.')[1] || '').length - Number(exponent);
        if (Math.abs(places) > 12)
            throw Error('Use a smaller number or an exact fraction.');
        const n = BigInt(mantissa.replace('.', ''));
        return places >= 0 ? rational(n, 10n ** BigInt(places)) : rational(n * 10n ** BigInt(-places));
    }
    const zero = () => [0n, 1n], one = () => [1n, 1n];
    const add = (a, b) => rational(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
    const neg = a => [-a[0], a[1]];
    const mul = (a, b) => rational(a[0] * b[0], a[1] * b[1]);
    const div = (a, b) => rational(a[0] * b[1], a[1] * b[0]);
    const equal = (a, b) => a[0] === b[0] && a[1] === b[1];
    const trim = p => {
        while (p.length > 1 && !p.at(-1)[0])
            p.pop();
        return p;
    };
    const plus = (a, b) => trim(Array.from({ length: Math.max(a.length, b.length) }, (_, i) => add(a[i] || zero(), b[i] || zero())));
    function times(a, b) {
        if (a.length + b.length > 8)
            throw Error('Polynomial degree exceeds 6.');
        const p = Array.from({ length: a.length + b.length - 1 }, zero);
        a.forEach((v, i) => b.forEach((w, j) => p[i + j] = add(p[i + j], mul(v, w))));
        return trim(p);
    }
    const parse = s => Expression.parse(String(s).replace(/²/g, '^2').replace(/³/g, '^3'));
    function poly(n) {
        if (n.type === 'number')
            return [decimal(n.value)];
        if (n.type === 'name' && n.value === 'x')
            return [zero(), one()];
        if (n.type === 'unary')
            return poly(n.child).map(v => n.op === '-' ? neg(v) : v);
        if (n.type !== 'binary')
            throw Error('Use polynomials with rational coefficients in x.');
        const a = poly(n.left), b = poly(n.right);
        if (n.op === '+')
            return plus(a, b);
        if (n.op === '-')
            return plus(a, b.map(neg));
        if (n.op === '*')
            return times(a, b);
        if (n.op === '/' && b.length === 1)
            return a.map(v => div(v, b[0]));
        if (n.op === '^' && b.length === 1 && b[0][1] === 1n && b[0][0] >= 0n && b[0][0] <= 6n) {
            let p = [one()];
            for (let i = 0; i < Number(b[0][0]); i++)
                p = times(p, a);
            return p;
        }
        throw Error('Use integer powers from 0 to 6 and divide only by nonzero constants.');
    }
    const coefficients = s => poly(parse(s));
    const same = (a, b) => a.length === b.length && a.every((v, i) => equal(v, b[i]));
    const num = a => Number(a[0]) / Number(a[1]);
    const ratText = a => a[1] === 1n ? String(a[0]) : `${a[0]}/${a[1]}`;
    const node = v => ({ type: 'number', value: Number(v) });
    const binary = (op, left, right) => ({ type: 'binary', op, left, right });
    const unary = child => ({ type: 'unary', op: '-', child });
    const x = { type: 'name', value: 'x' };
    function ratNode(a) {
        const abs = a[0] < 0n ? -a[0] : a[0];
        const n = a[1] === 1n ? node(abs) : binary('/', node(abs), node(a[1]));
        return a[0] < 0n ? unary(n) : n;
    }
    function monomial(a, i) {
        const magnitude = a[0] < 0n ? neg(a) : a;
        const v = i === 1 ? x : binary('^', x, node(i));
        const term = i === 0 ? ratNode(magnitude) : equal(magnitude, one()) ? v : binary('*', ratNode(magnitude), v);
        return a[0] < 0n ? unary(term) : term;
    }
    function terms(n, sign = 1) {
        if (n.type === 'binary' && (n.op === '+' || n.op === '-'))
            return [...terms(n.left, sign), ...terms(n.right, n.op === '-' ? -sign : sign)];
        if (n.type === 'unary')
            return terms(n.child, n.op === '-' ? -sign : sign);
        return [{ node: n, sign }];
    }
    const signed = t => t.sign < 0 ? unary(t.node) : t.node;
    function sum(ts) {
        if (!ts.length)
            return node(0);
        return ts.slice(1).reduce((n, t) => binary(t.sign < 0 ? '-' : '+', n, t.node), signed(ts[0]));
    }
    function polyTerms(p) {
        return p.map((a, i) => ({ a, i })).reverse().filter(({ a }) => a[0]).flatMap(({ a, i }) => terms(monomial(a, i)));
    }
    const polyNode = p => sum(polyTerms(p));
    function text(n) {
        if (n.type === 'number' || n.type === 'name')
            return String(n.value);
        if (n.type === 'call')
            return `${n.name}(${text(n.argument)})`;
        if (n.type === 'unary')
            return `${n.op}${n.child.type === 'binary' ? '(' + text(n.child) + ')' : text(n.child)}`;
        const wrap = (c, side) => {
            const p = { '+': 1, '-': 1, '*': 2, '/': 2, '^': 4 };
            const need = c.type === 'binary' && (p[c.op] < p[n.op] || ((n.op === '-' || n.op === '/') && side === 'right' && p[c.op] === p[n.op]) || (n.op === '^' && (side === 'left' || p[c.op] !== 4))) || c.type === 'unary' && (n.op === '^' || side === 'right');
            return need ? '(' + text(c) + ')' : text(c);
        };
        const l = wrap(n.left, 'left'), r = wrap(n.right, 'right');
        return l + (n.op === '*' ? '*' : n.op) + r;
    }
    function pretty(n) {
        return text(n).replace(/\*/g, '·').replace(/-/g, '−');
    }
    function value(s) {
        const p = coefficients(s);
        if (p.length !== 1)
            throw Error('Enter a constant, not a function.');
        return num(p[0]);
    }
    function derivative(p) {
        return trim(p.length > 1 ? p.slice(1).map((a, i) => mul(a, rational(BigInt(i + 1)))) : [zero()]);
    }
    function evaluate(p, v) {
        return p.reduceRight((a, b) => a * v + num(b), 0);
    }
    return { parse, poly, coefficients, same, num, ratText, node, binary, unary, terms, signed, sum, polyTerms, polyNode, text, pretty, value, derivative, evaluate, plus, neg, mul, div, equal, zero, one, rational, monomial };
});
