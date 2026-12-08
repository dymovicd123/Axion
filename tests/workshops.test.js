const test = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const fs = require('node:fs/promises');
const path = require('node:path');
const A = require('../public/assets/algebra-workshop-model');
const M = require('../public/assets/workshop-math');
const G = require('../public/assets/graph-workshop-model');
const { validate } = require('../workshop-results');
const { createStore } = require('../store');
const { draftKey } = require('../auth');
const op = (op, value, branch = 0) => ({ op, value, branch });
const pick = (op, indices, side = 'left', value, branch = 0) => ({ op, indices, side, value, branch });
const linear = [pick('expand', [0]), pick('combine', [1, 2]), op('subtract', '2x'), op('add', '2')];
const solutions = [linear, [op('subtract', '6'), pick('expand', [0]), pick('expand', [0], 'right'), op('subtract', '2x'), op('add', '11'), op('divide', '3')], [op('subtract', '2'), op('multiply', '3')], [pick('factor', [0, 1, 2], 'left', '(x-2)(x-3)'), op('split'), op('add', '3', 1), op('add', '2')], [op('subtract', '12x'), pick('factor', [0, 1], 'left', '3x(x-4)'), op('split'), op('add', '4', 1)], [op('divide', '2'), pick('factor', [0, 1, 2], 'left', '(x-3)(x-1)'), op('split'), op('add', '3'), op('add', '1', 1)]];
const pt = (n, x, y, role) => ({ id: 'o' + n, kind: 'point', x, y, role });
const tan = (n, p, m) => ({ id: 'o' + n, kind: 'tangent', point: 'o' + p, m });
const interval = (n, lo, hi, property) => ({ id: 'o' + n, kind: 'interval', lo, hi, property });
const fn = (n, formula) => ({ id: 'o' + n, kind: 'function', formula });
const stationary = { objects: [pt(1, -1, 2, 'maximum'), pt(2, 1, -2, 'minimum'), tan(3, 1, 0), tan(4, 2, 0), interval(5, '-inf', -1, 'increasing'), interval(6, -1, 1, 'decreasing'), interval(7, 1, 'inf', 'increasing')], answer: '3x^2-3' };
const graphSolutions = [stationary, { objects: [pt(1, 1, 0, 'inflection'), tan(2, 1, -3), interval(3, '-inf', 1, 'concave-down'), interval(4, 1, 'inf', 'concave-up')], answer: '6x-6' }, { objects: [{ id: 'o1', kind: 'line', vertical: true, x: 1 }, { id: 'o2', kind: 'line', vertical: false, m: 1, b: 1 }, pt(3, 0, 0, 'maximum'), pt(4, 2, 4, 'minimum')] }, { objects: [fn(1, 'x^2-1'), pt(2, -1, 2 / 3, 'maximum'), pt(3, 1, -2 / 3, 'minimum')] }, { objects: [fn(1, 'x^3/3-x+1'), pt(2, -1, 5 / 3, 'maximum'), pt(3, 1, 1 / 3, 'minimum')] }, { objects: [fn(1, '2x^3-6x+2'), pt(2, -1, 6, 'maximum'), pt(3, 1, -2, 'minimum')] }];
test('all six algebra tasks accept actual transformation histories, including reversed factor branches', () => {
    A.tasks.forEach((t, i) => assert.equal(A.check(t.equation, solutions[i]).correct, true, t.id));
});
test('algebra accepts different operation order, exact fractions and alternate factor order', () => {
    assert.equal(A.check(A.tasks[0].equation, [op('subtract', '4'), pick('expand', [0]), op('subtract', '2x'), op('add', '6')]).correct, true);
    assert.equal(A.check('3x=1', [op('divide', '3')]).roots[0], '1/3');
    assert.equal(A.check('x^2-2x+1=0', [pick('factor', [0, 1, 2], 'left', '(x-1)^2'), op('split'), op('add', '1'), op('add', '1', 1)]).correct, true);
});
test('algebra prevents unsafe division, wrong factoring, invalid selection and missing roots', () => {
    assert.throws(() => A.transform(A.initial('3x^2=12x'), op('divide', 'x')), /nonzero constant/);
    assert.throws(() => A.transform(A.initial('x=1'), op('multiply', '0')), /nonzero constant/);
    assert.throws(() => A.transform(A.initial(A.tasks[3].equation), pick('factor', [0, 1, 2], 'left', '(x-2)(x-4)')), /does not expand/);
    assert.throws(() => A.transform(A.initial(A.tasks[0].equation), pick('combine', [0, 1])), /like terms/);
    assert.equal(A.check(A.tasks[3].equation, solutions[3].slice(0, -1)).correct, false);
});
test('all six graph tasks accept constructed solutions', () => {
    G.tasks.forEach((t, i) => assert.equal(G.check(t.id, graphSolutions[i]).correct, true, t.id));
});
test('graph grade rejects wrong slopes, missing intervals, duplicate IDs and dangling references', () => {
    const bad = structuredClone(stationary);
    bad.objects[2].m = 1;
    assert.equal(G.check('stationary', bad).results[2].correct, false);
    assert.equal(G.check('stationary', { ...stationary, objects: stationary.objects.slice(0, -1) }).correct, false);
    assert.throws(() => G.validateObjects([stationary.objects[0], stationary.objects[0]]), /identifier/);
    assert.throws(() => G.validateObjects([tan(1, 99, 0)]), /constructed point/);
});
test('cubic design accepts multiple valid coefficients and checks actual point coordinates', () => {
    assert.equal(G.check('design', { objects: [fn(1, 'x^3-3x+2'), pt(2, -1, 4, 'maximum'), pt(3, 1, 0, 'minimum')] }).correct, true);
    assert.equal(G.check('design', { objects: [fn(1, '2x^3-6x+2'), pt(2, -1, 4, 'maximum'), pt(3, 1, 0, 'minimum')] }).correct, false);
});
test('workshop storage only records validated results, idempotently, and supports account draft keys', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'axion-workshops-'));
    try {
        const store = createStore(path.join(dir, 'db.sqlite'));
        assert.equal((await store.workshopSubmit({ kind: 'algebra', id: 'linear', actions: [] })).correct, false);
        assert.equal((await store.workshopResults()).length, 0);
        for (let i = 0; i < 2; i++)
            assert.equal((await store.workshopSubmit({ kind: 'graph', id: 'stationary', ...stationary })).correct, true);
        assert.equal((await store.workshopResults()).length, 1);
        assert.equal((await store.workshopSubmit({ kind: 'algebra', id: 'linear', actions: linear })).correct, true);
        assert.equal((await store.workshopResults()).length, 2);
        assert.equal(draftKey.test('axion-workshop-graph-stationary'), true);
        assert.equal(draftKey.test('axion-workshop-algebra-free'), true);
        assert.throws(() => validate({ kind: 'algebra', id: 'unknown', actions: [] }), /Unknown workshop task/);
    }
    finally {
        await fs.rm(dir, { recursive: true, force: true });
    }
});

