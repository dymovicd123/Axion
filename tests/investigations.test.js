const test = require('node:test');
const assert = require('node:assert/strict');
const Course = require('../course-bank');
const Motion = require('../public/assets/motion-math');
const Rates = require('../public/assets/rates-model');
const practice = (lesson, id, answer, format) => Course.checkPractice(id, { ...answer, format }, lesson);
test('missing velocity: endpoint ambiguity, two-sided slopes and forecast tolerance', () => {
    const camera = { claim: 'average', frame: 2, trace: 'B' };
    const check = (id, answer) => practice('derivative-1', id, answer, 'investigation');
    assert.equal(check('average', camera).correct, true);
    assert.equal(check('average', { ...camera, frame: 4 }).correct, false);
    assert.equal(check('average', { ...camera, claim: 'instant' }).correct, false);
    assert.equal(check('secant', { offsets: [-.1, .1], slope: 6 }).correct, true);
    assert.equal(check('secant', { offsets: [.1], slope: 6 }).correct, false);
    assert.equal(check('secant', { offsets: [-.1, .1], slope: 5.9 }).correct, false);
    assert.equal(Motion.sample(0).rate, null);
    assert.equal(Motion.forecast(.25).error, .0625);
    assert.equal(check('predict', { horizon: .25, trials: [.25, .5] }).correct, true);
    assert.equal(check('predict', { horizon: .25, trials: [.25] }).correct, false);
    assert.equal(check('predict', { horizon: .5, trials: [.25, .5] }).correct, false);
});
test('missing velocity: transfer checks direction and certainty', () => {
    const f = 'investigation', answers = { rate: { format: f, value: 'mean' }, corner: { format: f, value: 'undefined', reason: 'opposite' }, slope: { format: f, estimate: 59.5, certainty: 'estimate' } };
    assert.equal(Course.checkAssessment(answers, 'derivative-1').passed, true);
    assert.equal(Course.checkAssessment({ ...answers, slope: { ...answers.slope, certainty: 'exact' } }, 'derivative-1').passed, false);
});
test('rates investigation: derivative rules accept equivalent polynomials and reject constant and sign mistakes', () => {
    const check = (id, answer) => practice('derivative-2', id, answer, 'rates-investigation');
    assert.equal(check('power', { derivative: 'x^2+x^2+x^2' }).correct, true);
    assert.equal(check('power', { derivative: '3x^3' }).correct, false);
    const sum = { derivative: '6x(x-1)', slope: '-3/2', offset: 'same' };
    assert.equal(check('sum', sum).correct, true);
    assert.equal(check('sum', { ...sum, derivative: '6x^2-6x+4' }).correct, false);
    assert.equal(check('sum', { ...sum, offset: 'higher' }).correct, false);
    const motion = { acceleration: '6(2x-1)', value: '3', behaviour: 'backward-slowing' };
    assert.equal(check('motion', motion).correct, true);
    assert.equal(check('motion', { ...motion, behaviour: 'backward-speeding' }).correct, false);
    assert.equal(check('motion', { ...motion, value: '-3' }).correct, false);
    assert.equal(Rates.velocity(.75), -1.125);
    assert.equal(Rates.acceleration(.75), 3);
});
test('rates transfer checks second derivative and rejects acceleration-only conclusion', () => {
    const answers = { differentiate: { expression: '14x-8x^3' }, value: { height: 0, slope: 8 }, acceleration: { format: 'rates-investigation', answer: '12x(x-1)', reason: 'not-enough' } };
    assert.equal(Course.checkAssessment(answers, 'derivative-2').passed, true);
    assert.equal(Course.checkAssessment({ ...answers, acceleration: { ...answers.acceleration, reason: 'enough' } }, 'derivative-2').passed, false);
});
