const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const Course = require('../course-bank');
const Notebook = require('../course-notebook');
const { createStore } = require('../store');
const { draftKey } = require('../auth');

// Solutions independently expressed in ordinary mathematical syntax, not generated from the answer bank.
const solutions = {
    'derivative-1': [
        { average:{change:16,rate:8}, secant:{right:'61/10',left:'59/10',instant:6,unmeasured:'299/50'}, predict:{estimate:6} },
        { rate:{rate:6}, slope:{expression:'x+2',limit:2}, corner:{answer:'no'} }
    ],
    'derivative-2': [
        { power:{derivative:'20x^3'}, sum:{derivative:'9x^2-4x+7',slope:12}, motion:{velocity:'6x(x-1)',acceleration:'12x-6',value:18} },
        { differentiate:{expression:'14x-8x^3'}, value:{height:0,slope:8}, acceleration:{answer:'12x(x-1)'} }
    ],
    'derivative-3': [
        { product:{expression:'2x(2x+1)+2(x^2+2)'}, chain:{expression:'6(2x-1)^2',slope:5}, quotient:{u:2,du:2,slope:'1/2'} },
        { product:{expression:'x^2-1+2x(x+3)'}, chain:{expression:'4x(x^2+1)'}, rule:{slope:'1/2'} }
    ],
    'derivative-4': [
        { signs:{left:-1,right:1,sign:'positive',type:'minimum'}, counter:{slope:0,type:'neither',change:'yes'}, endpoints:{minx:3,min:2,maxx:0,max:17} },
        { classify:{x:2,y:-32,type:'minimum'}, flat:{type:'minimum'}, closed:{x:2,value:8} }
    ],
    'derivative-final': [ {}, {rate:{average:6,instant:8},rules:{expression:'3x^2+8x-2'},chain:{expression:'6(3x-2)'},stationary:{x:-3,y:54,type:'maximum'},boundary:{x:4,cost:16}} ],
    'integral-1': [
        { reverse:{expression:'2x^4'}, sum:{expression:'2x^3+4x^2-3x'}, initial:{expression:'3x^2-2x+1'} },
        { primitive:{expression:'3x^4-3x^2'}, initial:{expression:'x^2+3x+4'}, constant:{choice:'constant'} }
    ],
    'integral-2': [
        { contribution:{first:6,second:15,total:21}, rectangles:{left:1,right:5,n:'8'}, notation:{forward:20,reverse:-20} },
        { sum:{answer:16}, bound:{choice:'left'}, width:{width:'1/2'} }
    ],
    'integral-3': [
        { theorem:{primitive:'x^3+2x',value:9}, signed:{turn:2,net:0,distance:4}, accumulation:{expression:'10+x^2+x',value:22} },
        { evaluate:{value:3}, distance:{net:3,distance:5}, rate:{expression:'x^2+3'} }
    ],
    'integral-4': [
        { substitution:{inner:'3x+1',primitive:'(3x+1)^3/3'}, area:{height:'4-x^2',area:'32/3'}, volume:{integrand:'(2x)^2',volume:'32/3'} },
        { substitution:{expression:'(2x+3)^2/2'}, area:{area:'9/2'}, washer:{volume:40} }
    ],
    'integral-final': [ {}, {primitive:{expression:'x^4-2x+6'},sum:{value:14},signed:{net:-4,distance:5},substitute:{expression:'(4x+1)^3/3'},volume:{volume:'26/3'}} ]
};
const extra = { ...require('./derivative-new-answers.json'), ...require('./integral-new-answers.json') };
for (const [id, questions] of Object.entries(extra)) {
    Object.assign(solutions[id][0], questions.practice);
    Object.assign(solutions[id][1], questions.assessment);
}
for (const [id, [practice, assessment]] of Object.entries(solutions)) {
    test(`${id}: complete solution set, field names and server grading`, () => {
        const lesson = Course.getLesson(id);
        assert.deepEqual(Object.keys(practice), Object.keys(lesson.practice));
        assert.deepEqual(Object.keys(assessment), Object.keys(lesson.assessment));
        const html = fs.readFileSync(path.join(__dirname,'../public',id+'.html'),'utf8');
        for (const [key, answer] of Object.entries(practice)) {
            assert.match(html, new RegExp('data-exercise="'+key+'"'));
            const result=Course.checkPractice(key,answer,id);
            assert.equal(result.correct,true,JSON.stringify({id,key,result}));
            for (const [field,value] of Object.entries(answer)) {
                assert.equal(Course.checkPracticeStep(key,field,value,id).correct,true);
                assert.equal(Course.checkPracticeStep(key,field,'9999999',id).correct,false);
                const wrong=Course.checkPractice(key,{...answer,[field]:'9999999'},id);
                assert.equal(wrong.correct,false);
                assert.equal(wrong.fields[field],false);
                assert.ok(wrong.diagnostic);
            }
        }
        for (const key of Object.keys(assessment)) assert.match(html,new RegExp('data-assessment="'+key+'"'));
        const result=Course.checkAssessment(assessment,id);
        assert.equal(result.passed,true,JSON.stringify(result));
        const wrong=structuredClone(assessment), first=Object.keys(wrong)[0], field=Object.keys(wrong[first])[0];
        wrong[first][field]='9999999';
        assert.equal(Course.checkAssessment(wrong,id).passed,false);
        assert.ok(draftKey.test('axion-'+id+'-draft'));
    });
}
test('foundation courses persist independently and individual checks do not record completion', async () => {
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'axion-calculus-'));
    try {
        const file=path.join(dir,'test.sqlite');
        const store=createStore(file);
        const [practice,assessment]=solutions['derivative-1'];
        assert.equal(Course.checkPracticeStep('average','change',16,'derivative-1').correct,true);
        assert.equal((await store.courseStatus('derivative-1')).solved,0);
        for (const [id,answer] of Object.entries(practice)) await store.coursePractice({id,answer},'derivative-1');
        assert.equal((await store.courseStatus('derivative-1')).completed,false);
        await store.courseAssessment({answers:assessment},'derivative-1');
        const reloaded=createStore(file);
        assert.equal((await reloaded.courseStatus('derivative-1')).completed,true);
        assert.equal((await reloaded.courseStatus('integral-1')).solved,0);
        assert.equal((await reloaded.courseStatus('quadratic-1')).solved,0);
    } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
