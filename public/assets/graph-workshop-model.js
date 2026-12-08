(function (root, factory) {
    const model = factory(typeof module === 'object' && module.exports ? require('./workshop-math') : root.WorkshopMath, typeof module === 'object' && module.exports ? require('./expression') : root.AxionExpression);
    if (typeof module === 'object' && module.exports)
        module.exports = model;
    else
        root.GraphWorkshop = model;
})(globalThis, function (M, Expression) {
    const tasks = [
        { id: 'stationary', title: 'Stationary points', given: 'x^3-3x', description: 'Find both stationary points, classify them, construct the tangent at each point and mark the intervals of increase and decrease.', requirements: ['Derivative', 'Stationary points and classification', 'Tangent lines', 'Monotonicity intervals'], answerLabel: 'First derivative f′(x)', bounds: [-3, 3, -5, 5] },
        { id: 'inflection', title: 'Inflection and concavity', given: 'x^3-3x^2+2', description: 'Find the inflection point, construct its tangent, and mark the intervals of concavity.', requirements: ['Second derivative', 'Inflection point', 'Tangent at inflection', 'Concavity intervals'], answerLabel: 'Second derivative f″(x)', bounds: [-2, 4, -6, 6] },
        { id: 'asymptotes', title: 'Asymptotes', given: 'x^2/(x-1)', description: 'Find the vertical and oblique asymptotes. Construct both lines and mark the stationary points of the function.', requirements: ['Vertical asymptote', 'Oblique asymptote', 'Stationary points and classification'], bounds: [-4, 5, -7, 9] },
        { id: 'derivative', title: 'Construct a derivative', given: 'x^3/3-x', description: 'Find the first derivative and add its graph. Mark the two stationary points of the original function.', requirements: ['Derivative graph', 'Stationary points and classification'], bounds: [-3, 3, -5, 5] },
        { id: 'recover', title: 'Recover a function', given: 'x^2-1', givenLabel: 'f′(x)', description: 'The green curve is f′(x) = x² − 1. Recover f(x), knowing f(0) = 1. Add your function and mark its stationary points.', requirements: ['Antiderivative and initial value', 'Stationary points and classification'], bounds: [-3, 3, -5, 7] },
        { id: 'design', title: 'Design a cubic', given: null, description: 'Create a cubic function with a local maximum at x = −1, a local minimum at x = 1 and f(0) = 2. Add the two extrema to your graph.', requirements: ['Cubic and initial value', 'Stationary points and classification'], bounds: [-3, 3, -6, 10] }
    ];
    const roles = ['point', 'maximum', 'minimum', 'inflection'];
    const intervalKinds = ['increasing', 'decreasing', 'concave-up', 'concave-down'];
    const approx = (a, b) => Number.isFinite(a) && Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(b));
    const coordinate = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 100000;
    const bound = v => v === '-inf' || v === 'inf' || coordinate(v);
    const lower = v => v === '-inf' ? -Infinity : v === 'inf' ? Infinity : v;
    function validateObjects(objects) {
        if (!Array.isArray(objects) || objects.length > 45)
            throw Error('Use at most 45 constructed objects.');
        const ids = new Set();
        for (const o of objects) {
            if (!o || typeof o.id !== 'string' || !/^o[0-9]+$/.test(o.id) || ids.has(o.id))
                throw Error('Invalid object identifier.');
            ids.add(o.id);
            if (o.kind === 'point') {
                if (!coordinate(o.x) || !coordinate(o.y) || !roles.includes(o.role))
                    throw Error('Enter finite point coordinates and choose a point type.');
            }
            else if (o.kind === 'tangent') {
                if (!coordinate(o.m) || typeof o.point !== 'string')
                    throw Error('Choose a point and enter a finite slope.');
            }
            else if (o.kind === 'line') {
                if (o.vertical ? !coordinate(o.x) : !coordinate(o.m) || !coordinate(o.b))
                    throw Error('Enter valid line coefficients.');
            }
            else if (o.kind === 'interval') {
                if (!bound(o.lo) || !bound(o.hi) || lower(o.lo) >= lower(o.hi) || !intervalKinds.includes(o.property))
                    throw Error('Choose an increasing interval of x-values and its property.');
            }
            else if (o.kind === 'function') {
                if (typeof o.formula !== 'string' || o.formula.length > 140)
                    throw Error('Enter a formula in x.');
                Expression.compile(o.formula);
            }
            else
                throw Error('Unknown graphical object.');
        }
        for (const o of objects.filter(o => o.kind === 'tangent'))
            if (!objects.some(p => p.kind === 'point' && p.id === o.point))
                throw Error('A tangent must refer to a constructed point.');
        return objects;
    }
    function polynomial(formula) {
        try {
            return M.coefficients(formula);
        }
        catch {
            return null;
        }
    }
    function equivalent(formula, expected) {
        const p = polynomial(formula);
        return !!p && M.same(p, M.coefficients(expected));
    }
    function check(id, input) {
        const task = tasks.find(t => t.id === id);
        if (!task)
            throw Error('Unknown graph task.');
        const os = validateObjects(input?.objects), points = os.filter(o => o.kind === 'point'), lines = os.filter(o => o.kind === 'line'), tangents = os.filter(o => o.kind === 'tangent'), intervals = os.filter(o => o.kind === 'interval'), functions = os.filter(o => o.kind === 'function');
        const results = [];
        const add = (title, correct, message) => results.push({ title, correct, message: correct ? 'Correct.' : message });
        const at = (x, y, role) => points.find(p => approx(p.x, x) && approx(p.y, y) && p.role === role);
        const tangent = (p, m) => !!p && tangents.some(t => t.point === p.id && approx(t.m, m));
        const hasInterval = (lo, hi, property) => intervals.some(t => (typeof lo === 'number' ? approx(t.lo, lo) : t.lo === lo) && (typeof hi === 'number' ? approx(t.hi, hi) : t.hi === hi) && t.property === property);
        const classified = points.filter(p => p.role !== 'point');
        const pointPair = (a, b) => classified.length === 2 && !!a && !!b;
        if (id === 'stationary') {
            const a = at(-1, 2, 'maximum'), b = at(1, -2, 'minimum');
            const positions = [points.find(p => approx(p.x,-1) && approx(p.y,2)), points.find(p => approx(p.x,1) && approx(p.y,-2))];
            const missing = positions.filter(p => !p).length;
            const ordinary = positions.filter(p => p?.role === 'point').length;
            const classificationMessage = missing ? `${missing} stationary point(s) still missing or incorrectly located. Solve f′(x) = 0 and evaluate f(x).` : ordinary ? `${ordinary} point(s) have correct coordinates but are still ordinary points. Use Classify point in Objects.` : 'The point coordinates are correct. Check the maximum/minimum labels and remove any extra classified points.';
            add('Derivative', equivalent(input.answer, '3x^2-3'), 'Differentiate x³ − 3x and enter the complete expression.');
            add('Stationary points and classification', pointPair(a, b), classificationMessage);
            add('Tangent lines', tangents.length === 2 && tangent(positions[0], 0) && tangent(positions[1], 0), positions.every(Boolean) ? 'Check the slope and attached point of each tangent. Use Construct tangent here or Edit in Objects.' : 'Add both stationary points, then construct a tangent at each point.');
            add('Monotonicity intervals', intervals.length === 3 && hasInterval('-inf', -1, 'increasing') && hasInterval(-1, 1, 'decreasing') && hasInterval(1, 'inf', 'increasing'), 'Create three open intervals separated by the stationary x-values. Check the sign of f′ in each.');
        }
        else if (id === 'inflection') {
            const a = at(1, 0, 'inflection');
            add('Second derivative', equivalent(input.answer, '6x-6'), 'Differentiate twice.');
            add('Inflection point', classified.length === 1 && !!a, 'Find where f″ changes sign, then calculate the y-coordinate.');
            add('Tangent at inflection', tangents.length === 1 && tangent(a, -3), 'The slope is the first derivative at the inflection point, not the second derivative.');
            add('Concavity intervals', intervals.length === 2 && hasInterval('-inf', 1, 'concave-down') && hasInterval(1, 'inf', 'concave-up'), 'Use the sign of f″ on either side of the inflection point.');
        }
        else if (id === 'asymptotes') {
            add('Vertical asymptote', lines.filter(l => l.vertical).length === 1 && lines.some(l => l.vertical && approx(l.x, 1)), 'Construct x = a at the non-removable zero of the denominator.');
            add('Oblique asymptote', lines.filter(l => !l.vertical).length === 1 && lines.some(l => !l.vertical && approx(l.m, 1) && approx(l.b, 1)), 'Divide the numerator by the denominator and use the quotient line.');
            add('Stationary points and classification', pointPair(at(0, 0, 'maximum'), at(2, 4, 'minimum')), 'Use the quotient rule and evaluate the function at the critical points.');
        }
        else if (id === 'derivative') {
            add('Derivative graph', functions.length === 1 && equivalent(functions[0].formula, 'x^2-1'), 'Add the formula of f′(x) as a new function.');
            add('Stationary points and classification', pointPair(at(-1, 2 / 3, 'maximum'), at(1, -2 / 3, 'minimum')), 'Use the derivative zeros and the original function values.');
        }
        else if (id === 'recover') {
            add('Antiderivative and initial value', functions.length === 1 && equivalent(functions[0].formula, 'x^3/3-x+1'), 'Integrate the derivative and use f(0) = 1 to determine the constant.');
            add('Stationary points and classification', pointPair(at(-1, 5 / 3, 'maximum'), at(1, 1 / 3, 'minimum')), 'Use the recovered function to calculate the stationary coordinates.');
        }
        else if (id === 'design') {
            const p = functions.length === 1 ? polynomial(functions[0].formula) : null;
            const valid = !!p && p.length === 4 && M.num(p[3]) > 0 && M.equal(p[0], M.rational(2n)) && M.equal(p[2], M.zero()) && M.equal(p[1], M.mul(M.rational(-3n), p[3]));
            add('Cubic and initial value', valid, 'A cubic must pass through (0,2), have derivative zero at both x-values and a positive leading coefficient.');
            add('Stationary points and classification', valid && pointPair(at(-1, M.evaluate(p, -1), 'maximum'), at(1, M.evaluate(p, 1), 'minimum')), 'Calculate the extrema of your own cubic and mark their exact coordinates.');
        }
        return { correct: results.every(r => r.correct), results };
    }
    return { tasks, roles, intervalKinds, check, validateObjects };
});
