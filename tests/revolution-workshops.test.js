const test = require('node:test');
const assert = require('node:assert/strict');
const Course = require('../course-bank');
const W = require('../public/assets/revolution-workshop-model');
const check = (lesson, task, answer) => Course.checkPractice(task, answer, `revolution-${lesson}`);

test('Reconstruction requires distinct recorded sections, the correct radius and integrated volume', () => {
    const a={stations:'1,3',radius:'(2+y)/2',area:'1+y+y^2/4',volume:'52/3'};
    assert.ok(check(1,'reconstruct-solid',a).correct);
    for(const change of [{stations:'1,1'},{stations:'0,9'},{radius:'1+x/2'},{radius:'1+y'},{area:'1+y/2'},{volume:52}])
        assert.equal(check(1,'reconstruct-solid',{...a,...change}).correct,false);
});
test('Stepped spacer accepts different valid profiles and rejects violated geometry or wrong material calculations', () => {
    const a={left:2,middle:3,right:2,part1:3,part2:16,part3:3,total:22};
    const b={left:1.5,middle:3,right:2.5,part1:1.25,part2:16,part3:5.25,total:22.5};
    assert.ok(check(2,'design-spacer',a).correct);
    assert.ok(check(2,'design-spacer',b).correct);
    for(const change of [{left:1},{right:3.5},{part2:9},{total:23},{middle:2.5,part2:10.5,total:16.5}])
        assert.equal(check(2,'design-spacer',{...a,...change}).correct,false);
    assert.deepEqual(W.bands([2,3,2]).map(b=>[b.lo,b.hi,b.outer]),[[0,1,2],[1,3,3],[3,4,2]]);
});
test('Volume survey checks the actual chosen nonuniform partition, rounded results and accuracy', () => {
    assert.equal(W.estimate([0,2,4]),14.25);
    const solve = partition => {const estimate=W.estimate(partition); return {coarse:14.25,partition:partition.join(','),estimate:estimate.toFixed(4),error:(Math.abs(estimate-W.reference)/W.reference*100).toFixed(2)};};
    const a=solve([0,.5,1,1.5,2,2.5,3,3.5,4]);
    const b=solve([0,1,2,2.5,3,3.5,3.75,4]);
    assert.ok(check(3,'survey-volume',a).correct);
    assert.ok(check(3,'survey-volume',b).correct);
    assert.ok(!check(3,'survey-volume',solve([0,1,2,4])).correct);
    assert.ok(!check(3,'survey-volume',{...a,estimate:'16.8'}).correct);
    for(const value of ['0,4','0,1,3,4','0,2,2,4','0,2.1,4','0,2,5','0,1,2,3,4,5,6,7,8,9'])assert.equal(W.partition(value),null);
});
