const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const Course = require('../course-bank');
const publicDir = path.join(__dirname, '../public');

test('integral analytical pages expose each problem and valid review section', () => {
    const sandbox = {window: {}};
    vm.runInNewContext(fs.readFileSync(path.join(publicDir, 'assets/course-calculus-meta.js'), 'utf8'), sandbox);
    const all = sandbox.window.IntegralLessons;
    for (const meta of all) {
        const html = fs.readFileSync(path.join(publicDir, meta.url), 'utf8');
        assert.doesNotMatch(html, /data-core-activity=|assets\/course-calculus-ui\.js/);
        assert.match(html, /assets\/limits-study\.js/);
        assert.match(html, /assets\/notebook-notation\.js/);
        for (const kind of ['sections', 'assessment']) {
            const bank = Course.getLesson(meta.id)[kind === 'sections' ? 'practice' : kind];
            assert.equal(Object.keys(meta[kind]).length, Object.keys(bank).length);
            for (const [key, [, anchor, source]] of Object.entries(meta[kind])) {
                const field = kind === 'sections' ? 'exercise' : 'assessment';
                assert.ok(html.includes(`data-${field}="${key}"`));
                const target = source ? all.find(x => x.id === source) : meta;
                const review = fs.readFileSync(path.join(publicDir, target.url), 'utf8');
                assert.ok(review.includes(`id="${anchor}"`), `${meta.id}: missing ${anchor}`);
            }
        }
    }
});
test('integral problem choices use signed area and exact algebraic primitives', () => {
    assert.equal(Course.checkPractice('geometric', {positive: 8, negative: 2, integral: 6}, 'integral-2').correct, true);
    assert.equal(Course.checkPractice('geometric', {positive: 8, negative: 2, integral: 10}, 'integral-2').correct, false);
    assert.equal(Course.checkPractice('negative-power', {expression:'(3x^2-3)/x^2'}, 'integral-1').correct, true);
    assert.equal(Course.checkPractice('negative-power', {expression:'-3/x^2'}, 'integral-1').correct, false);
    assert.equal(Course.checkPractice('rectangles', {left:1,right:5,n:'16/2'}, 'integral-2').correct, true);
});
