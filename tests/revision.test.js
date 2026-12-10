const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createAuth} = require('../auth');
const {createExamStore} = require('../exam-store');
const {open} = require('../database');

async function fixture(run) {
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'axion-revision-'));
    try {
        const file=path.join(dir,'db.sqlite'),auth=createAuth(file);
        const a=await auth.register({username:'revision_a',displayName:'A',password:'password-123'},'');
        const b=await auth.register({username:'revision_b',displayName:'B',password:'password-123'},'');
        let now=1000000;
        const A=createExamStore(file,a.user.profileId,()=>now++),B=createExamStore(file,b.user.profileId,()=>now++);
        function privateQuestions(id) {
            const db=open(file);
            try {return JSON.parse(db.prepare('SELECT payload FROM exam_sessions WHERE id=?').get(id).payload).questions;}
            finally {db.close();}
        }
        await run({A,B,file,privateQuestions,advance:ms=>now+=ms});
    } finally {fs.rmSync(dir,{recursive:true,force:true});}
}
const settings={mode:'worksheet',subjects:['quadratic','limits'],difficulty:'mixed',count:10};
const correctAnswers=qs=>Object.fromEntries(qs.map(q=>[q.id,q.fields.map(f=>f.answer)]));
function hidden(q) {
    assert.equal(q.steps,undefined);assert.equal(q.solution,undefined);
    assert.ok(q.fields.every(f=>f.answer===undefined));
}
test('Personal revision saves snapshots, resolves exact mistakes and isolates accounts',()=>fixture(({A,B,privateQuestions})=>{
    assert.deepEqual(A.revision(),{problems:[],skills:[],recommended:[]});
    const e=A.create(settings),original=privateQuestions(e.id);
    assert.throws(()=>A.bookmark(e.id,'q1',true),{status:409});
    const answer=correctAnswers(original.slice(1));
    const submitted=A.submit(e.id,{answers:answer});
    assert.equal(submitted.report.correct,9);
    const first=A.revision();assert.equal(first.problems.length,1);
    const missed=first.problems[0];assert.equal(missed.needsReview,true);hidden(missed.question);
    assert.equal(first.recommended.length,1);
    assert.equal(A.bookmark(e.id,'q1',true).id,missed.id);
    const correct=A.bookmark(e.id,'q2',true);
    assert.equal(A.revision().problems.length,2);
    assert.deepEqual(A.get(e.id).savedQuestions,['q1','q2']);
    assert.throws(()=>B.bookmark(e.id,'q1',true),{status:404});
    assert.throws(()=>B.startRevision({kind:'exact',ids:[missed.id]}),{status:404});
    assert.throws(()=>B.unbookmark(missed.id),{status:404});
    assert.throws(()=>B.startRevision({kind:'similar',skills:first.recommended}),{status:400});
    assert.deepEqual(B.revision().problems,[]);
    assert.throws(()=>A.startRevision({kind:'exact',ids:[missed.id,missed.id]}),{status:400});
    // Deleting a source exam does not delete saved or missed problem snapshots.
    A.remove(e.id);
    assert.equal(A.revision().problems.length,2);
    const retry=A.startRevision({kind:'exact',ids:[missed.id]});
    assert.equal(retry.deadline,null);assert.equal(retry.count,1);assert.equal(retry.mode,'revision');
    assert.deepEqual(retry.answers,{});hidden(retry.questions[0]);
    assert.equal(retry.questions[0].prompt,original[0].prompt);
    assert.throws(()=>A.share(retry.id,{title:'Private'}),{status:400});
    const solved=A.submit(retry.id,{answers:{q1:original[0].fields.map(f=>f.answer)}});
    assert.equal(solved.report.correct,1);
    assert.ok(solved.questions[0].steps.length>=2);
    const row=A.revision().problems.find(p=>p.id===missed.id);
    assert.equal(row.needsReview,false);assert.equal(row.misses,1);assert.equal(row.attempts,2);assert.equal(row.saved,true);
    A.submit(retry.id,{answers:{}}); // Idempotent submissions cannot double count.
    assert.equal(A.revision().problems.find(p=>p.id===missed.id).attempts,2);
    A.unbookmark(correct.id);assert.equal(A.revision().problems.some(p=>p.id===correct.id),false);
    A.unbookmark(missed.id);assert.equal(A.revision().problems[0].saved,false);
    const retry2=A.startRevision({kind:'exact',ids:[missed.id]});A.submit(retry2.id,{answers:{}});
    assert.equal(A.revision().problems[0].needsReview,true);
}));
test('Recommendations generate new questions from recent missed skills; deadlines are graded',()=>fixture(({A,privateQuestions,advance})=>{
    const e=A.create({...settings,mode:'exam',timed:true});
    const original=privateQuestions(e.id);
    advance(31*60000);
    const data=A.revision();assert.equal(data.problems.length,10);assert.equal(data.recommended.length,3);
    assert.equal(A.get(e.id).reason,'time');
    const retry=A.startRevision({kind:'similar',skills:data.recommended});
    assert.equal(retry.questions.length,6);
    assert.ok(retry.questions.every(q=>data.recommended.includes(q.skill)&&!original.some(x=>x.prompt===q.prompt)));
    retry.questions.forEach(hidden);
    A.submit(retry.id,{answers:correctAnswers(privateQuestions(retry.id))});
    const updated=A.revision();assert.ok(updated.skills.every(s=>s.total<=5));
    for(const id of data.recommended)assert.ok(updated.skills.find(s=>s.id===id).correct>=2);
}));
test('Existing reports backfill once, with original snapshots and no double-counted attempts',()=>fixture(({A,file,privateQuestions})=>{
    const e=A.create(settings);A.submit(e.id,{answers:correctAnswers(privateQuestions(e.id).slice(1))});
    const db=open(file);
    try {db.exec('DELETE FROM exam_revision_problems; DELETE FROM exam_revision_profiles;');}finally{db.close();}
    const migrated=A.revision();assert.equal(migrated.problems.length,1);assert.equal(migrated.problems[0].attempts,1);
    assert.deepEqual(A.revision(),migrated);
    assert.equal(A.bookmark(e.id,'q1',true).saved,true);
}));
