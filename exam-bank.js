const crypto = require('node:crypto');
const E = require('./expression');
const S = require('./public/assets/vector-symbolic');
const topics = {
    quadratic: 'Quadratic functions', limits: 'Limits and continuity', derivative: 'Differential calculus',
    integral: 'Integral calculus', plane: 'Plane geometry', vectors: 'Vectors and coordinates',
    stereo: 'Solid geometry', curved: 'Curved solids'
};
const templates = [];
const int = (a, b) => crypto.randomInt(a, b + 1);
const nonzero = () => int(1, 6) * (int(0, 1) ? 1 : -1);
const field = (label, answer, kind = 'number') => ({ label, answer: String(answer), kind });
const math = s => `[[${s}]]`;
const step = (title, explanation, ...formulas) => ({ title, explanation, formulas });
const plus = (n, suffix = '') => n === 0 ? '' : n < 0 ? `-${-n}${suffix}` : `+${n}${suffix}`;
const shift = n => n === 0 ? '(x)' : `(x${plus(-n)})`;
const vec = a => `⟨${a.join(',')}⟩`;
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function add(topic, id, level, title, lesson, rule, build) {
    templates.push({ topic, id, level, title, lesson, rule, build });
}
add('quadratic', 'vertex', 'foundation', 'Vertex form', 'quadratic.html', 'In y=a(x-h)^2+k, the vertex is (h,k), the axis is x=h, and the sign of a determines the opening.', () => {
    const a = nonzero(), h = int(-5, 5), k = int(-8, 8);
    return { steps: [
            step('Locate the zero of the squared term', 'The squared term is zero when its inner expression equals zero.', `${shift(h)}=0`, `x=${h}`),
            step('Evaluate the function at the vertex', 'At this x, only the constant term remains.', `y=${a}*0^2${plus(k)}=${k}`),
            step('Find the symmetry line', 'Points equally far from the vertex have equal heights. The vertical line through the vertex is the axis.', `x=${h}`)
        ], prompt: `For ${math(`y=${a}${shift(h)}^2${plus(k)}`)}, find the vertex and axis of symmetry.`, fields: [field('Vertex x', h), field('Vertex y', k), field('Axis x', h)], solution: `The expression in parentheses is zero at x=${h}; at that point y=${k}. The axis passes through the vertex.`, diagram: { type: 'parabola', a, h, k } };
});
add('quadratic', 'roots', 'foundation', 'Roots of a quadratic', 'quadratic-equations.html', 'Factor the polynomial and apply the zero-product rule. A product is zero when at least one factor is zero.', () => {
    const a = int(-7, 1), b = int(2, 9), k = int(1, 4);
    return { steps: [
            step('Normalize the equation', 'Divide both sides by the nonzero leading coefficient.', `x^2${plus(-a-b,'x')}${plus(a*b)}=0`),
            step('Factor the quadratic', `Find two constants with sum ${-a-b} and product ${a*b}.`, `${shift(a)}${shift(b)}=0`),
            step('Apply the zero-product rule', 'Set each factor equal to zero and solve. Order the roots from smaller to larger.', `${shift(a)}=0`, `${shift(b)}=0`, `x=${a}`, `x=${b}`)
        ], prompt: `Solve ${math(`${k}x^2${plus(-k * (a + b), 'x')}${plus(k * a * b)}=0`)}. Enter the smaller root first.`, fields: [field('Smaller root', a), field('Larger root', b)], solution: `Divide by ${k} and factor: ${math(`${shift(a)}${shift(b)}=0`)}. The roots are ${a} and ${b}.` };
});
add('quadratic', 'complete', 'standard', 'Completing the square', 'completing-square.html', 'For x²+bx, add and subtract (b/2)². Factor the leading coefficient out first when it is not one.', () => {
    const a = nonzero(), h = int(-5, 5), k = int(-8, 8);
    return { steps: [
            step('Factor the x-terms', 'Keep the constant outside the factorization.', `f(x)=${a}(x^2${plus(-2*h,'x')})${plus(a*h*h+k)}`),
            step('Complete the square', 'Half the inner linear coefficient, then square it. Add and subtract that square to preserve equality.', `(${ -2*h}/2)^2=${h*h}`, `f(x)=${a}(x^2${plus(-2*h,'x')}+${h*h}-${h*h})${plus(a*h*h+k)}`),
            step('Collect the constants', 'Recognize the perfect square and distribute the leading coefficient over the correction.', `f(x)=${a}${shift(h)}^2${plus(-a*h*h)}${plus(a*h*h+k)}`, `f(x)=${a}${shift(h)}^2${plus(k)}`)
        ], prompt: `Rewrite ${math(`f(x)=${a}x^2${plus(-2 * a * h, 'x')}${plus(a * h * h + k)}`)} as ${math('a(x-h)^2+k')}. Find h and k.`, fields: [field('h', h), field('k', k)], solution: `Factor out ${a} from the terms containing x, complete the square and adjust the constant: ${math(`${a}${shift(h)}^2${plus(k)}`)}.` };
});
add('quadratic', 'inequality', 'standard', 'Quadratic inequalities', 'quadratic-inequalities.html', 'Locate the roots, determine the sign between and outside them, and use open or closed endpoints according to the inequality.', () => {
    const a = int(-8, 0), b = int(1, 8), k = int(1, 5), strict = !!int(0, 1);
    return { steps: [
            step('Factor and locate zeros', 'The leading coefficient is positive, so the parabola opens upward.', `${k}${shift(a)}${shift(b)}=0`, `x=${a}`, `x=${b}`),
            step('Analyze the sign', 'Between the roots one factor is positive and the other negative; outside, the factors have the same sign.', `${a}<x<${b}`),
            step('Check the endpoints', strict ? 'The inequality is strict. At either root the product is zero, so both endpoints are excluded.' : 'The inequality allows equality. Both endpoints give zero and are included.', strict ? `${a}<x<${b}` : `${a}≤x≤${b}`)
        ], prompt: `Solve ${math(`${k}x^2${plus(-k * (a + b), 'x')}${plus(k * a * b)}`)} ${strict ? '<' : '≤'} 0. Give the interval endpoints and whether they are included.`, fields: [field('Left endpoint', a), field('Right endpoint', b), { label: 'Endpoints', answer: strict ? 'open' : 'closed', kind: 'choice', options: ['open', 'closed'] }], solution: `Factor as ${math(`${k}${shift(a)}${shift(b)}`)}. The upward-opening parabola is negative between the roots; ${strict ? 'exclude' : 'include'} both roots.` };
});
add('limits', 'cancel', 'foundation', 'Removable discontinuities', 'limits-3.html', 'Factor numerator and denominator. Cancel only on the punctured domain; the original function remains undefined at a cancelled denominator zero.', () => {
    const a = int(1, 8), b = nonzero();
    return { steps: [
            step('Check direct substitution', 'Both numerator and denominator vanish, so substitution alone cannot determine the limit.', `(${b}*${a}^2${plus(-b*a*a)})/(${a}-${a})=0/0`),
            step('Factor and cancel', 'Use the difference of squares. Cancellation is valid for x different from the limiting point.', `${b}(x-${a})(x+${a})/(x-${a})`, `${b}(x+${a})`),
            step('Evaluate the simplified limit', 'The simplified expression is continuous, so substitute the limiting value.', `${b}*(${a}+${a})=${2*a*b}`)
        ], prompt: `Evaluate ${math(`lim:${a}:(${b}x^2${plus(-b * a * a)})/(x-${a})`)}.`, fields: [field('Limit', 2 * a * b)], solution: `Factor the numerator into ${math(`${b}(x-${a})(x+${a})`)}. Away from ${a}, the expression equals ${math(`${b}(x+${a})`)}. Its limit is ${2 * a * b}.` };
});
add('limits', 'continuity', 'foundation', 'Continuity of a piecewise function', 'limits-2.html', 'At a joining point, the left limit, right limit and function value must be equal.', () => {
    const a = int(1, 6), m = nonzero(), c = nonzero(), b = a * a + c - m * a;
    return { steps: [
            step('Evaluate the left branch', 'The left-hand limit and the function value are given by the polynomial.', `${a}^2${plus(c)}=${a*a+c}`),
            step('Evaluate the right-hand limit', 'Approach the joining point using the linear branch.', `${m}*${a}+b=${m*a}+b`),
            step('Enforce continuity', 'The two limits must equal the function value. Isolate b.', `${a*a+c}=${m*a}+b`, `b=${a*a+c}-(${m*a})=${b}`)
        ], prompt: `A function equals ${math(`x^2${plus(c)}`)} for x ≤ ${a}, and ${math(`${m}x+b`)} for x > ${a}. Find b for continuity at x=${a}.`, fields: [field('b', b)], solution: `Equate the two values at x=${a}: ${math(`${a * a + c}=${m * a}+b`)}. Thus b=${b}.` };
});
add('limits', 'rationalize', 'standard', 'Rationalizing a radical', 'limits-3.html', 'Multiply by the conjugate, cancel the common factor away from the limiting point, then substitute.', () => {
    const n = int(2, 10), a = int(1, 5);
    return { steps: [
            step('Identify the indeterminate form', 'At x=0 the numerator and denominator both vanish.', `(sqrt(${n*n})-${n})/0=0/0`),
            step('Multiply by the conjugate', 'Multiply numerator and denominator by the same conjugate. The difference of squares simplifies the numerator.', `(${n*n}${plus(a,'x')}-${n*n})/(x(sqrt(${n*n}${plus(a,'x')})+${n}))`, `${a}/(sqrt(${n*n}${plus(a,'x')})+${n})`),
            step('Substitute after cancellation', 'The new denominator is nonzero at x=0.', `${a}/(${n}+${n})=${a}/${2*n}`)
        ], prompt: `Evaluate ${math(`lim:0:(sqrt(${n * n}${plus(a, 'x')})-${n})/x`)}.`, fields: [field('Limit', `${a}/${2 * n}`)], solution: `Multiply by the conjugate. The numerator becomes ${a}x. After cancellation the expression is ${math(`${a}/(sqrt(${n * n}${plus(a, 'x')})+${n})`)}. Substitute x=0.` };
});
add('limits', 'asymptotes', 'standard', 'Rational function and asymptotes', 'limits-4.html', 'A cancelled factor produces a hole; an uncancelled denominator zero may produce a vertical asymptote. Compare leading coefficients for the horizontal asymptote.', () => {
    const a = int(-7, -1), b = int(1, 7), m = int(1, 5), n = nonzero();
    return { steps: [
            step('Find excluded x-values', 'The original denominator is zero at both roots, even if one factor cancels.', `${shift(a)}${shift(b)}=0`, `x=${a}`, `x=${b}`),
            step('Simplify on the domain', 'Cancel the shared factor, then split the numerator into a multiple of the denominator plus a remainder.', `f(x)=(${m}x${plus(n-m*b)})/${shift(b)}`, `f(x)=${m}+(${n})/${shift(b)}`),
            step('Locate the hole', 'At the cancelled root the simplified expression has a finite limit, but the original function is undefined.', `y=${m}+(${n})/(${a-b})`),
            step('Locate the asymptotes', 'The remaining denominator vanishes at the vertical asymptote. As x tends to either infinity, the fractional term tends to zero.', `x=${b}`, `y=${m}`)
        ], prompt: `For ${math(`f(x)=(${shift(a)}(${m}x${plus(n - m * b)}))/(${shift(a)}${shift(b)})`)}, find the hole's x and y coordinates, the vertical asymptote x and the horizontal asymptote y.`, fields: [field('Hole x', a), field('Hole y', `${m}+(${n})/(${a - b})`), field('Vertical x', b), field('Horizontal y', m)], solution: `On its domain the function is ${math(`${m}+(${n})/${shift(b)}`)}. The cancelled zero at ${a} is a hole; the remaining denominator zero at ${b} is a vertical asymptote. The fraction tends to zero at infinity.`, diagram: { type: 'rational', a, b, m, n } };
});
add('derivative', 'power', 'foundation', 'Power rule', 'derivative-2.html', 'Differentiate each term using d(xⁿ)/dx=nxⁿ⁻¹. Constants have derivative zero.', () => {
    const a = nonzero(), b = nonzero(), c = nonzero(), n = int(3, 5);
    return { steps: [
            step('Differentiate the power term', 'Multiply by the exponent and reduce it by one.', `${a}*${n}x^${n-1}=${a*n}x^${n-1}`),
            step('Differentiate the other terms', `The derivative of ${b}x is ${b}; the derivative of the constant ${c} is zero.`),
            step('Combine the derivatives', 'Use linearity to add the individual derivatives.', `f'(x)=${a*n}x^${n-1}${plus(b)}`)
        ], prompt: `Find the derivative of ${math(`f(x)=${a}x^${n}${plus(b, 'x')}${plus(c)}`)}.`, fields: [field('Derivative', `${a * n}x^${n - 1}${plus(b)}`, 'expression')], solution: `Apply the power rule to the first term and differentiate the linear term; the constant disappears. ${math(`f'=${a * n}x^${n - 1}${plus(b)}`)}.` };
});
add('derivative', 'tangent', 'foundation', 'Tangent line', 'derivative-1.html', 'The tangent at x=a has slope f′(a) and passes through (a,f(a)). Use point-slope form.', () => {
    const a = nonzero(), b = nonzero(), c = int(1, 5), x = int(-3, 3), y = a * x * x + b * x + c, m = 2 * a * x + b;
    return { steps: [
            step('Find the point of tangency', 'Substitute the given x into the original function.', `f(${x})=${a}*(${x})^2+(${b})*(${x})${plus(c)}=${y}`),
            step('Find the tangent slope', 'Differentiate, then evaluate at the same x-coordinate.', `f'(x)=${2*a}x${plus(b)}`, `m=${2*a}*(${x})${plus(b)}=${m}`),
            step('Write the tangent equation', 'Use point-slope form and expand to read the y-intercept.', `y-(${y})=(${m})(x-(${x}))`, `y=${m}x${plus(y-m*x)}`, `b=${y-m*x}`)
        ], prompt: `For ${math(`f(x)=${a}x^2${plus(b, 'x')}${plus(c)}`)}, find the tangent slope and y-intercept at x=${x}.`, fields: [field('Slope', m), field('y-intercept', y - m * x)], solution: `${math(`f'(x)=${2 * a}x${plus(b)}`)}. At ${x} the slope is ${m} and the point has y=${y}. Use y=${m}(x−(${x}))+(${y}).` };
});
add('derivative', 'chain', 'standard', 'Chain rule', 'derivative-3.html', 'Differentiate the outer function and multiply by the derivative of its inner function.', () => {
    const a = nonzero(), b = nonzero(), n = int(2, 5);
    return { steps: [
            step('Identify the inner function', 'Write the expression as a power of an inner function u.', `u=${a}x${plus(b)}`, `f=u^${n}`),
            step('Differentiate both layers', 'Differentiate the outer power with respect to u, and the inner expression with respect to x.', `df/du=${n}u^${n-1}`, `du/dx=${a}`),
            step('Multiply and substitute', 'Use the chain rule and put the original inner expression back.', `f'(x)=${n}*(${a})*(${a}x${plus(b)})^${n-1}`, `f'(x)=${n*a}(${a}x${plus(b)})^${n-1}`)
        ], prompt: `Differentiate ${math(`f(x)=(${a}x${plus(b)})^${n}`)}.`, fields: [field('Derivative', `${n * a}(${a}x${plus(b)})^${n - 1}`, 'expression')], solution: `The outer derivative is ${n} times the inner expression to power ${n - 1}; the inner derivative is ${a}. Multiply them.` };
});
add('derivative', 'extrema', 'standard', 'Stationary points', 'derivative-4.html', 'Solve f′(x)=0, then check the sign change or use the second derivative test when applicable.', () => {
    const a = int(1, 5), b = int(-8, 8);
    return { steps: [
            step('Differentiate', 'Stationary points occur where the first derivative vanishes.', `f'(x)=3x^2-${3*a*a}`),
            step('Solve the stationary equation', 'Divide by 3 and take both square roots.', `x^2=${a*a}`, `x=${-a}`, `x=${a}`),
            step('Classify each point', 'The second derivative is negative at a local maximum and positive at a local minimum.', `f''(x)=6x`, `f''(${-a})=${-6*a}<0`, `f''(${a})=${6*a}>0`)
        ], prompt: `For ${math(`f(x)=x^3-${3 * a * a}x${plus(b)}`)}, find the x-coordinate of its local maximum and local minimum.`, fields: [field('Local maximum x', -a), field('Local minimum x', a)], solution: `${math(`f'(x)=3x^2-${3 * a * a}`)} vanishes at ±${a}. Since f″(x)=6x, the negative root is a local maximum and the positive root a local minimum.` };
});
add('integral', 'antiderivative', 'foundation', 'Antiderivatives', 'integral-1.html', 'Increase the exponent by one and divide by the new exponent (except exponent −1). Include an arbitrary constant for an indefinite integral.', () => {
    const a = nonzero(), b = nonzero(), n = int(2, 4);
    return { steps: [
            step('Integrate the power term', 'Increase its exponent by one and divide by the new exponent.', `${a*n}x^${n}/${n}=${a}x^${n}`),
            step('Integrate the constant', 'A constant integrates to a linear term. Include an arbitrary constant.', `F(x)=${a}x^${n}${plus(b,'x')}+C`),
            step('Apply the initial condition', 'Substitute zero and solve for C.', `F(0)=C=0`, `F(x)=${a}x^${n}${plus(b,'x')}`)
        ], prompt: `Find the antiderivative of ${math(`${a * n}x^${n - 1}${plus(b)}`)} satisfying F(0)=0.`, fields: [field('F(x)', `${a}x^${n}${plus(b, 'x')}`, 'expression')], solution: `Integrate the power term and the constant separately. F(0)=0 fixes the integration constant at zero. ${math(`${a}x^${n}${plus(b, 'x')}`)}.` };
});
add('integral', 'definite', 'foundation', 'Definite integrals', 'integral-3.html', 'Find an antiderivative F, then evaluate F(b)−F(a).', () => {
    const a = nonzero(), b = nonzero(), l = int(0, 3), r = l + int(1, 5);
    return { steps: [
            step('Find an antiderivative', 'Integrate both terms separately. The integration constant cancels when subtracting endpoint values.', `F(x)=${a}x^2${plus(b,'x')}`),
            step('Evaluate at both bounds', 'Keep the lower-bound value separate, including its sign.', `F(${r})=${a}*${r}^2+(${b})*${r}=${a*r*r+b*r}`, `F(${l})=${a}*${l}^2+(${b})*${l}=${a*l*l+b*l}`),
            step('Subtract the lower value', 'Apply the fundamental theorem of calculus. A definite integral may be negative.', `(${a*r*r+b*r})-(${a*l*l+b*l})=${a*(r*r-l*l)+b*(r-l)}`)
        ], prompt: `Evaluate ${math(`int:${l}:${r}:${2 * a}x${plus(b)}`)}.`, fields: [field('Integral', a * (r * r - l * l) + b * (r - l))], solution: `An antiderivative is ${math(`${a}x^2${plus(b, 'x')}`)}. Subtract its value at ${l} from its value at ${r}.` };
});
add('integral', 'substitution', 'standard', 'Integration by substitution', 'integral-4.html', 'Use u=g(x) when the integrand includes g′(x). Transform both bounds for a definite integral.', () => {
    const a = int(1, 4), b = int(1, 4), n = int(2, 4), r = int(1, 3);
    return { steps: [
            step('Choose the substitution', 'The derivative of the inner expression is the constant multiplying dx.', `u=${a}x+${b}`, `du=${a}dx`),
            step('Transform the bounds', 'Replace both x-bounds by their corresponding u-values.', `u(0)=${b}`, `u(${r})=${a*r+b}`),
            step('Integrate in the new variable', 'The transformed integrand is n times u to the power n−1, whose antiderivative is u to the power n.', `${n}u^${n-1}`, `F(u)=u^${n}`),
            step('Evaluate at the new bounds', 'Use the u-bounds, not the original x-bounds.', `${a*r+b}^${n}-${b}^${n}=${(a*r+b)**n-b**n}`)
        ], prompt: `Evaluate ${math(`int:0:${r}:${a * n}(${a}x+${b})^${n - 1}`)}.`, fields: [field('Integral', (a * r + b) ** n - b ** n)], solution: `Let u=${a}x+${b}, so du=${a}dx. The integral becomes the integral of ${n}u^${n - 1} between ${b} and ${a * r + b}. Evaluate u^${n} at the bounds.` };
});
add('integral', 'area', 'standard', 'Area between curves', 'integral-4.html', 'Find intersection points and integrate the upper curve minus the lower curve. Split the interval if their order changes.', () => {
    const a = int(2, 8), k = int(1, 6);
    return { steps: [
            step('Find the intersection points', 'Equate the two curves and factor the resulting equation.', `${a*k}x=${k}x^2`, `${k}x(x-${a})=0`, `x=0`, `x=${a}`),
            step('Set up the area integral', 'The line lies above the parabola between the intersection points. Subtract lower from upper.', `int:0:${a}:${a*k}x-${k}x^2`),
            step('Find an antiderivative', 'Integrate the difference term by term.', `F(x)=${a*k}x^2/2-${k}x^3/3`),
            step('Evaluate the enclosed area', 'The value at zero is zero. Evaluate at the upper endpoint and simplify.', `${a*k}*${a}^2/2-${k}*${a}^3/3=${k*a**3}/6`)
        ], prompt: `Find the area enclosed by ${math(`y=${a * k}x`)} and ${math(`y=${k}x^2`)}.`, fields: [field('Area', `${k * a ** 3}/6`)], solution: `The intersections are x=0 and x=${a}. The line is above the parabola between them. An antiderivative of the difference is ${math(`${a * k}x^2/2-${k}x^3/3`)}. Evaluate at the two intersections.`, diagram: { type: 'area', a, k } };
});
add('plane', 'exterior', 'foundation', 'Exterior angle theorem', 'plane-1.html', 'An exterior angle equals the sum of the two non-adjacent interior angles. Adjacent interior and exterior angles sum to 180°.', () => {
    const a = int(25, 65), b = int(35, 75), c = 180 - a - b;
    return { steps: [
            step('Use the triangle angle sum', 'The interior angles of a triangle add to 180 degrees.', `C=180-${a}-${b}=${c}`),
            step('Use the straight angle at C', 'The exterior angle and angle C form a linear pair.', `180-${c}=${a+b}`),
            step('Check with the exterior angle theorem', 'The exterior angle also equals the sum of the two remote interior angles.', `${a}+${b}=${a+b}`)
        ], prompt: `In triangle ABC, angle A is ${a}° and angle B is ${b}°. Side BC is extended beyond C. Find angle C and its exterior angle.`, fields: [field('Angle C (°)', c), field('Exterior angle (°)', a + b)], solution: `The interior angles sum to 180°, so C=180−${a}−${b}. Its exterior angle equals ${a}+${b}.`, diagram: { type: 'triangle', a, b } };
});
add('plane', 'similar', 'foundation', 'Similarity and area ratios', 'plane-3.html', 'Corresponding lengths scale by k; areas scale by k².', () => {
    const a = int(2, 5), b = a + int(1, 4), area = a * a * int(2, 7);
    return { steps: [
            step('Find the length scale', 'Divide the larger corresponding side by the smaller one.', `k=${b}/${a}`),
            step('Convert to an area scale', 'Area has two length dimensions, so square the length scale.', `k^2=(${b}/${a})^2=${b*b}/${a*a}`),
            step('Scale the known area', 'Multiply the smaller area by the area ratio.', `${area}*${b*b}/${a*a}=${area*b*b}/${a*a}`)
        ], prompt: `Two similar triangles have corresponding sides ${a} cm and ${b} cm. The smaller triangle has area ${area} cm². Find the larger area.`, fields: [field('Area (cm²)', `${area * b * b}/${a * a}`)], solution: `Multiply ${area} by the square of the length ratio ${math(`${b}/${a}`)}.` };
});
add('plane', 'tangents', 'standard', 'Tangent length', 'plane-5.html', 'The radius to a tangent point is perpendicular to the tangent. Use the right triangle with the circle centre and external point.', () => {
    const triples = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17], [7, 24, 25], [24, 7, 25]];
    const [p, q, t] = triples[int(0, triples.length - 1)], k = int(1, 5), r = p * k, d = t * k;
    return { steps: [
            step('Identify the right triangle', `OT is the radius (${r} cm), OP is the hypotenuse (${d} cm), and OT is perpendicular to PT.`),
            step('Apply Pythagoras', 'Subtract the square of the radius from the square of the hypotenuse.', `PT^2=${d}^2-${r}^2=${d*d-r*r}`),
            step('Take the positive square root', 'Length is nonnegative.', `PT=sqrt(${d*d-r*r})=${q*k}`)
        ], prompt: `A circle has radius ${r} cm. P is ${d} cm from its centre O. Find the length of tangent PT.`, fields: [field('PT (cm)', q * k)], solution: `OT is perpendicular to PT. ${math(`PT=sqrt(${d}^2-${r}^2)=${q * k}`)}.`, diagram: { type: 'tangent', r, d } };
});
add('plane', 'coordinate-area', 'standard', 'Coordinate area', 'plane-6.html', 'For a triangle, area equals half the absolute determinant of two side vectors from the same vertex.', () => {
    const x = int(-4, 4), y = int(-4, 4), a = int(2, 8), b = int(1, 5), c = int(2, 8);
    return { steps: [
            step('Find the horizontal base', 'A and B have the same y-coordinate. Subtract their x-coordinates.', `AB=(${x+a})-(${x})=${a}`),
            step('Find the perpendicular height', 'The altitude to the line AB is the vertical distance from C to that line.', `h=(${y+c})-(${y})=${c}`),
            step('Compute the area', 'Half the product of the base and perpendicular height gives the area.', `A=${a}*${c}/2=${a*c}/2`)
        ], prompt: `Find the area of triangle A(${x}, ${y}), B(${x + a}, ${y}), C(${x + b}, ${y + c}).`, fields: [field('Area', `${a * c}/2`)], solution: `AB is horizontal, so its length is ${a} and the perpendicular height is ${c}. Area is half their product.`, diagram: { type: 'coordinates', points: [[x, y], [x + a, y], [x + b, y + c]] } };
});
add('vectors', 'components', 'foundation', 'Vector components', 'vectors-1.html', 'Subtract initial coordinates from terminal coordinates to find displacement. Its length is the square root of the sum of squares.', () => {
    const a = [int(-4, 4), int(-4, 4)], u = [nonzero(), nonzero()], b = a.map((x, i) => x + u[i]);
    return { steps: [
            step('Subtract coordinates', 'Displacement goes from A to B. Subtract initial coordinates from terminal coordinates.', `(${b[0]})-(${a[0]})=${u[0]}`, `(${b[1]})-(${a[1]})=${u[1]}`, vec(u)),
            step('Square the components', 'The magnitude comes from the Pythagorean theorem.', `(${u[0]})^2+(${u[1]})^2=${dot(u,u)}`),
            step('Take the square root', 'Magnitude is a nonnegative scalar, not a vector.', `sqrt(${dot(u,u)})`)
        ], prompt: `Find displacement AB and its magnitude if A(${a.join(', ')}) and B(${b.join(', ')}).`, fields: [field('Vector AB', vec(u), 'vector'), field('Magnitude', `sqrt(${dot(u, u)})`)], solution: `Subtract A from B component by component: ${math(vec(u))}. The magnitude is ${math(`sqrt(${dot(u, u)})`)}.` };
});
add('vectors', 'dot', 'foundation', 'Dot product', 'vectors-3.html', 'The dot product is the sum of products of corresponding components; a zero dot product indicates perpendicular nonzero vectors.', () => {
    const a = [nonzero(), nonzero(), nonzero()], b = [nonzero(), nonzero(), nonzero()];
    return { steps: [
            step('Pair the components', 'Multiply each component of the first vector by the corresponding component of the second.', ...a.map((x,i)=>`(${x})*(${b[i]})=${x*b[i]}`)),
            step('Add the products', 'A dot product is a scalar, so add the three signed products.', `${a.map((x,i)=>`(${x*b[i]})`).join('+')}=${dot(a,b)}`)
        ], prompt: `Compute the dot product of u=${math(vec(a))} and v=${math(vec(b))}.`, fields: [field('u · v', dot(a, b))], solution: `Multiply corresponding components and add: ${a.map((x, i) => `(${x})·(${b[i]})`).join(' + ')}.` };
});
add('vectors', 'cross', 'standard', 'Cross product', 'vectors-5.html', 'For u×v, the components are (u₂v₃−u₃v₂, u₃v₁−u₁v₃, u₁v₂−u₂v₁). The result is normal to both vectors.', () => {
    const a = [nonzero(), nonzero(), 0], b = [0, nonzero(), nonzero()], c = cross(a, b);
    return { steps: [
            step('Compute the first component', 'Use the y and z components, in that order.', `(${a[1]})*(${b[2]})-(${a[2]})*(${b[1]})=${c[0]}`),
            step('Compute the second component', 'Use the z and x components; reversing this order would change the sign.', `(${a[2]})*(${b[0]})-(${a[0]})*(${b[2]})=${c[1]}`),
            step('Compute the third component', 'Use the x and y components.', `(${a[0]})*(${b[1]})-(${a[1]})*(${b[0]})=${c[2]}`),
            step('Assemble and check the vector', 'The cross product is perpendicular to both original vectors; its dot product with each is zero.', vec(c), `${dot(c,a)}=0`, `${dot(c,b)}=0`)
        ], prompt: `Compute u × v for u=${math(vec(a))} and v=${math(vec(b))}.`, fields: [field('u × v', vec(c), 'vector')], solution: `Compute the three signed 2×2 determinants. The result is ${math(vec(c))}; its dot product with either input vector is zero.` };
});
add('vectors', 'triple', 'standard', 'Scalar triple product', 'vectors-6.html', 'The volume of a parallelepiped is |(u×v)·w|. The sign of the determinant encodes orientation, not negative volume.', () => {
    const a = [int(2, 6), 0, 0], b = [nonzero(), int(2, 6), 0], c = [nonzero(), nonzero(), nonzero()];
    return { steps: [
            step('Compute a normal to the base', 'The first two vectors lie in the xy-plane. Their cross product has only a z-component.', `(${a[0]})*(${b[1]})-(${a[1]})*(${b[0]})=${cross(a,b)[2]}`, vec(cross(a,b))),
            step('Take the scalar triple product', 'Dot the base cross product with the third edge vector.', `${cross(a,b)[2]}*(${c[2]})=${dot(cross(a,b),c)}`),
            step('Take the absolute value', 'A negative determinant indicates orientation, not negative volume.', `abs(${dot(cross(a,b),c)})=${Math.abs(dot(cross(a,b),c))}`)
        ], prompt: `Find the volume of the parallelepiped with edge vectors ${math(vec(a))}, ${math(vec(b))}, ${math(vec(c))}.`, fields: [field('Volume', Math.abs(dot(cross(a, b), c)))], solution: `The base cross product is ${math(vec(cross(a, b)))}. Take its dot product with the third vector and then the absolute value.` };
});
add('stereo', 'diagonal', 'foundation', 'Space diagonal', 'stereometry.html?lesson=3', 'In a cuboid, the space diagonal is the square root of the sum of the squares of three perpendicular edge lengths.', () => {
    const a = int(2, 8), b = int(2, 8), c = int(2, 8);
    return { steps: [
            step('Find the base diagonal', 'Apply Pythagoras to the rectangular base.', `p^2=${a}^2+${b}^2=${a*a+b*b}`),
            step('Use the vertical right triangle', 'The base diagonal and the height are perpendicular legs.', `d^2=${a*a+b*b}+${c}^2=${a*a+b*b+c*c}`),
            step('Find the length', 'Take the positive square root.', `d=sqrt(${a*a+b*b+c*c})`)
        ], prompt: `A cuboid has edge lengths ${a}, ${b} and ${c} cm. Find the space diagonal.`, fields: [field('Diagonal (cm)', `sqrt(${a * a + b * b + c * c})`)], solution: `Apply Pythagoras in the base and again in the vertical diagonal plane: ${math(`sqrt(${a}^2+${b}^2+${c}^2)`)}.`, diagram: { type: 'cuboid', a, b, c } };
});
add('stereo', 'prism', 'foundation', 'Prism volume', 'stereometry.html?lesson=5', 'Volume of a prism equals base area times perpendicular height.', () => {
    const a = int(2, 8), b = int(2, 8), h = int(3, 10);
    return { steps: [
            step('Find the triangular base area', 'The given legs are perpendicular, so the triangle area is half their product.', `A=${a}*${b}/2=${a*b}/2`),
            step('Multiply by prism length', 'The same triangular cross-section extends along the whole prism.', `V=(${a*b}/2)*${h}=${a*b*h}/2`)
        ], prompt: `A right triangular prism has a right-triangle base with legs ${a} and ${b} cm and length ${h} cm. Find its volume.`, fields: [field('Volume (cm³)', `${a * b * h}/2`)], solution: `The triangular base has area ${math(`${a}*${b}/2`)}. Multiply by the prism length ${h}.` };
});
add('stereo', 'pyramid', 'standard', 'Pyramid and similar sections', 'stereometry.html?lesson=4', 'A plane parallel to a pyramid base cuts a similar pyramid; volume ratios are cubes of corresponding length ratios.', () => {
    const a = int(2, 6), h = int(3, 9) * 2, base = a * a * 4;
    return { steps: [
            step('Compute the original pyramid volume', 'Square the base side and multiply by one third of the height.', `A=${2*a}^2=${base}`, `V=${base}*${h}/3`),
            step('Use similarity', 'Half the linear dimensions gives one eighth of the volume.', `(1/2)^3=1/8`, `Vₛ=${base*h}/24`),
            step('Subtract the smaller pyramid', 'The remaining frustum is seven eighths of the original volume.', `Vf=${base*h}/3-${base*h}/24=${7*base*h}/24`)
        ], prompt: `A square pyramid has base side ${2 * a} cm and height ${h} cm. A plane halfway from apex to base is parallel to the base. Find the volume of the smaller pyramid and the remaining frustum.`, fields: [field('Small volume', `${base * h}/24`), field('Frustum volume', `${7 * base * h}/24`)], solution: `The small pyramid is scaled by 1/2, so its volume is 1/8 of the original ${math(`${base}*${h}/3`)}. The rest is 7/8.` };
});
add('stereo', 'angle', 'standard', 'Line and plane angle', 'stereometry.html?lesson=3', 'The angle between a line and a plane is the angle with its orthogonal projection. Its tangent is perpendicular rise divided by projected length.', () => {
    const a = int(2, 8), b = int(2, 8), c = int(2, 8);
    return { steps: [
            step('Find the projection onto the base', 'The orthogonal projection of the space diagonal is a base diagonal.', `p=sqrt(${a}^2+${b}^2)=sqrt(${a*a+b*b})`),
            step('Identify the opposite side', `The perpendicular height is ${c}. The angle is measured from the projection, not from the vertical edge.`),
            step('Compute the tangent', 'Divide the opposite leg by the adjacent leg.', `${c}/sqrt(${a*a+b*b})`)
        ], prompt: `A cuboid has base edges ${a}, ${b} and height ${c}. Find tan θ, where θ is the angle between a space diagonal and the base plane.`, fields: [field('tan θ', `${c}/sqrt(${a * a + b * b})`)], solution: `The projection is the base diagonal ${math(`sqrt(${a}^2+${b}^2)`)}. The perpendicular rise is ${c}. Divide rise by projection.`, diagram: { type: 'cuboid', a, b, c } };
});
add('curved', 'cylinder', 'foundation', 'Cylinder geometry', 'curved-1.html', 'Cylinder volume is πr²h; lateral area is 2πrh and two bases add 2πr².', () => {
    const r = int(2, 7), h = int(3, 10);
    return { steps: [
            step('Calculate the base area', 'A circular base has area pi times radius squared.', `A=pi*${r}^2=${r*r}*pi`),
            step('Calculate the volume', 'Multiply the base area by height.', `V=${r*r}*pi*${h}=${r*r*h}*pi`),
            step('Calculate lateral and total surface area', 'Unroll the curved surface into a rectangle. Add both circular bases.', `Sl=2*pi*${r}*${h}=${2*r*h}*pi`, `S=${2*r*h}*pi+${2*r*r}*pi=${2*r*(r+h)}*pi`)
        ], prompt: `A closed cylinder has radius ${r} cm and height ${h} cm. Find its volume and total surface area. Give exact answers in terms of π.`, fields: [field('Volume (cm³)', `${r * r * h}*pi`, 'exact'), field('Surface area (cm²)', `${2 * r * (r + h)}*pi`, 'exact')], solution: `Use V=πr²h and S=2πr(r+h). Substitute r=${r}, h=${h}.`, diagram: { type: 'cylinder', r, h } };
});
add('curved', 'sphere', 'foundation', 'Sphere section', 'curved-3.html', 'For a plane at distance d from the sphere centre, the section radius is √(R²−d²). The section area is π times its radius squared.', () => {
    const r = int(4, 10), d = int(1, r - 1);
    return { steps: [
            step('Identify the right triangle', `The sphere radius ${r} is the hypotenuse; the distance ${d} from the centre to the plane is a perpendicular leg.`),
            step('Find the section radius', 'Apply Pythagoras to the right triangle.', `s^2=${r}^2-${d}^2=${r*r-d*d}`, `s=sqrt(${r*r-d*d})`),
            step('Find the circular section area', 'Multiply the square of the section radius by pi.', `A=pi*${r*r-d*d}=${r*r-d*d}*pi`)
        ], prompt: `A sphere has radius ${r} cm. A plane is ${d} cm from the centre. Find the radius and exact area of the circular section.`, fields: [field('Section radius', `sqrt(${r * r - d * d})`), field('Section area', `${r * r - d * d}*pi`, 'exact')], solution: `The sphere radius, distance to plane and section radius form a right triangle. Apply Pythagoras, then the circle area formula.` };
});
add('curved', 'cone', 'standard', 'Cone development', 'curved-2.html', 'The sector radius is the slant height l. Its arc must have length 2πr, so its central angle is 360r/l degrees.', () => {
    const triples = [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17], [7, 24, 25], [24, 7, 25]];
    const [p, q, t] = triples[int(0, triples.length - 1)], k = int(1, 5), r = p * k, h = q * k, l = t * k;
    return { steps: [
            step('Find the slant height', 'The radius and vertical height form the legs of a right triangle.', `l=sqrt(${r}^2+${h}^2)=sqrt(${r*r+h*h})=${l}`),
            step('Match the arc to the base circumference', 'The unfolded sector has radius l. Its arc length equals the circumference of the cone base.', `2*pi*${l}*(θ/360)=2*pi*${r}`, `θ=${360*r}/${l}`),
            step('Find lateral area', 'The sector occupies the same fraction of a disk of radius l. Equivalently, use pi times r times l.', `A=pi*${r}*${l}=${r*l}*pi`)
        ], prompt: `A cone has radius ${r} cm and height ${h} cm. Find its slant height, the angle of its unfolded lateral sector, and its exact lateral area.`, fields: [field('Slant height', l), field('Sector angle (°)', `${360 * r}/${l}`), field('Lateral area', `${r * l}*pi`, 'exact')], solution: `Pythagoras gives l=${l}. Equate sector arc length to base circumference: θ=360·r/l degrees. The lateral area is πrl.`, diagram: { type: 'cone', r, h } };
});
add('curved', 'tank', 'standard', 'Composite curved solids', 'curved-4.html', 'A cylinder with two hemispherical ends has the volume of a cylinder plus a sphere. Do not count shared circular faces as external area.', () => {
    const r = int(2, 5), h = int(4, 12);
    return { steps: [
            step('Add the component volumes', 'Two hemispheres together form a sphere; add its volume to the cylinder volume.', `Vc=${r*r*h}*pi`, `Vₛ=(${4*r**3}/3)*pi`, `V=(${3*r*r*h+4*r**3}/3)*pi`),
            step('Identify exterior surfaces', 'The shared disks lie inside the tank and are not part of its exterior. Only the curved cylinder and sphere surfaces count.', `Sc=${2*r*h}*pi`, `Ss=${4*r*r}*pi`),
            step('Add exterior areas', 'Combine the two exact multiples of pi.', `S=${2*r*h+4*r*r}*pi`)
        ], prompt: `A closed tank consists of a cylinder of radius ${r} cm and length ${h} cm with two hemispherical ends. Find its exact volume and exterior area.`, fields: [field('Volume', `(${3 * r * r * h + 4 * r ** 3}/3)*pi`, 'exact'), field('Exterior area', `${2 * r * h + 4 * r * r}*pi`, 'exact')], solution: `Add cylinder volume and sphere volume: πr²h+4πr³/3. Exterior area is 2πrh+4πr²; omit the shared disks.` };
});
function normalize(value) {
    return String(value ?? '').trim().replace(/−/g, '-').replace(/×|·/g, '*').replace(/π/g, 'pi').replace(/√\(/g, 'sqrt(');
}
function numeric(s) {
    try {
        E.parse(normalize(s), []);
        return E.compile(normalize(s))(0);
    }
    catch {
        return NaN;
    }
}
function checkField(spec, answer) {
    if (typeof answer !== 'string' || !answer.trim() || answer.length > 140)
        return false;
    const value = normalize(answer), expected = normalize(spec.answer);
    if (spec.kind === 'choice')
        return value === expected;
    if (spec.kind === 'vector') {
        const form = s => s.startsWith('(') && s.endsWith(')') ? '⟨' + s.slice(1, -1) + '⟩' : s;
        return S.equivalent(form(value), form(expected));
    }
    if (spec.kind === 'expression') {
        try {
            E.parse(value, ['x']);
            return S.equivalent(value, expected, true);
        }
        catch {
            return false;
        }
    }
    if (spec.kind === 'exact')
        return S.constantEquivalent(value, expected);
    const x = numeric(value), y = numeric(expected);
    return Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= 1e-7 * Math.max(1, Math.abs(y));
}
function generate({ subjects, difficulty, count, skills, exclude = [] }) {
    const pool = templates.filter(t => subjects.includes(t.topic) && (difficulty === 'mixed' || t.level === difficulty) && (!skills || skills.includes(t.id)));
    if (!pool.length)
        throw Error('No templates match this selection.');
    const chosen = [], seen = new Set(exclude);
    // Distribute across selected topics before repeating any skill.
    const groupKey = t => skills ? t.id : t.topic;
    const groups = [...new Set(pool.map(groupKey))];
    const uses = new Map();
    for (let i = 0; i < count; i++) {
        const group = groups[i % groups.length];
        const candidates = pool.filter(t => groupKey(t) === group).sort((a, b) => (uses.get(a.id) || 0) - (uses.get(b.id) || 0));
        const low = uses.get(candidates[0].id) || 0;
        const tied = candidates.filter(t => (uses.get(t.id) || 0) === low);
        let result, t;
        for (let j = 0; j < 150; j++) {
            t = tied[int(0, tied.length - 1)];
            result = t.build();
            if (!seen.has(result.prompt))
                break;
            result = null;
        }
        if (!result)
            throw Error('Not enough distinct questions. Choose more topics.');
        uses.set(t.id, (uses.get(t.id) || 0) + 1);
        seen.add(result.prompt);
        chosen.push({ ...result, id: `q${i + 1}`, topic: t.topic, skill: t.id, title: t.title, level: t.level, lesson: t.lesson });
    }
    return chosen;
}
function grade(questions, answers) {
    const skills = {}, topicScores = {};
    let correct = 0, answered = 0;
    const results = questions.map(q => {
        const given = answers[q.id] || [];
        const fields = q.fields.map((f, i) => ({ correct: checkField(f, given[i]), answer: f.answer, given: given[i] || '' }));
        const ok = fields.every(f => f.correct);
        const complete = q.fields.every((_, i) => typeof given[i] === 'string' && given[i].trim());
        correct += Number(ok);
        answered += Number(complete);
        for (const [map, key, label] of [[skills, q.skill, q.title], [topicScores, q.topic, topics[q.topic]]]) {
            const row = map[key] || { id: key, label, correct: 0, total: 0, lesson: q.lesson, topic: q.topic };
            row.total++;
            row.correct += Number(ok);
            map[key] = row;
        }
        return { id: q.id, correct: ok, fields };
    });
    return { correct, answered, total: questions.length, results, skills: Object.values(skills), topics: Object.values(topicScores) };
}
function handbook() {
    return templates.map(t => {
        const example = t.build();
        return { id: t.id, topic: t.topic, title: t.title, rule: t.rule, lesson: t.lesson, example: { prompt: example.prompt, solution: example.solution, answers: example.fields.map(f => ({ label: f.label, answer: f.answer })) } };
    });
}
module.exports = { topics, templates, generate, grade, checkField, handbook };