test('workshop HTTP API authenticates submissions and isolates results and drafts', async () => {
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'axion-workshop-http-'));
    process.env.AXION_DATA_FILE = path.join(dir, 'db.sqlite');
    const app = require('../server');
    let server;
    try {
        server = await new Promise((resolve, reject) => {
            const s = app.listen(0, '127.0.0.1', () => resolve(s));
            s.once('error', reject);
        });
        const base = 'http://127.0.0.1:' + server.address().port;
        async function register(username) {
            const response = await fetch(base + '/api/auth/register', {
                method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Axion-Request': '1' },
                body: JSON.stringify({ username, displayName: username, password: 'test-password-123' })
            });
            assert.equal(response.status, 201);
            return { cookie: response.headers.get('set-cookie').split(';')[0], profile: (await response.json()).user.profileId };
        }
        const alice = await register('alice_workshop');
        const bob = await register('bob_workshop');
        function request(account, endpoint, method = 'GET', body) {
            return fetch(base + endpoint, {
                method, headers: { Cookie: account.cookie, 'Content-Type': 'application/json', 'X-Axion-Request': '1', 'X-Axion-Profile': account.profile },
                ...(body === undefined ? {} : { body: JSON.stringify(body) })
            });
        }
        assert.equal((await fetch(base + '/api/workshops/results')).status, 401);
        assert.equal((await request(alice, '/graph-workshop.html')).status, 200);
        assert.equal((await request(alice, '/algebra-workshop.html')).status, 200);
        const check = await request(alice, '/api/workshops/check', 'POST', { kind: 'graph', id: 'stationary', ...stationary });
        assert.equal(check.status, 200);
        assert.equal((await check.json()).correct, true);
        assert.equal((await (await request(alice, '/api/workshops/results')).json()).length, 1);
        assert.equal((await (await request(bob, '/api/workshops/results')).json()).length, 0);
        const invalid = await request(alice, '/api/workshops/check', 'POST', { kind: 'algebra', id: 'linear', actions: [op('divide', 'x')] });
        assert.equal(invalid.status, 400);
        const key = 'axion-workshop-graph-stationary';
        const value = JSON.stringify(stationary);
        assert.equal((await request(alice, '/api/drafts/' + key, 'PUT', { value })).status, 200);
        assert.equal((await (await request(alice, '/api/drafts')).json())[key], value);
        assert.equal((await (await request(bob, '/api/drafts')).json())[key], undefined);
    } finally {
        if (server) await new Promise(resolve => server.close(resolve));
        await fs.rm(dir, { recursive: true, force: true });
    }
});

test('moving signed terms across equality preserves roots and supports both sides', () => {
    const start = A.initial('3(x-2)+4=2x+7');
    const move = pick('move',[0],'right');
    const next = A.transform(start,move);
    const difference = eq => M.plus(M.poly(eq.left), M.poly(eq.right).map(M.neg));
    assert.ok(M.same(difference(start.branches[0]),difference(next.branches[0])));
    const steps = [pick('expand',[0]),pick('combine',[1,2]),pick('move',[0],'right'),pick('move',[1],'left')];
    assert.equal(A.check('3(x-2)+4=2x+7',steps).roots[0],'9');
    const neg = A.transform(A.initial('x-4=5'),pick('move',[1]));
    assert.equal(A.isolated(neg.branches[0])[0],9n);
    assert.throws(()=>A.transform(start,pick('move',[99])),/Select the terms/);
});

test('stationary grading distinguishes unclassified points from wrong coordinates and validates tangents independently', () => {
    const draft = structuredClone(stationary);
    draft.objects[0].role = 'point';
    const result = G.check('stationary', draft);
    assert.equal(result.results[1].correct,false);
    assert.match(result.results[1].message,/correct coordinates/);
    assert.equal(result.results[2].correct,true);
});
