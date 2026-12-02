const test = require('node:test');
const assert = require('node:assert/strict');
const Mesh = require('../public/assets/revolution-mesh');
const M = require('../public/assets/course-revolution-model');
function volume(data) {
    let v = 0;
    for (let i = 0; i < data.indices.length; i += 3) {
        const [a,b,c] = data.indices.slice(i,i+3).map(k=>data.positions.slice(k*3,k*3+3));
        v += (a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6;
    }
    return v;
}
test('Full and cutaway triangle meshes enclose the expected disk, washer and paraboloid volumes', () => {
    for (const [kind,end,exact] of [['disk',3,21],['washer',2,24],['shell',4,8]]) {
        for (const angle of [2*Math.PI,1.5*Math.PI,Math.PI/2]) {
            const data=Mesh.sector({lo:0,hi:end,profile:t=>M.profile(kind,t),horizontal:kind==='washer',center:end/2,start:Math.PI/2,angle,steps:128,radial:128});
            assert.ok(data.positions.every(Number.isFinite));
            assert.ok(data.indices.every(i=>i>=0&&i<data.positions.length/3));
            const expected=exact*angle/2;
            assert.ok(Math.abs(volume(data)-expected)/expected<.003,`${kind} ${angle}: ${volume(data)} vs ${expected}`);
        }
    }
});
test('Rotating the selected segment determines its actual section independently of endpoint order',()=>{
    for(const [axis,a,b,expected] of [['y-axis',[0,2],[3,2],{type:'disk',t:2,inner:0,outer:3}],['y=-1',[1,1],[1,3],{type:'washer',t:1,inner:2,outer:4}],['y-axis',[1,0],[1,3],{type:'shell',lo:0,hi:3,radius:1}]]){
        assert.deepEqual(Mesh.generatingSegment(axis,a,b),expected);
        assert.deepEqual(Mesh.generatingSegment(axis,b,a),expected);
    }
    assert.equal(Mesh.generatingSegment('y-axis',[1,1],[2,2]),null);
    assert.throws(()=>Mesh.sector({lo:0,hi:1,profile:()=>[3,2]}));
});
test('Individual 3D shell pieces have the same volumes as their midpoint approximations',()=>{
    for(const n of [4,8])for(let i=0;i<n;i++){
        const p=M.piece('shell',n,i),height=M.tasks.shell.upper(p.mid);
        const data=Mesh.sector({lo:0,hi:height,profile:()=>[p.lo,p.hi],steps:1,radial:128});
        assert.ok(Math.abs(volume(data)-p.coefficient*Math.PI)/(p.coefficient*Math.PI)<.001);
    }
});
