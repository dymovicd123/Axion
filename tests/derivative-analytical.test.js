const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Course = require('../course-bank');
const { rationalEquivalent } = require('../course-notebook');

test('rational derivatives are compared algebraically and reject incorrect signs or division by zero', () => {
    assert.equal(rationalEquivalent('1-2/(x-1)^2', '(x^2-2x-1)/(x-1)^2'), true);
    assert.equal(rationalEquivalent('-6x^(-3)', '-6/x^3'), true);
    assert.equal(rationalEquivalent('1+2/(x-1)^2', '(x^2-2x-1)/(x-1)^2'), false);
    assert.equal(rationalEquivalent('0/(x-x)', '0'), false);
    assert.equal(Course.checkPractice('quotient-formula', { derivative: '1-2/(x-1)^2', slope: -1, excluded: 1 }, 'derivative-3').correct, true);
    assert.equal(Course.checkPractice('quotient-formula', { derivative: '1-2/(x-1)^2', slope: -1, excluded: 0 }, 'derivative-3').correct, false);
});
test('differential lessons use standard study pages and optional motion is not graded', () => {
    for (const id of ['1', '2', '3', '4', 'final']) {
        const html = fs.readFileSync(path.join(__dirname, '../public', `derivative-${id}.html`), 'utf8');
        assert.doesNotMatch(html, /data-inquiry=|data-core-activity=/);
        assert.match(html, /assets\/notebook-notation.js/);
        assert.match(html, /assets\/limits-study.js/);
        assert.match(html, /data-notation=/);
    }
    const motion = fs.readFileSync(path.join(__dirname, '../public/derivative-motion-study.html'), 'utf8');
    assert.match(motion, /data-supplement="true"/);
    assert.match(motion, /not an assessed part/);
});
