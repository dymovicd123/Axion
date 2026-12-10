const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const Course = require('../course-bank');
const M = require('../public/assets/plane-model');
const { draftKey } = require('../auth');
const act = (tool, ...ids) => ({tool, ids});
const circum = [act('bisector','A','B'),act('bisector','B','C'),act('intersection','l1','l2'),act('circle','P3','A')];
const tangents = [act('midpoint','O','P'),act('circle','P1','O'),act('intersection','g','c2'),act('segment','P','P3a'),act('segment','P','P3b')];
const answers = [
    {practice:{mid:[5,26],between:[13,'29/2'],linear:[25,70],vertical:[45,135],alternate:[20,95],converse:['yes',185]},assessment:{mid:[13],angles:[104],parallel:[109,'yes']}},
    {practice:{angles:[74,64],valid:[5,19],iso:[44,22],criterion:['SAS',6],median:[10,5],circumcircle:[5,3]},assessment:{sum:['260/3','130/3'],iso:[54,36],centre:[9]}},
    {practice:{parallel:[6,8],scale:[15,'3/2'],distance:[15,120],classify:['yes','36/5'],ratios:['5/13','5/12'],tower:['6sqrt(3)','11.99']},assessment:{similar:[150],right:[25,84],trig:[10,'10sqrt(3)']}},
    {practice:{diag:[17,68],parallelogram:[40,120],height:[6],compound:[96,42],n:[12,30],hex:['3sqrt(3)','54sqrt(3)']},assessment:{diagonal:[168],trap:[64],polygon:[156,24]}},
    {practice:{chord:[24],sector:['4π','18π'],arc:[62,118],cyclic:[35,100],tangent:[12],construct:[4,'24/5']},assessment:{chord:[6],angle:[70],tangent:[15]}},
    {practice:{length:[10,1,5],missing:[8,-5],intersect:[2,4],perp:[-3,14],circle:[-2,4,5],det:[14]},assessment:{length:[10,2],distance:[3],circle:[1,-3,3]}},
    {practice:{},assessment:{'f-angles':[18,126],'f-triangle':[12,60],'f-similar':[16,10],'f-trig':[5,'5sqrt(3)'],'f-area':['144-4π'],'f-circle':[16,24],'f-cyclic':[40,60],'f-coordinate':[16,4,4]}}
];
const payload = (q,values) => Object.fromEntries(q.keys.map((k,i)=>[k,values[i]]));
test('plane geometry pages, bank, review anchors and draft keys agree',()=>{
    const base=path.join(__dirname,'../public'),ctx={window:{}};
    vm.runInNewContext(fs.readFileSync(path.join(base,'assets/course-plane-meta.js'),'utf8'),ctx);
    const meta=ctx.window.PlaneLessons;assert.equal(meta.length,7);
    for(const l of meta){const html=fs.readFileSync(path.join(base,l.url),'utf8'),bank=Course.getLesson(l.id);assert.ok(draftKey.test(`axion-${l.id}-draft`));
        for(const [kind,entries] of [['practice',l.sections],['assessment',l.assessment]]){
            assert.deepEqual(Object.keys(entries),Object.keys(bank[kind]));
            for(const [id,[,anchor,source]] of Object.entries(entries)){
                assert.ok(html.includes(`data-${kind==='practice'?'exercise':'assessment'}="${id}"`));
                const target=source?meta.find(x=>x.id===source):l;
                assert.ok(fs.readFileSync(path.join(base,target.url),'utf8').includes(`id="${anchor}"`));
            }
        }
    }
});
test('62 independently specified geometry task answers pass; altered numerical values fail',()=>{
    let count=0;
    for(const [i,a] of answers.entries()){
        const id='plane-'+(i===6?'final':i+1),bank=Course.getLesson(id);
        for(const [key,v] of Object.entries(a.practice)){
            const q=bank.practice[key],p=payload(q,v);if(q.planeConstruction)p.construction=JSON.stringify(q.planeConstruction==='circumcircle'?circum:tangents);
            assert.equal(Course.checkPractice(key,p,id).correct,true,`${id}/${key}`);
            assert.equal(Course.checkPractice(key,{...p,[q.keys.at(-1)]:'9999'},id).correct,false,`${id}/${key} bad answer`);count++;
        }
        const res=Course.checkAssessment(Object.fromEntries(Object.entries(a.assessment).map(([k,v])=>[k,payload(bank.assessment[k],v)])),id);
        assert.equal(res.passed,true,id);count+=res.total;
    }
    assert.equal(count,62);
});
test('construction replay verifies a circumcentre and accepts alternative bisectors',()=>{
    const o=M.replay('circumcircle',circum);assert.deepEqual(o.P3.p,[0,1]);
    for(const id of ['A','B','C'])assert.ok(Math.abs(M.distance(o.P3.p,o[id].p)-5)<1e-7);
    assert.equal(M.grade('circumcircle',JSON.stringify(circum)).correct,true);
    const alternative=[act('bisector','B','C'),act('bisector','C','A'),act('intersection','l1','l2'),act('circle','P3','C')];
    assert.equal(M.grade('circumcircle',JSON.stringify(alternative)).correct,true);
    assert.equal(M.grade('circumcircle',JSON.stringify([{tool:'point',ids:[],p:[0,1]},act('circle','P1','A')])).correct,false);
    assert.equal(Course.checkPractice('circumcircle',{a1:5,a2:3,construction:'[]'},'plane-2').correct,false);
});
test('diameter-circle construction gives two tangent points and rejects one missing tangent',()=>{
    const o=M.replay('tangents',tangents);
    for(const id of ['P3a','P3b']){const p=o[id].p;assert.ok(Math.abs(M.distance(p,o.O.p)-3)<1e-7);assert.ok(Math.abs(M.distance(p,o.P.p)-4)<1e-7);assert.ok(Math.abs(M.angle(o.O.p,p,o.P.p)-90)<1e-7);}
    assert.ok(Math.abs(M.distance(o.P3a.p,o.P3b.p)-4.8)<1e-7);
    assert.equal(M.grade('tangents',JSON.stringify(tangents)).correct,true);
    assert.equal(M.grade('tangents',JSON.stringify(tangents.slice(0,-1))).correct,false);
    assert.equal(M.grade('tangents',JSON.stringify(tangents.concat(act('intersection','g','g')))).correct,false);
});
test('geometric primitives reject coincident and non-intersecting objects; angle and parallel tools work',()=>{
    assert.throws(()=>M.replay('circumcircle',[act('line','A','A')]),/distinct/);
    assert.throws(()=>M.replay('circumcircle',[act('line','A','B'),act('parallel','l1','C'),act('intersection','l1','l2')]),/Parallel/);
    assert.throws(()=>M.replay('circumcircle',[{tool:'point',ids:[],p:[1e10,0]}]),/outside/);
    const r=M.replay('circumcircle',[act('line','A','B'),act('perpendicular','l1','C'),act('intersection','l1','l2'),act('angle','A','P3','C')]);
    assert.equal(r.a4.degree,90);assert.deepEqual(r.P3.p,[0,-2]);
});
test('ordinary geometry tasks mount distinct replayable drawings with consistent given dimensions',()=>{
    const scenes=require('../public/assets/plane-scenes');assert.equal(Object.keys(scenes).length,29);
    for(const [id,c] of Object.entries(scenes)){
        const [lesson,exercise]=id.split('-');const html=fs.readFileSync(path.join(__dirname,`../public/plane-${lesson}.html`),'utf8');
        assert.ok(html.includes(`data-plane-workspace="${id}"`));assert.ok(html.includes(`data-exercise="${exercise}"`));
        const o=M.replay(id,[]);assert.ok(c.tools.every(t=>Object.hasOwn(M.tools,t)));
        for(const d of c.dimensions){assert.ok(o[d.a]&&o[d.b]);if(!c.schematic&&!c.angleOnly&&/^\d+(?:\.\d+)?(?: cm| m)?$/.test(d.text))assert.ok(Math.abs(M.distance(o[d.a].p,o[d.b].p)-parseFloat(d.text))<1e-6,`${id} ${d.a}${d.b}`);}
    }
});
test('draw a rectangle diagonal, construct the hypotenuse altitude, and calculate triangle area',()=>{
    const d=M.replay('3-distance',[act('segment','A','C'),act('triangle','A','B','C')]);
    assert.equal(M.distance(d.s1.p,d.s1.q),17);assert.equal(d.t2.area,60);
    const o=M.replay('3-classify',[act('foot','A','BC'),act('segment','A','P1'),act('angle','A','P1','B')]);
    assert.ok(Math.abs(M.distance(o.s2.p,o.s2.q)-7.2)<1e-7);assert.ok(Math.abs(o.a3.degree-90)<1e-7);
    const t=M.replay('6-det',[act('triangle','A','B','C')]);assert.equal(t.t1.area,14);
});
test('ordinary diagram supporting lines, midpoint reflection and angle bisectors compose correctly',()=>{
    assert.ok(M.distance(M.replay('6-intersect',[act('intersection','f','g')]).P1.p,[2,4])<1e-7);
    assert.deepEqual(M.replay('6-missing',[act('reflect','A','M')]).P1.p,[8,-5]);
    const o=M.replay('2-iso',[act('angleBisector','B','A','C'),act('intersection','l1','BC')]);
    assert.ok(Math.abs(o.P2.p[0])<1e-7);assert.ok(Math.abs(o.P2.p[1])<1e-7);
});
test('points snap to a circle or segment and removing a construction removes dependent objects',()=>{
    const o=M.replay('5-tangent',[{tool:'pointOn',ids:['g'],p:[7,4]},act('segment','P','P1')]);
    assert.ok(Math.abs(M.distance(o.O.p,o.P1.p)-9)<1e-7);
    const r=M.replay('5-tangent',[{tool:'pointOn',ids:['g'],p:[7,4]},act('segment','P','P1'),act('remove','P1')]);
    assert.ok(!r.P1&&!r.s2&&r.g&&r.P);
    const p=M.replay('3-distance',[{tool:'pointOn',ids:['AB'],p:[10,1]}]);assert.deepEqual(p.P1.p,[8,0]);
    assert.throws(()=>M.replay('3-distance',[act('remove','A')]),/requested object type/);
});