test('checked notebooks support derivative derivations and reject lost roots', () => {
    const a=Notebook.check('derivative-1',{id:'derivative-quotient',rows:['(4x+x^2)/x','4+x'],answer:'4',finish:true});
    assert.equal(a.complete,true);
    const b=Notebook.check('derivative-4',{id:'derivative-stationary-roots',rows:['x^2-4=0','(x-2)(x+2)=0'],answer:['-2','2'],finish:true});
    assert.equal(b.complete,true);
    const c=Notebook.check('derivative-4',{id:'derivative-stationary-roots',rows:['x-2=0'],answer:['-2','2'],finish:true});
    assert.equal(c.complete,false);
});

test('primitive notebook separates an incorrect rate from an incorrect constant', () => {
    const check = rows => Notebook.check('integral-1',{id:'integral-initial-condition',rows,finish:true});
    const wrongRate = check(['6x^3-4x^2+x+5']);
    assert.equal(wrongRate.steps[0].correct,false);
    const wrongConstant = check(['2x^3-2x^2+x']);
    assert.equal(wrongConstant.steps[0].correct,true);
    assert.equal(wrongConstant.complete,false);
    assert.match(wrongConstant.steps[0].message,/adjust only the constant/);
    assert.equal(check(['2x^3-2x^2+x','2x^3-2x^2+x+4']).complete,true);
});
