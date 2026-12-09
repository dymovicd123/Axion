const test = require('node:test');
const assert = require('node:assert/strict');
const N = require('../public/assets/notebook-notation');
const W = require('../public/assets/workshop-math');
const Course = require('../course-bank');
const Algebra = require('../course-algebra');
const fs = require('node:fs');
const path = require('node:path');
const walk = (n, kind) => (n.kind === kind ? 1 : 0) + (n.children || []).reduce((a, child) => a + walk(child, kind), 0);

test('notebook displays fractions, radicals and superscripts including empty math templates', () => {
    const expression = N.describe('f(x)=√(x²+1)/2');
    assert.equal(expression.incomplete, false);
    for (const kind of ['mfrac', 'msqrt', 'msup']) assert.equal(walk(expression.tree, kind), 1);
    for (const [value, kind] of [['()/()', 'mfrac'], ['x^()', 'msup'], ['√()', 'msqrt']]) {
        const result = N.describe(value);
        assert.equal(result.incomplete, true);
        assert.equal(walk(result.tree, kind), 1);
    }
    const malformed = N.describe('(^())/()sqrt(≤)');
    assert.equal(malformed.incomplete, true);
    assert.equal(walk(malformed.tree, 'msqrt'), 1);
    assert.equal(walk(malformed.tree, 'mfrac'), 1);
    assert.equal(N.describe('x<=√(2)').incomplete, false);
    assert.equal(N.readable('sqrt(9)+pi<=infinity'), '√(9)+π≤∞');
    assert.equal(require('../expression').compile(N.normalize('√(9)+1/2'))(0), 3.5);
    assert.ok(W.same(W.coefficients(N.normalize('(x−3)²')), W.coefficients('(x-3)^2')));
});

test('all typeset lesson-two formulas parse without falling back to incomplete notation', () => {
    const html = fs.readFileSync(path.join(__dirname, '../public/completing-square.html'), 'utf8');
    const expressions = Array.from(html.matchAll(/data-notation="([^"]+)"/g), m => m[1]);
    assert.ok(expressions.length >= 20);
    for (const s of expressions) assert.equal(N.describe(s).incomplete, false, s);
});

test('completed-square repair requires an equivalent square and the original signed error', () => {
    const check = (expression, difference = -18) => Course.checkPractice('repair', { expression, difference }, 'quadratic-2');
    assert.equal(check('-2(x-3)^2+5').correct, true);
    assert.equal(check('5-2(3-x)²').correct, true);
    assert.equal(check('-2x²+12x-13').fields.expression, false);
    assert.equal(check('-2(x-3)^2-13').fields.expression, false);
    assert.equal(check('-2(x-3)^2+5', 18).fields.difference, false);
    assert.equal(check('-2(x-3)^2+5+(x-x)/(x-x)').fields.expression, false);
    assert.equal(Algebra.constant('√(9)'), 3);
});
