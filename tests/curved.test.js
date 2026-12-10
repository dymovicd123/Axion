const test=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const path=require('node:path');const Course=require('../course-bank');const M=require('../public/assets/curved-model');const V=require('../public/assets/vector-symbolic');const {draftKey}=require('../auth');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} vs ${b}`);
const answers=[
{practice:{axial:[2.5,60],chord:[8,56],capacity:[6,'64π'],scale:['648π','180π'],open:['69π','90π'],net:['288π',192,'first']},assessment:{axial:[4,17],volume:[4,'90π'],material:['60π']}},
{practice:{half:[3,'18π','126π'],inverse:[12,'100π'],surface:[13,'65π'],'cone-net':[10,216,'60π','96π'],frustum:[12,'224π'],'frustum-area':[5,'55π']},assessment:{similar:['1/27'],net:[9,12,'324π'],frustum:['105π']}},
{practice:{section:[12,'24π'],recover:[12],hemisphere:['128π/3','48π'],equal:['3/2',2],cap:[8,'416π/3'],'sphere-cut':[-3,3,'52π/3','132π']},assessment:{section:['25π'],surface:['72π','144π'],cap:['64π/3']}},
{practice:{capsule:[14,'544π/3','112π'],'cone-cylinder':['57π','54π'],pipe:['128π','160π'],walls:['244π/3','100π'],'tank-build':[3,'cap,4,cap',72,'205/6',77,11],reverse:[5,'66π']},assessment:{join:['40π','104π/3'],tube:['35π'],inverse:['104π/3']}},
{practice:{cone:['1/9','27π'],profile:[3,'40π'],washer:['70π/3'],shell:[8],'cone-surface':['5/4','15π'],'cap-surface':['40π']},assessment:{disk:['9π'],washer:['46π/3'],surface:['2πsqrt(5)']}},
{practice:{},assessment:{'f-cylinder':[8,'72π','66π'],'f-cone':[5,12,'65π'],'f-frustum':['52π','40π'],'f-sphere':['225π'],'f-cap':['45π','36π'],'f-tank':['72π','232π/3'],'f-disks':['56π/3'],'f-shell':['9π']}}
];
test('curved solids lesson pages, review anchors and draft keys match the bank',()=>{const context={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../public/assets/course-curved-meta.js'),'utf8'),context);const meta=context.window.CurvedLessons;assert.equal(meta.length,6);for(const lesson of meta){const bank=Course.getLesson(lesson.id),html=fs.readFileSync(path.join(__dirname,'../public',lesson.url),'utf8');assert.ok(draftKey.test(`axion-${lesson.id}-draft`));for(const [kind,items] of [['practice',lesson.sections],['assessment',lesson.assessment]]){assert.deepEqual(Object.keys(items),Object.keys(bank[kind]));for(const [id,[,anchor,source]]of Object.entries(items)){assert.ok(html.includes(`data-${kind==='practice'?'exercise':'assessment'}="${id}"`));const target=source?meta.find(x=>x.id===source):lesson;assert.ok(fs.readFileSync(path.join(__dirname,'../public',target.url),'utf8').includes(`id="${anchor}"`));}}}});
test('53 independently specified curved geometry answers pass, altered values fail',()=>{let count=0;answers.forEach((a,i)=>{const id='curved-'+(i===5?'final':i+1),b=Course.getLesson(id);for(const [key,vals]of Object.entries(a.practice)){const q=b.practice[key],value=Object.fromEntries(q.keys.map((k,i)=>[k,vals[i]]));assert.equal(Course.checkPractice(key,value,id).correct,true,`${id}/${key}`);const wrong={...value,[q.keys.at(-1)]:'999'};assert.equal(Course.checkPractice(key,wrong,id).correct,false,`${id}/${key} wrong`);count++;}const submitted=Object.fromEntries(Object.entries(a.assessment).map(([key,v])=>[key,Object.fromEntries(b.assessment[key].keys.map((k,i)=>[k,v[i]]))]));const result=Course.checkAssessment(submitted,id);assert.equal(result.passed,true,id);count+=result.total;});assert.equal(count,53);});
test('cone development conserves generator length and arc length at each fold angle',()=>{for(const p of [0,.1,.4,.75,1]){const d=M.coneDevelopment(10,6,p);close(d.radius*d.span,12*Math.PI);const point=M.developmentPoint(10,6,p,10,.2);close(Math.hypot(...point),10);}const flat=M.coneDevelopment(10,6,1);close(flat.height,0);close(flat.span,216*Math.PI/180);const folded=M.sector(10,216);close(folded.h,8);close(folded.volume,96*Math.PI);});
test('sphere cut areas and cap volumes agree with integral and complement identities',()=>{close(M.section(5,-3).area,16*Math.PI);close(M.section(5,3).area,16*Math.PI);close(M.cap(5,2).volume,52*Math.PI/3);for(const h of [0,1,2,5,8,10])close(M.cap(5,h).volume+M.cap(5,10-h).volume,M.sphere(5).volume);assert.throws(()=>M.section(5,6));});
test('frustum formula agrees with subtraction of similar cones',()=>{const f=M.frustum(3,6,4);close(f.volume,M.cone(6,8).volume-M.cone(3,4).volume);close(f.lateral,M.cone(6,8).lateral-M.cone(3,4).lateral);});
test('tank grading accepts multiple distinct designs and rejects bad assemblies or material constraints',()=>{function grade(r,parts,override={}){const h=parts.filter(p=>p!=='cap').reduce((s,p)=>s+Number(p),0),t=M.tank(r,h,.5);return Course.checkPractice('tank-build',{r,parts:parts.join(','),capacity:t.capacity/Math.PI,material:t.material/Math.PI,area:t.area/Math.PI,length:t.length,...override},'curved-4').correct;}assert.equal(grade(3,['cap','3','cap']),true);assert.equal(grade(3,['cap','2','3','cap']),true);assert.equal(grade(3,['cap','4','cap']),true);assert.equal(grade(3,['cap','2','4','cap']),false);assert.equal(grade(3,['cap','4']),false);assert.equal(grade(2,['cap','4','4','cap']),false);assert.equal(grade(3,['cap','4','cap'],{material:10}),false);});
test('exact scalar notebook keeps pi, radicals and distinct upper/lowercase dimensions',()=>{assert.equal(V.format(V.parse('sqrt(8)')),'2*sqrt(2)');assert.equal(V.format(V.parse('sqrt(2)/sqrt(8)')),'1/2');assert.ok(V.constantEquivalent('sqrt(12)*sqrt(3)','6'));assert.ok(V.constantEquivalent('π*sqrt(20)/2','πsqrt(5)'));assert.equal(V.constantEquivalent('π*x/x','π'),false);assert.equal(V.constantEquivalent('π+1','π'),false);const ctx=V.context(['r=3','R=7/2','h=4']);assert.ok(V.equal(V.parse('R^2-r^2',ctx),V.parse('13/4')));assert.ok(V.equal(V.parse('π*r^2*h',ctx),V.parse('36π')));assert.deepEqual(V.solveQuadratic('x^2-2=0','x'),['x=sqrt(2)','x=-sqrt(2)']);assert.throws(()=>V.solveQuadratic('x^2+1=0','x'));});

test('curved construction landmarks give exact axial dimensions and a valid section',()=>{
    const c={kind:'cylinder',r:2.5,h:12,section:'axial'};
    const p=M.landmarks(c);
    close(M.distance(p.A.p,p.C.p),13);
    close(M.distance(p.A.p,p.B.p),5);
    close(M.angle(p.A.p,p.B.p,p.C.p),90);
    const result=M.planeSection(c,p.A.p,p.B.p,p.C.p);
    close(result.area,60);
    const uv=M.planarCoordinates(result.points);
    assert.equal(uv.length,result.points.length);
    assert.throws(()=>M.planeThrough(p.A.p,p.O.p,p.B.p),/collinear/);
});

test('three-point sphere sections preserve the analytic radius and area',()=>{
    const c={kind:'sphere',R:5,z:3};
    const p=M.landmarks(c);
    const section=M.planeSection(c,p.U1.p,p.U2.p,p.U3.p);
    close(section.area,16*Math.PI);
    assert.equal(section.exact,true);
    for(const q of section.points){close(q[1],3);close(Math.hypot(q[0],q[2]),4);}
});

test('cone construction exposes the axial right triangle and parallel cut',()=>{
    const c={kind:'cone',r:6,h:8,cut:4};
    const p=M.landmarks(c);
    close(M.distance(p.O.p,p.T.p),8);
    close(M.distance(p.T.p,p.B.p),10);
    close(M.distance(p.O.p,p.B.p),6);
    close(M.distance(p.K.p,p.L.p),3);
    assert.deepEqual(M.midpoint(p.A.p,p.B.p),p.O.p);
});
