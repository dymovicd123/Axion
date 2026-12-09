(function (root, factory) {
    const api = factory(typeof module === 'object' && module.exports ? require('./expression') : root.AxionExpression);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.NotebookNotation = api;
})(globalThis, function (Expression) {
    const superscripts = '⁰¹²³⁴⁵⁶⁷⁸⁹';
    function normalize(value) {
        return String(value).replace(/√\s*\(/g, 'sqrt(')
            .replace(/√\s*(\d+(?:\.\d+)?|[xy])/g, 'sqrt($1)')
            .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, s => '^(' + [...s].map(c => c === '⁻' ? '-' : c === '⁺' ? '+' : superscripts.indexOf(c)).join('') + ')')
            .replace(/−/g, '-').replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/π/g, 'pi');
    }
    function readable(value) {
        return String(value).replace(/\bsqrt\s*\(/g, '√(').replace(/\bpi\b/g, 'π')
            .replace(/\b(?:infinity|inf)\b/gi, '∞').replace(/<=/g, '≤').replace(/>=/g, '≥').replace(/!=/g, '≠');
    }
    // Preserve operators and grouping in the mathematical representation; never evaluate the input.
    const atom = (kind, value) => ({ kind, value });
    const row = (...children) => ({ kind: 'mrow', children });
    const node = (kind, ...children) => ({ kind, children });
    const op = value => atom('mo', value);
    const bracket = value => row(op('('), value, op(')'));
    function precedence(n) {
        return n.type === 'binary' ? ({ '+': 1, '-': 1, '*': 2, '/': 2, '^': 4 }[n.op]) : n.type === 'unary' ? 3 : 5;
    }
    function ast(n, parent = 0) {
        if (n.type === 'number') return atom('mn', String(n.value));
        if (n.type === 'name') return n.value === 'axionhole' ? atom('mi', '□') : atom('mi', n.value === 'pi' ? 'π' : n.value);
        if (n.type === 'call') {
            if (n.name === 'sqrt') return node('msqrt', ast(n.argument));
            if (n.name === 'abs') return row(op('|'), ast(n.argument), op('|'));
            return row(atom('mi', n.name), bracket(ast(n.argument)));
        }
        const p = precedence(n);
        let result;
        if (n.type === 'unary') result = row(op(n.op === '-' ? '−' : '+'), ast(n.child, p));
        else if (n.op === '/') result = node('mfrac', ast(n.left), ast(n.right));
        else if (n.op === '^') result = node('msup', ast(n.left, p + 1), ast(n.right));
        else if (n.op === '*') result = row(ast(n.left, p), op('·'), ast(n.right, p + 1));
        else result = row(ast(n.left, p), op(n.op === '-' ? '−' : n.op), ast(n.right, p + 1));
        return p < parent && n.op !== '/' ? bracket(result) : result;
    }
    // Render common incomplete structures too, rather than exposing sqrt(), ^() and ()/().
    function loose(s) {
        const children = [];
        for (let i = 0; i < s.length;) {
            const c = s[i];
            const group = start => {
                let depth = 0;
                for (let j = start; j < s.length; j++) {
                    if (s[j] === '(') depth++;
                    if (s[j] === ')' && --depth === 0) return [s.slice(start + 1, j), j + 1, true];
                }
                return [s.slice(start + 1), s.length, false];
            };
            if (c === '(') {
                const [inside, end, closed] = group(i);
                children.push(row(op('('), loose(inside), ...(closed ? [op(')')] : [])));
                i = end;
            } else if ((c === '√' || s.slice(i, i + 4) === 'sqrt') && s[i + (c === '√' ? 1 : 4)] === '(') {
                const [inside, end] = group(i + (c === '√' ? 1 : 4));
                children.push(node('msqrt', loose(inside)));
                i = end;
            } else if ((c === '^' || c === '/') && s[i + 1] === '(') {
                const [inside, end] = group(i + 1);
                const base = children.pop() || atom('mi', '□');
                children.push(node(c === '^' ? 'msup' : 'mfrac', base, loose(inside)));
                i = end;
            } else {
                const match = s.slice(i).match(/^\d+(?:\.\d+)?|^[a-zA-Z]+/);
                if (match) {
                    children.push(atom(/^\d/.test(match[0]) ? 'mn' : 'mi', readable(match[0])));
                    i += match[0].length;
                } else {
                    if (!/\s/.test(c)) children.push(op(c === '-' ? '−' : c === '*' ? '·' : c));
                    i++;
                }
            }
        }
        return children.length ? row(...children) : atom('mi', '□');
    }
    function describe(value) {
        const raw = readable(value);
        // Relations are split only outside brackets. A function label is notation, not multiplication.
        let depth = 0, start = 0, parts = [];
        for (let i = 0; i < raw.length; i++) {
            if (raw[i] === '(') depth++;
            else if (raw[i] === ')') depth--;
            else if (depth === 0 && '=≤≥≠<>'.includes(raw[i])) {
                parts.push(raw.slice(start, i), raw[i]);
                start = i + 1;
            }
        }
        parts.push(raw.slice(start));
        let incomplete = false;
        const children = parts.map((part, i) => {
            if (i % 2) return op(part);
            if (i === 0 && part === '' && parts.length > 1) return row();
            if (/^\s*[fgAh]\([xt]\)\s*$/.test(part)) return row(atom('mi', part.trim()[0]), bracket(atom('mi', part.trim()[2])));
            try {
                const normalized = normalize(part);
                const prepared = normalized.replace(/\(\s*\)/g, '(axionhole)');
                if (prepared !== normalized) incomplete = true;
                return ast(Expression.parse(prepared, [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZαβγδθρεφΔ', 'axionhole'], true));
            } catch {
                incomplete = true;
                return loose(part);
            }
        });
        return { tree: row(...children), incomplete };
    }
    function display(value) {
        const { tree, incomplete } = describe(value);
        const ns = 'http://www.w3.org/1998/Math/MathML';
        function build(n) {
            const el = document.createElementNS(ns, n.kind);
            if (n.value !== undefined) el.textContent = n.value;
            else el.append(...n.children.map(build));
            return el;
        }
        const math = document.createElementNS(ns, 'math');
        math.classList.add('notebook-math');
        math.setAttribute('aria-label', readable(value));
        math.append(build(tree));
        if (incomplete) math.classList.add('unfinished-math');
        return math;
    }
    return { normalize, readable, describe, display };
});
