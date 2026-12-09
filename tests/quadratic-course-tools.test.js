const {test}=require('node:test');
const assert=require('node:assert/strict');
const {number,quadratic,intervals}=require('../public/assets/quadratic-course-tools');

test('root explorer distinguishes two, one and no real roots',()=>{
    assert.deepEqual(quadratic(1,-4,3).roots,[1,3]);
    assert.deepEqual(quadratic(1,-4,4).roots,[2]);
    assert.deepEqual(quadratic(1,-4,5).roots,[]);
    assert.deepEqual(quadratic(-2,4,0).roots,[0,2]);
    assert.throws(()=>quadratic(0,1,2));
});
test('number line preserves endpoints and missing points in unions',()=>{
    assert.deepEqual(intervals('(-inf,-2] U (3,inf)'),[{lo:-Infinity,hi:-2,left:false,right:true},{lo:3,hi:Infinity,left:false,right:false}]);
    assert.equal(intervals('(-2,0) U (0,3)').length,2);
    assert.equal(intervals('(-2,0] U (0,3)').length,1);
    assert.deepEqual(intervals('{2}'),[{lo:2,hi:2,left:true,right:true}]);
    assert.throws(()=>intervals('[-inf,2]'));
});
test('numeric preview accepts real radicals and fractions, not variables',()=>{
    assert.equal(number('sqrt(9)/2'),1.5);
    assert.equal(number('-3/4'),-.75);
    assert.throws(()=>number('sqrt(-1)'));
    assert.throws(()=>number('x+1'));
});
