const test = require('node:test');
const assert = require('node:assert/strict');
const V = require('../public/assets/vector-symbolic');
const Course = require('../course-bank');
const parse = text => V.parse(text);
test('symbolic vector arithmetic preserves exact rational coefficients and vector dimensions', () => {
    assert.equal(V.format(parse('2⟨a,b⟩-⟨a,3b⟩')), '⟨a, -b⟩');
    assert.equal(V.format(parse('⟨a/3,b⟩+⟨a/6,-b⟩')), '⟨1/2*a, 0⟩');
    assert.equal(V.equivalent('⟨(t+3)/2,(t+3)/2⟩','⟨t/2+3/2,t/2+3/2⟩',true),true);
    assert.throws(()=>parse('⟨1,2⟩+⟨1,2,3⟩'),/dimension/);
    assert.throws(()=>parse('⟨1,2⟩*⟨1,2⟩'),/dot or cross/);
    assert.throws(()=>parse('⟨1,2⟩×⟨1,2⟩'),/3D/);
});
test('dot, cross, projection, determinant and triple product have exact symbolic results',()=>{
    const ctx=V.context(['u=⟨t,2,0⟩','v=⟨0,1,3⟩','n=u×v']);
    assert.equal(V.format(V.parse('n',ctx)), '⟨6, -3*t, t⟩');
    assert.equal(V.check('n·u=0',ctx),true);assert.equal(V.check('n·v=0',ctx),true);
    assert.equal(V.check('n=⟨6,3*t,t⟩',ctx),false);
    assert.equal(V.format(parse('triple(⟨2,0,1⟩,⟨0,3,0⟩,⟨t,s,t/2+2⟩)')),'12');
    assert.equal(V.format(parse('det(⟨2,1⟩,⟨-1,2⟩)')),'5');
    assert.equal(V.equivalent('proj(⟨t,3⟩,⟨1,1⟩)','⟨(t+3)/2,(t+3)/2⟩'),true);
    assert.equal(V.equivalent('perp(⟨t,3⟩,⟨1,1⟩)','⟨(t-3)/2,(3-t)/2⟩'),true);
    assert.equal(V.equivalent('proj(⟨a,1⟩,⟨b,2⟩)',V.format(parse('proj(⟨a,1⟩,⟨b,2⟩)'))),true);
    assert.throws(()=>parse('proj(⟨1,2⟩,⟨0,0⟩)'),/zero/);
});
test('notebook definitions are scoped to earlier rows, and length keeps exact notation',()=>{
    const ctx=V.context(['u=⟨2,1⟩','v=⟨-1,2⟩','p=u+3v']);
    assert.deepEqual(V.numericVector(V.parse('p',ctx)),[-1,7]);
    assert.equal(V.length(parse('⟨3,4⟩')),'5');
    assert.equal(V.length(parse('⟨1,1⟩')),'sqrt(2)');
    assert.equal(V.length(parse('⟨t,2t⟩')),'sqrt(5*t^2)');
    assert.equal(V.format(parse('sqrt(9/4)')),'3/2');
    assert.throws(()=>V.numericVector(parse('⟨t,1⟩')),/numerical/);
    assert.equal(V.equivalent('t^2/t','t',true),false);
    assert.equal(V.equivalent('t^2/t','t'),true);
    assert.throws(()=>parse('t^9'),/exponents/);
});
test('new graded tasks accept equivalent symbolic answers and reject a singular expression for an all-real parameter',()=>{
    const result=a=>Course.checkPractice('symbolic-displacement',a,'vectors-1');
    assert.equal(result({a1:'⟨t,t+t⟩',a2:'t^2+(2t)^2'}).correct,true);
    assert.equal(result({a1:'⟨t,t+t⟩',a2:'5*t^3/t'}).correct,false);
    assert.equal(result({a1:'⟨t,-2t⟩',a2:'5*t^2'}).correct,false);
});
test('solves one linear equation or a two-equation system exactly without guessing',()=>{
    assert.deepEqual(V.solve(['2a-b=-1','a+2b=7'],['a','b']),['a=1','b=3']);
    assert.deepEqual(V.solve(['dot(⟨t,3⟩,⟨2,1⟩)=0'],['t']),['t=-3/2']);
    assert.deepEqual(V.solve(['2t+4=0'],['t']),['t=-2']);
    assert.throws(()=>V.solve(['a+b=2','2a+2b=4'],['a','b']),/no unique/);
    assert.throws(()=>V.solve(['a^2=4'],['a']),/linear/);
});
