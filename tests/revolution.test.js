const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Course = require('../course-bank');
const bank = require('../course-revolution');
const Model = require('../public/assets/course-revolution-model');
const ModelSurvey = require('../public/assets/revolution-workshop-model');
const { draftKey } = require('../auth');
const sandbox = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../public/assets/course-revolution-meta.js'), 'utf8'), sandbox);
const answers = {
    'revolution-1': {
        'disk-radius': {radius:'5-y',sample:2}, 'disk-integral':{area:'4*x^2',primitive:'4*x^3/3',volume:36},
        'disk-build':{axis:'y-axis',direction:'horizontal',method:'disk',first:'B',second:'D',radius:'y+1',sampleR:3,lower:0,upper:3,integrand:'(y+1)^2',mask4:'1111',mask8:'11111111',estimate4:'1335/64',estimate8:'5367/256',primitive:'y+y^2+y^3/3',volume:21},
        'reconstruct-solid':{stations:'0,4',radius:'1+y/2',area:'(1+y/2)^2',volume:'52/3'},
        'disk-a':{radius:'3-x',r:1},'disk-b':{area:'(3-x)^2',v:'26/3'},'disk-c':{variable:'y',v:16}
    },
    'revolution-2': {
        'washer-radius':{outer:'x+2',inner:1,area:'(x+2)^2-1'}, 'washer-shift':{outer:'5-x',inner:'4-x',area:'9-2*x',v:14},
        'washer-model':{axis:'y=-1',direction:'vertical',method:'washer',first:'C',second:'A',radius:'x+3',secondFunction:'x+1',sampleR:4,sampleOther:2,lower:0,upper:2,integrand:'(x+3)^2-(x+1)^2',mask4:'1111',mask8:'11111111',estimate4:24,estimate8:24,primitive:'8*x+2*x^2',volume:24},
        'hollow-design':{start:2,end:4,inner:1,outer:'2+2*x/3',integrand:'(2+2*x/3)^2-1',volume:25},
        'design-spacer':{left:2,middle:3,right:2,part1:3,part2:16,part3:3,total:22},
        'washer-a':{area:32},'washer-b':{outer:'x+2',inner:1,v:'16/3'},'washer-c':{inner:0,outer:3,v:36}
    },
    'revolution-3': {
        'shell-height':{radius:'x',height:'x',area:'2*x^2',v:'52/3'}, 'shell-shift':{radius:'x+1',height:'x+1',area:'2*(x+1)^2',v:'52/3'},
        'shell-compare':{axis:'y-axis',direction:'vertical',method:'shell',first:'D',second:'B',radius:'x',secondFunction:'4-x^2',sampleR:1,sampleOther:3,lower:0,upper:2,integrand:'2*x*(4-x^2)',mask4:'1111',mask8:'11111111',estimate4:'33/4',estimate8:'129/16',primitive:'4*x^2-x^4/2',volume:8,diskArea:'4-y',diskLow:0,diskHigh:4,diskVolume:8},
        'survey-volume':{coarse:ModelSurvey.estimate([0,2,4]),partition:'0,0.5,1,1.5,2,2.5,3,3.5,4',estimate:ModelSurvey.estimate([0,.5,1,1.5,2,2.5,3,3.5,4]),error:Math.abs(ModelSurvey.estimate([0,.5,1,1.5,2,2.5,3,3.5,4])-ModelSurvey.reference)/ModelSurvey.reference*100},
        'shell-a':{radius:'x',height:'4-x',v:'32/3'},'shell-b':{direction:'horizontal',variable:'y'},'shell-c':{shell:'2*x*(9-x^2)',disk:'9-y',v:'81/2'}
    },
    'revolution-final': {
        'final-disk':{radius:'2*y',v:'32/3'},'final-disk2':{area:'(x^2+1)^2',v:'28/15'},'final-washer':{v:36},'final-shift':{outer:3,inner:'3-x',v:'28/3'},'final-shell':{integrand:'4*x^2',v:'32/3'},'final-compare':{shell:'2*x*(4-x)',disk:'(4-y)^2',v:'64/3'}
    }
};
for (const lesson of bank) {
    test(`${lesson.id}: all graded forms, reference answers and review links`, () => {
        const meta=sandbox.window.RevolutionLessons.find(x=>x.id===lesson.id);
        const html=fs.readFileSync(path.join(__dirname,'../public',meta.url),'utf8');
        const records=[];
        for (const [kind, questions] of [['exercise',lesson.practice],['assessment',lesson.assessment]]) {
            assert.deepEqual([...html.matchAll(new RegExp(`data-${kind}="([^"]+)"`,'g'))].map(x=>x[1]),Object.keys(questions));
            for (const [id,q] of Object.entries(questions)) {
                const fragment=html.split(`data-${kind}="${id}"`)[1].split(kind==='exercise'?'</form>':'</fieldset>')[0];
                assert.deepEqual([...fragment.matchAll(/name="([^"]+)"/g)].map(x=>x[1]),q.keys,id);
                const [,section,target]=kind==='exercise'?meta.sections[id]:meta.assessment[id];
                assert.ok(fs.readFileSync(path.join(__dirname,'../public',(target||lesson.id)+'.html'),'utf8').includes(`id="${section}"`));
                if(kind==='exercise') {
                    const result=Course.checkPractice(id,answers[lesson.id][id],lesson.id);
                    assert.equal(result.correct,true,id+JSON.stringify(result.fields));
                    assert.equal(Course.checkPractice(id,{...answers[lesson.id][id],[q.keys[0]]:'99999'},lesson.id).correct,false,id);
                    records.push({kind:'practice',lesson:lesson.id,exercise:id,...result});
                }
                if(q.stages)for(const [i,stage] of q.stages.entries()) {
                    const value=Object.fromEntries(stage.keys.map(k=>[k,answers[lesson.id][id][k]]));
                    assert.equal(Course.checkPracticeStep(id,`stage-${i+1}`,value,lesson.id).correct,true,id);
                    assert.equal(Course.checkPracticeStep(id,`stage-${i+1}`,{...value,[stage.keys[0]]:'99999'},lesson.id).correct,false,id);
                }
            }
        }
        const result=Course.checkAssessment(Object.fromEntries(Object.keys(lesson.assessment).map(k=>[k,answers[lesson.id][k]])),lesson.id);
        assert.equal(result.passed,true,JSON.stringify(result));
        assert.equal(Course.status(records,lesson.id).completed,false);
        records.push({kind:'assessment',lesson:lesson.id,...result});
        assert.equal(Course.status(records,lesson.id).completed,true);
        assert.ok(draftKey.test(`axion-${lesson.id}-draft`));
    });
}
test('Midpoint pieces match the analytic volumes and exhibit correct error behaviour',()=>{
    for(const [kind,expected] of [['disk',[1335/64,5367/256]],['washer',[24,24]],['shell',[33/4,129/16]]]){
        for(const [i,n] of [4,8].entries())assert.equal(Array.from({length:n},(_,j)=>Model.piece(kind,n,j).coefficient).reduce((a,b)=>a+b,0),expected[i]);
        const n=64, sum=Array.from({length:n},(_,j)=>Model.piece(kind,n,j).coefficient).reduce((a,b)=>a+b,0);
        assert.ok(Math.abs(sum-Model.tasks[kind].exact)<.01);
    }
    assert.throws(()=>Model.piece('disk',4,4));
});
test('Hollow design accepts distinct valid models and rejects wrong formulas and dimensions',()=>{
    const check=a=>Course.checkPractice('hollow-design',a,'revolution-2').correct;
    const valid=answers['revolution-2']['hollow-design'];
    assert.ok(check(valid));
    assert.ok(check({...valid,start:4,end:2,outer:'4-2*x/3',integrand:'(4-2*x/3)^2-1'}));
    assert.ok(!check({...valid,inner:0}));assert.ok(!check({...valid,end:5}));assert.ok(!check({...valid,integrand:'x^2'}));
    assert.ok(!check({...valid,volume:24}));
    assert.ok(!Course.checkPractice('disk-radius',{radius:'5-x',sample:2},'revolution-1').correct);
});
