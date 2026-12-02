const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const bank = require('../course-applied');
const Course = require('../course-bank');
const root = path.join(__dirname, '..');
const context = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'public/assets/course-applied-meta.js'), 'utf8'), context);
const meta = context.window.AppliedLessons;
const solutions = {
    'applied-1': {
        fence: {model:'x*(60-2*x)',derivative:'60-4*x',bound:'30',x:'15',area:'450'},
        capacity: {stationary:'8',x:'6',cost:'40'},
        'box-design': {length:'32-2*x',width:'20-2*x',model:'x*(32-2*x)*(20-2*x)',derivative:'12*x^2-208*x+640',bound:'10',root1:'4',root2:'40/3',left:'0',right:'0',volume:'1152',designA:'4',designB:'3',boundB:'3',volumeB:'1092',loss:'60'},
        rectangle: {model:'24*x-x^2',derivative:'24-2*x',x:'12',area:'144'},
        boundary: {x:'0',value:'10'},
        sheet: {model:'x*(30-2*x)^2',derivative:'12*(x-5)*(x-15)',x:'5',volume:'2000'}
    },
    'applied-2': {
        circle: {first:'4',second:'8'}, 'ladder-investigation': {sample0:'2',sample1:'4',speed:'2',height:'8',rate:'-3/2',event:'3',later:'-8/3',observed:'6',average:'-2',difference:'2/3'}, tank: {low:'2',high:'1/2'},
        sphere: {k:'48'}, ladder2: {height:'4',rate:'3/5'}, cylinder: {rate:'-1/4'}
    },
    'applied-3': {
        flow: {primitive:'2*x^2+2*x',change:'24',final:'34'}, 'motion-reconstruction': {v0:'-4',v4:'4',v6:'4',v9:'-2',zero1:'2',zero2:'8',a1:'-4',a2:'4',a3:'8',a4:'4',a5:'-1',change:'11',distance:'21',position:'21'},
        average: {mass:'12',average:'4'}, balance: {change:'8',final:'58'}, distance: {change:'0',distance:'8'}, acceleration: {velocity:'9',average:'4'}
    },
    'applied-final': {
        fence4: {width:'18',length:'36',area:'648'}, cost4: {x:'7',value:'13'}, rate4: {rate:'6'}, cone4: {rate:'3/4'},
        motion4: {turn:'3',change:'-5',distance:'13',position:'-3'}, rateavg: {total:'27',average:'9'}
    }
};
for (const lesson of bank) {
    test(`${lesson.id}: question IDs, form fields and navigation match`, () => {
        const item = meta.find(m=>m.id===lesson.id);
        const html = fs.readFileSync(path.join(root,'public',item.url),'utf8');
        for (const [kind, questions] of [['exercise',lesson.practice],['assessment',lesson.assessment]]) {
            const ids = [...html.matchAll(new RegExp(`data-${kind}="([^"]+)"`,'g'))].map(m=>m[1]);
            assert.deepEqual(ids,Object.keys(questions));
            const tag = kind==='exercise'?'form':'fieldset';
            for (const [id,q] of Object.entries(questions)) {
                const fragment=html.split(`data-${kind}="${id}"`)[1].split(`</${tag}>`)[0];
                assert.deepEqual([...fragment.matchAll(/name="([^"]+)"/g)].map(m=>m[1]),q.keys);
                const section=kind==='exercise'?item.sections[id]:item.assessment[id];
                const target=section[2]||lesson.id;
                const targetHtml=fs.readFileSync(path.join(root,'public',target+'.html'),'utf8');
                assert.ok(targetHtml.includes(`id="${section[1]}"`));
            }
        }
    });
    test(`${lesson.id}: authentic server checker accepts correct answers and rejects wrong ones`, () => {
        const reference=solutions[lesson.id];
        const attempts=[];
        for (const id of Object.keys(lesson.practice)) {
            const result=Course.checkPractice(id,reference[id],lesson.id);
            assert.equal(result.correct,true,id);
            const bad={...reference[id],[lesson.practice[id].keys[0]]:'99999'};
            assert.equal(Course.checkPractice(id,bad,lesson.id).correct,false,id);
            attempts.push({kind:'practice',lesson:lesson.id,exercise:id,...result});
        }
        const answers=Object.fromEntries(Object.keys(lesson.assessment).map(id=>[id,reference[id]]));
        const result=Course.checkAssessment(answers,lesson.id);
        assert.equal(result.passed,true);
        assert.equal(result.total,Object.keys(answers).length);
        const id=Object.keys(answers)[0];
        const bad={...answers,[id]:{...answers[id],[lesson.assessment[id].keys[0]]:'99999'}};
        assert.equal(Course.checkAssessment(bad,lesson.id).passed,false);
        assert.equal(Course.status(attempts,lesson.id).completed,false);
        attempts.push({kind:'assessment',lesson:lesson.id,...result});
        assert.equal(Course.status(attempts,lesson.id).completed,true);
        assert.equal(Course.status([],lesson.id).completed,false);
    });
}

test('Applied lesson drafts are accepted by the account key policy', () => {
    const { draftKey } = require('../auth');
    for (const lesson of bank) assert.ok(draftKey.test(`axion-${lesson.id}-draft`));
    assert.ok(!draftKey.test('axion-applied-9-draft'));
    assert.ok(draftKey.test('axion-limits-1-draft'));
});

for (const lesson of bank) {
    for (const [id, question] of Object.entries(lesson.practice)) {
        if (!question.stages) continue;
        test(`${id}: partial checks accept equivalent solutions without completing the lab`, () => {
            question.stages.forEach((stage, i) => {
                const correct = Object.fromEntries(stage.keys.map(k => [k, solutions[lesson.id][id][k]]));
                const key = `stage-${i+1}`;
                assert.equal(Course.checkPracticeStep(id, key, correct, lesson.id).correct, true);
                const bad = {...correct, [stage.keys[0]]:'99999'};
                assert.equal(Course.checkPracticeStep(id, key, bad, lesson.id).correct, false);
                assert.throws(() => Course.checkPracticeStep(id, key, {}, lesson.id));
            });
            assert.throws(() => Course.checkPracticeStep(id, 'stage-4', {}, lesson.id));
            assert.equal(Course.status([], lesson.id).completed, false);
        });
    }
}
