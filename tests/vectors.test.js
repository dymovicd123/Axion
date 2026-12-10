const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const Course = require('../course-bank');
const M = require('../public/assets/vector-math');
const answers = require('./vector-answers.json');
const { draftKey } = require('../auth');
test('vector lessons expose each graded problem and a valid review location', () => {
    const sandbox = {window:{}};
    vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/assets/course-vectors-meta.js'),'utf8'),sandbox);
    const lessons = sandbox.window.VectorLessons;
    assert.equal(lessons.length,7);
    for(const meta of lessons){
        const html=fs.readFileSync(path.join(__dirname,'../public',meta.url),'utf8');
        assert.ok(draftKey.test(`axion-${meta.id}-draft`));
        const bank=Course.getLesson(meta.id);
        for(const [kind,items] of [['practice',meta.sections],['assessment',meta.assessment]]){
            assert.deepEqual(Object.keys(items),Object.keys(bank[kind]));
            for(const [key,[,anchor,source]] of Object.entries(items)){
                assert.ok(html.includes(`data-${kind==='practice'?'exercise':'assessment'}="${key}"`));
                const target=source?lessons.find(l=>l.id===source):meta;
                assert.ok(fs.readFileSync(path.join(__dirname,'../public',target.url),'utf8').includes(`id="${anchor}"`));
            }
        }
    }
});
test('all 68 vector answer keys are accepted and a changed numeric part fails', () => {
    let total=0;
    for(const [lesson,data] of Object.entries(answers)){
        for(const [id,a] of Object.entries(data.practice)){
            assert.equal(Course.checkPractice(id,a,lesson).correct,true,`${lesson}: ${id}`);
            const key=Object.keys(a).at(-1);const bad={...a,[key]:typeof a[key]==='number'?a[key]+.3:'wrong'};
            assert.equal(Course.checkPractice(id,bad,lesson).correct,false,`${lesson}: ${id} incorrect answer`);total++;
        }
        const result=Course.checkAssessment(data.assessment,lesson);
        assert.equal(result.passed,true,lesson);total+=Object.keys(data.assessment).length;
    }
    assert.equal(total,68);
});
test('route requires a valid waypoint in both forward directions',()=>{
    const r=M.route([2,1]);assert.deepEqual([r.first,r.second,r.firstOK,r.secondOK],[1,3,true,true]);
    assert.equal(M.route([4,2]).secondOK,false);assert.equal(M.route([-2,-1]).firstOK,false);
    assert.equal(Course.checkPractice('route',{a1:2,a2:1,a3:1,a4:3},'vectors-2').correct,true);
    assert.equal(Course.checkPractice('route',{a1:2,a2:1,a3:2,a4:3},'vectors-2').correct,false);
});
test('cross product and projection produce consistent areas, heights and volumes',()=>{
    const u=[2,0,1],v=[0,3,0],w=[1,1,3],n=M.cross(u,v);
    assert.deepEqual(n,[-3,0,6]);assert.equal(M.dot(u,n),0);assert.equal(M.dot(v,n),0);
    const s=M.solid(u,v,w);assert.equal(s.signed,15);assert.ok(Math.abs(s.area*s.height-15)<1e-9);assert.ok(Math.abs(M.dot(s.foot,n))<1e-9);assert.equal(s.vertices.length,8);
    const sheared=M.solid(u,v,M.add(w,M.add(u,v)));assert.equal(sheared.volume,s.volume);assert.ok(Math.abs(sheared.height-s.height)<1e-10);
    const reverse=M.solid(v,u,w);assert.equal(reverse.signed,-15);assert.equal(reverse.volume,15);
    assert.equal(M.solid(u,v,M.add(u,v)).height,0);assert.throws(()=>M.project(w,[0,0,0]));
});
test('equal-volume grading accepts distinct valid constructions and rejects sign, duplicates and invalid components',()=>{
    const a={a1:'-2',a2:'-3',a3:'1',a4:'4',a5:'-1',a6:'4',a7:'3sqrt(5)',a8:'4/sqrt(5)'};
    const grade=x=>Course.checkPractice('volume-design',x,'vectors-6').correct;
    assert.equal(grade(a),true);
    assert.equal(grade({...a,a4:-2,a6:1}),false);
    assert.equal(grade({...a,a6:-4}),false);
    assert.equal(grade({...a,a2:4.5}),false);
    assert.equal(grade({...a,a8:'sqrt(5)'}),false);
});
