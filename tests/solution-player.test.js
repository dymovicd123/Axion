const test = require('node:test');
const assert = require('node:assert/strict');
const Bank = require('../exam-bank');
const E = require('../expression');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createExamStore } = require('../exam-store');
const { createAuth } = require('../auth');
const { open, paths } = require('../database');

test('Every generated skill has concrete steps and correct numeric equalities', () => {
    let checked = 0;
    for (const t of Bank.templates) {
        for (let i = 0; i < 100; i++) {
            const q = t.build();
            assert.ok(q.steps.length >= 2, t.id);
            assert.ok(q.steps.every(s => s.title && s.explanation && Array.isArray(s.formulas)), t.id);
            assert.ok(q.steps.some(s => s.formulas.length), t.id);
            assert.equal(new Set(q.steps.map(s => s.title)).size, q.steps.length, t.id);
            for (const step of q.steps) {
                for (const formula of step.formulas) {
                    assert.equal(typeof formula, 'string');
                    assert.doesNotMatch(formula, /undefined|NaN|Infinity/);
                    if (!formula.includes('=')) continue;
                    // Independently evaluate constant equality chains, skipping symbolic or undefined expressions.
                    let values;
                    try {
                        values = formula.split('=').map(s => {
                            E.parse(s, []);
                            return E.compile(s)(0);
                        });
                    } catch { continue; }
                    if (!values.every(Number.isFinite)) continue;
                    checked++;
                    for (const v of values) assert.ok(Math.abs(v - values[0]) < 1e-8 * Math.max(1, Math.abs(v)), `${t.id}: ${formula}`);
                }
            }
        }
    }
    assert.ok(checked > 1000);
});

test('Old sessions remain readable and new session steps remain private until submission', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'axion-solution-'));
    const file = path.join(dir, 'db.sqlite');
    try {
        const a = await createAuth(file).register({ username: 'player_test', displayName: 'Player', password: 'password-123' }, '');
        const store = createExamStore(file, a.user.profileId);
        const session = store.create({ mode: 'worksheet', subjects: ['quadratic'], difficulty: 'mixed', count: 10 });
        assert.ok(session.questions.every(q => !Object.hasOwn(q, 'steps')));
        assert.ok(store.get(session.id).questions.every(q => !Object.hasOwn(q, 'steps')));
        const db = open(paths(file).database);
        const saved = JSON.parse(db.prepare('SELECT payload FROM exam_sessions WHERE id=?').get(session.id).payload);
        delete saved.questions[0].steps;
        db.prepare('UPDATE exam_sessions SET payload=? WHERE id=?').run(JSON.stringify(saved), session.id);
        db.close();
        const result = store.submit(session.id, { answers: {} });
        assert.equal(result.questions[0].steps, undefined);
        assert.ok(result.questions[0].solution);
        assert.deepEqual(result.questions[1].steps, saved.questions[1].steps);
        assert.deepEqual(store.get(session.id).questions, result.questions);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
});
