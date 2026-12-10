const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Bank = require('../exam-bank');
const { createAuth } = require('../auth');
const { createExamStore } = require('../exam-store');
const { open, paths } = require('../database');
const config = { mode: 'exam', subjects: ['quadratic', 'limits', 'derivative', 'integral', 'plane', 'vectors', 'stereo', 'curved'], count: 15, difficulty: 'mixed', timed: true };
function testAnswers(q) {
    return Object.fromEntries(q.map(p => [p.id, p.fields.map(f => f.answer)]));
}
test('Exam generator covers all topics and produces distinct variants with valid answers', () => {
    for (const topic of Object.keys(Bank.topics))
        for (const difficulty of ['foundation', 'standard', 'mixed']) {
            const questions = Bank.generate({ subjects: [topic], difficulty, count: 25 });
            assert.equal(questions.length, 25);
            assert.equal(new Set(questions.map(q => q.prompt)).size, 25);
            assert.ok(questions.every(q => q.topic === topic && (difficulty === 'mixed' || q.level === difficulty)));
            assert.equal(Bank.grade(questions, testAnswers(questions)).correct, 25);
        }
    const q = Bank.generate(config);
    assert.equal(new Set(q.map(q => q.topic)).size, 8);
    assert.equal(Bank.grade(q, {}).correct, 0);
    assert.equal(Bank.grade(q, testAnswers(q)).correct, 15);
    assert.equal(Bank.handbook().length, 32);
});
test('Generated exact, vector and expression answers accept equivalent mathematics, not substitutions or decimal approximations of pi', () => {
    assert.ok(Bank.checkField({ kind: 'number', answer: 'sqrt(25)' }, '5'));
    assert.ok(!Bank.checkField({ kind: 'number', answer: '5' }, 'x+5'));
    assert.ok(!Bank.checkField({ kind: 'number', answer: '0' }, '0/0'));
    assert.ok(Bank.checkField({ kind: 'expression', answer: '6x+6' }, '6(x+1)'));
    assert.ok(!Bank.checkField({ kind: 'expression', answer: '6x+6' }, '6'));
    assert.ok(!Bank.checkField({ kind: 'expression', answer: '6x+6' }, '(6x+6)*x/x'));
    assert.ok(Bank.checkField({ kind: 'vector', answer: '⟨3,-2,4⟩' }, '(3,-2,4)'));
    assert.ok(!Bank.checkField({ kind: 'vector', answer: '⟨3,-2,4⟩' }, '⟨3,2,4⟩'));
    assert.ok(Bank.checkField({ kind: 'exact', answer: '24*pi' }, '12*2π'));
    assert.ok(!Bank.checkField({ kind: 'exact', answer: '24*pi' }, String(24 * Math.PI)));
});
test('Selected geometric and calculus templates use the correct relationships', () => {
    const template = id => Bank.templates.find(t => t.id === id).build();
    for (let i = 0; i < 20; i++) {
        const a = template('area');
        assert.ok(Bank.checkField(a.fields[0], String(a.diagram.k * a.diagram.a ** 3 / 6)));
        const b = template('exterior');
        assert.ok(Bank.checkField(b.fields[0], String(180 - b.diagram.a - b.diagram.b)));
        assert.ok(Bank.checkField(b.fields[1], String(b.diagram.a + b.diagram.b)));
        const c = template('cone');
        const { r, h } = c.diagram, l = Math.round(Math.hypot(r, h));
        assert.ok(Bank.checkField(c.fields[0], String(l)));
        assert.ok(Bank.checkField(c.fields[1], String(360 * r / l)));
        assert.ok(Bank.checkField(c.fields[2], `${r * l}π`));
        const d = template('tangents');
        assert.ok(Bank.checkField(d.fields[0], String(Math.sqrt(d.diagram.d ** 2 - d.diagram.r ** 2))));
        const e = template('diagonal');
        assert.ok(Bank.checkField(e.fields[0], String(Math.hypot(e.diagram.a, e.diagram.b, e.diagram.c))));
    }
});
test('Exam storage preserves variants, isolates profiles, finalizes deadlines and builds review only from missed skills', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'axion-exams-')), file = path.join(dir, 'test.sqlite');
    try {
        const auth = createAuth(file);
        const a = await auth.register({ username: 'exam_alice', displayName: 'Alice', password: 'password-123' }, '');
        const b = await auth.register({ username: 'exam_bob', displayName: 'Bob', password: 'password-123' }, '');
        let now = 1000000;
        const A = createExamStore(file, a.user.profileId, () => now), B = createExamStore(file, b.user.profileId, () => now);
        const e = A.create(config);
        assert.equal(e.deadline, now + 45 * 60000);
        assert.equal(e.questions.length, 15);
        assert.ok(e.questions.every(q => q.solution === undefined && q.steps === undefined && q.fields.every(f => f.answer === undefined)));
        assert.equal(A.list().length, 1);
        assert.equal(B.list().length, 0);
        assert.throws(() => B.get(e.id), { status: 404 });
        assert.throws(() => B.save(e.id, { answers: {} }), { status: 404 });
        const db = open(paths(file).database);
        const saved = JSON.parse(db.prepare('SELECT payload FROM exam_sessions WHERE id=?').get(e.id).payload);
        db.close();
        const answers = testAnswers(saved.questions);
        const first = saved.questions[0];
        A.save(e.id, { answers: { [first.id]: answers[first.id] }, marks: [first.id] });
        const reloaded = createExamStore(file, a.user.profileId, () => now).get(e.id);
        assert.deepEqual(reloaded.answers[first.id], answers[first.id]);
        assert.deepEqual(reloaded.marks, [first.id]);
        assert.deepEqual(reloaded.questions, e.questions);
        assert.throws(() => A.save(e.id, { answers: { q999: ['oops'] } }), { status: 400 });
        now = e.deadline + 1;
        const expired = A.get(e.id);
        assert.equal(expired.status, 'submitted');
        assert.equal(expired.reason, 'time');
        assert.equal(expired.report.correct, 1);
        assert.ok(expired.questions[0].solution);
        assert.deepEqual(expired.questions[0].steps, saved.questions[0].steps);
        assert.deepEqual(A.submit(e.id, { answers }).report, expired.report);
        const retry = A.create({ mode: 'review', sourceId: e.id });
        const missed = new Set(expired.report.skills.filter(s => s.correct < s.total).map(s => s.id));
        assert.ok(retry.questions.every(q => missed.has(q.skill)));
        assert.deepEqual(new Set(retry.questions.map(q => q.skill)), missed);
        assert.ok(retry.questions.every(q => !saved.questions.some(old => old.prompt === q.prompt)));
        assert.equal(retry.deadline, null);
        const worksheet = A.create({ ...config, mode: 'worksheet' });
        assert.equal(worksheet.deadline, null);
        assert.equal(worksheet.status, 'active');
        A.remove(worksheet.id);
        assert.throws(() => A.get(worksheet.id), { status: 404 });
        assert.throws(() => A.create({ ...config, subjects: [] }), { status: 400 });
    }
    finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
});
test('Authenticated exam HTTP routes return no solutions until submission and preserve course data', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'axion-exams-http-'));
    process.env.AXION_DATA_FILE = path.join(dir, 'db.sqlite');
    const app = require('../server');
    const server = await new Promise(resolve => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const base = 'http://127.0.0.1:' + server.address().port;
    try {
        assert.equal((await fetch(base + '/api/exams')).status, 401);
        const reg = await fetch(base + '/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Axion-Request': '1' }, body: JSON.stringify({ username: 'testexam', displayName: 'Exam learner', password: 'test-password' }) });
        assert.equal(reg.status, 201);
        const cookie = reg.headers.get('set-cookie').split(';')[0], user = (await reg.json()).user;
        const request = (p, method = 'GET', data) => fetch(base + p, { method, headers: { Cookie: cookie, 'Content-Type': 'application/json', 'X-Axion-Request': '1', 'X-Axion-Profile': user.profileId }, ...(data === undefined ? {} : { body: JSON.stringify(data) }) });
        const old = await (await request('/api/course/limits-1')).json();
        const res = await request('/api/exams', 'POST', { ...config, timed: false });
        assert.equal(res.status, 201);
        const e = await res.json();
        assert.equal(e.deadline, null);
        assert.ok(e.questions.every(q => q.steps === undefined && q.fields.every(f => f.answer === undefined)));
        assert.equal((await request('/exam-center.html')).status, 200);
        assert.equal((await request('/api/exams/' + e.id, 'PUT', { answers: { [e.questions[0].id]: e.questions[0].fields.map(() => '1') } })).status, 200);
        const submitted = await (await request('/api/exams/' + e.id + '/submit', 'POST', { answers: {} })).json();
        assert.equal(submitted.status, 'submitted');
        assert.equal(submitted.report.total, 15);
        assert.ok(submitted.questions.every(q => q.steps?.length >= 2));
        assert.deepEqual(await (await request('/api/course/limits-1')).json(), old);
        assert.equal((await (await request('/api/exams/handbook')).json()).entries.length, 32);
    }
    finally {
        await new Promise(resolve => server.close(resolve));
        fs.rmSync(dir, { recursive: true, force: true });
    }
});
