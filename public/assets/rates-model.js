(function (root, factory) {
    const model = factory(typeof module === 'object' && module.exports ? require('./workshop-math') : root.WorkshopMath);
    if (typeof module === 'object' && module.exports)
        module.exports = model;
    else
        root.RatesModel = model;
})(globalThis, function (Maths) {
    'use strict';
    const cubic = x => x ** 3;
    const cubicRate = x => 3 * x ** 2;
    const position = x => 2 * x ** 3 - 3 * x ** 2 + 4;
    const velocity = x => 6 * x ** 2 - 6 * x;
    const acceleration = x => 12 * x - 6;
    function polynomial(value) {
        if (typeof value !== 'string' || value.length > 100 || !value.trim())
            return null;
        try {
            return Maths.coefficients(value.replace(/²/g, '^2').replace(/³/g, '^3').replace(/⁴/g, '^4'));
        }
        catch {
            return null;
        }
    }
    function equivalent(value, expected) {
        const a = polynomial(value), b = polynomial(expected);
        return Boolean(a && b && Maths.same(a, b));
    }
    function number(value, expected) { return equivalent(String(value ?? ''), String(expected)); }
    function grade(id, a) {
        const fields = {};
        let feedback = '', hint = '';
        if (id === 'power') {
            fields.derivative = equivalent(a.derivative, '3x^2');
            feedback = 'The slope rule is 3x². Its values are nonnegative on both sides of zero, even though the position is negative before zero.';
            hint = equivalent(a.derivative, '3x^3') ? 'You kept the original power. The limiting change contains one fewer factor of x.' : equivalent(a.derivative, 'x^2') ? 'The exponent decreased correctly. Count the three identical contributions from the expansion of (x+h)³.' : 'Compare slopes at two different nonzero inputs. The cube’s slope has the same sign at x and −x. Expand the cube to see the multiplier.';
        }
        else if (id === 'sum') {
            fields.derivative = equivalent(a.derivative, '6x^2-6x');
            fields.slope = number(a.slope, -1.5);
            fields.offset = a.offset === 'same';
            feedback = 'v(x)=6x²−6x and v(0.5)=−1.5 m/s. Shifting every position by 2 m changes neither displacement over a time interval nor velocity.';
            hint = [!fields.derivative && (equivalent(a.derivative, '6x^2-6x+4') ? 'The constant 4 describes an initial position, not a change in position.' : 'Treat 2x³, −3x² and 4 separately. Keep each signed coefficient.'), !fields.slope && 'For the reading, substitute 0.5 into the velocity rule, not the position.', !fields.offset && 'Both endpoint positions increase by 2 m. What happens to their difference?'].filter(Boolean).join(' ');
        }
        else if (id === 'motion') {
            fields.acceleration = equivalent(a.acceleration, '12x-6');
            fields.value = number(a.value, 3);
            fields.behaviour = a.behaviour === 'backward-slowing';
            feedback = 'At 0.75 s, v=−1.125 m/s and a=+3 m/s². The cart still moves backwards, but its velocity is rising towards zero, so its speed is decreasing.';
            hint = [!fields.acceleration && 'Differentiate v(x)=6x²−6x one more time; do not square it.', !fields.value && 'Evaluate the acceleration rule at x=0.75.', !fields.behaviour && 'The sign of velocity gives direction. When velocity is negative but acceleration is positive, the magnitude of velocity is getting smaller.'].filter(Boolean).join(' ');
        }
        else if (id === 'transfer-acceleration') {
            fields.answer = equivalent(a.answer, '12x^2-12x');
            fields.reason = a.reason === 'not-enough';
            feedback = 's″(x)=12x²−12x. An acceleration sign alone does not tell you whether speed is increasing: you also need the velocity sign.';
            hint = [!fields.answer && 'Apply the power rule first to position, then to velocity.', !fields.reason && 'Positive acceleration means increasing signed velocity. A negative velocity can increase towards zero.'].filter(Boolean).join(' ');
        }
        else
            throw Error('Unknown rates investigation.');
        const correct = Object.values(fields).every(Boolean);
        return { correct, fields, feedback: correct ? feedback : hint, diagnostic: correct ? null : hint, hint: correct ? null : hint };
    }
    return { cubic, cubicRate, position, velocity, acceleration, polynomial, equivalent, grade };
});
