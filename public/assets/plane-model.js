(function (root) {
    'use strict';
    const EPS = 1e-7;
    const add = (a, b) => [a[0]+b[0], a[1]+b[1]];
    const sub = (a, b) => [a[0]-b[0], a[1]-b[1]];
    const scale = (a, k) => [a[0]*k, a[1]*k];
    const dot = (a, b) => a[0]*b[0]+a[1]*b[1];
    const cross = (a, b) => a[0]*b[1]-a[1]*b[0];
    const length = a => Math.hypot(...a);
    const distance = (a,b) => length(sub(a,b));
    const mid = (a,b) => scale(add(a,b), .5);
    const perp = a => [-a[1], a[0]];
    const near = (a,b) => Math.abs(a-b)<EPS;
    const same = (a,b) => distance(a,b)<EPS;
    const unit = a => {const n=length(a);if(n<EPS)throw Error('Choose two distinct points.');return scale(a,1/n);};
    const angle = (a,b,c) => Math.acos(Math.max(-1,Math.min(1,dot(unit(sub(a,b)),unit(sub(c,b))))))*180/Math.PI;
    const setups = {
        circumcircle: {points:{A:[-4,-2],B:[4,-2],C:[0,6]}, segments:[['A','B'],['B','C'],['C','A']], circles:[], extent:6.2, center:[0,1]},
        tangents: {points:{O:[0,0],A:[3,0],P:[5,0]},segments:[],circles:[{id:'g',center:'O',through:'A'}],extent:4.2, center:[1,0]}
    };
    Object.assign(setups, typeof module === 'object' && module.exports ? require('./plane-scenes') : root.PlaneScenes);
    const tools = {
        point: [], segment:['point','point'], line:['point','point'], midpoint:['point','point'], bisector:['point','point'],
        perpendicular:['line','point'], parallel:['line','point'], circle:['point','point'], intersection:['curve','curve'], angle:['point','point','point'],
        foot:['point','line'], triangle:['point','point','point'], reflect:['point','point'], angleBisector:['point','point','point'], pointOn:['curve'], remove:['object']
    };
    function asCurve(o) {
        return o.kind === 'segment' ? {...o,kind:'line',d:unit(sub(o.q,o.p))} : o;
    }
    function intersections(a,b) {
        a=asCurve(a);b=asCurve(b);
        if(a.kind==='circle'&&b.kind==='line')return intersections(b,a);
        if(a.kind==='line'&&b.kind==='line') {
            const den=cross(a.d,b.d);if(Math.abs(den)<EPS)throw Error('Parallel or coincident lines do not determine a unique intersection.');
            return [add(a.p,scale(a.d,cross(sub(b.p,a.p),b.d)/den))];
        }
        if(a.kind==='line'&&b.kind==='circle') {
            const t=dot(sub(b.p,a.p),a.d), foot=add(a.p,scale(a.d,t));
            const h2=b.r*b.r-distance(foot,b.p)**2;
            if(h2 < -EPS)throw Error('These objects do not intersect.');
            if(h2<EPS)return [foot];
            const h=Math.sqrt(h2);return [add(foot,scale(a.d,-h)),add(foot,scale(a.d,h))];
        }
        if(a.kind==='circle'&&b.kind==='circle') {
            const d=distance(a.p,b.p);
            if(d<EPS)throw Error('Concentric circles do not determine isolated intersections.');
            const u=unit(sub(b.p,a.p)), t=(a.r*a.r-b.r*b.r+d*d)/(2*d), h2=a.r*a.r-t*t;
            if(h2 < -EPS)throw Error('These circles do not intersect.');
            const foot=add(a.p,scale(u,t));if(h2<EPS)return [foot];
            const v=scale(perp(u),Math.sqrt(h2));return [add(foot,v),sub(foot,v)];
        }
        throw Error('Choose two lines or circles.');
    }
    function replay(id, actions) {
        const cfg=setups[id];if(!cfg||!Array.isArray(actions)||actions.length>40)throw Error('Invalid construction.');
        const objects={};
        for(const [name,p] of Object.entries(cfg.points))objects[name]={id:name,kind:'point',p:[...p],given:true};
        for(const [a,b] of cfg.segments)objects[a+b]={id:a+b,kind:'segment',p:objects[a].p,q:objects[b].p,given:true,inputs:[a,b]};
        for(const [a,b,name] of cfg.lines || [])objects[name]={id:name,kind:'line',p:objects[a].p,d:unit(sub(objects[b].p,objects[a].p)),given:true,inputs:[a,b]};
        for(const item of cfg.circles)objects[item.id]={id:item.id,kind:'circle',p:objects[item.center].p,r:distance(objects[item.center].p,objects[item.through].p),given:true,inputs:[item.center,item.through]};
        for(const [i,act] of actions.entries()) {
            if(!act||!Object.hasOwn(tools,act.tool)||!Array.isArray(act.ids)||act.ids.length!==tools[act.tool].length||new Set(act.ids).size!==act.ids.length)throw Error('Choose distinct construction objects.');
            const args=act.ids.map((name,j)=>{if(typeof name!=='string'||!Object.hasOwn(objects,name))throw Error('Unknown construction object.');const o=objects[name], type=tools[act.tool][j];if(type==='object'?o.given:type==='curve'?!['line','circle','segment'].includes(o.kind):type==='line'?!['line','segment'].includes(o.kind):o.kind!==type)throw Error('Choose the requested object type.');return o;});
            if(act.tool==='remove') {
                const removed=new Set([act.ids[0]]);
                let changed=true;while(changed){changed=false;for(const o of Object.values(objects))if(!o.given&&!removed.has(o.id)&&o.inputs?.some(k=>removed.has(k))){removed.add(o.id);changed=true;}}
                for(const key of removed)delete objects[key];continue;
            }
            const p=args[0]?.p,q=args[1]?.p;let result=[];
            if(act.tool==='pointOn'){
                if(!Array.isArray(act.p)||act.p.length!==2||!act.p.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=100))throw Error('Point is outside the drawing.');
                const obj=args[0];let point;
                if(obj.kind==='circle')point=add(p,scale(unit(sub(act.p,p)),obj.r));
                else {const d=asCurve(obj).d;let t=dot(sub(act.p,p),d);if(obj.kind==='segment')t=Math.max(0,Math.min(distance(p,obj.q),t));point=add(p,scale(d,t));}
                result=[{kind:'point',p:point}];
            }
            if(act.tool==='point') {if(!Array.isArray(act.p)||act.p.length!==2||!act.p.every(x=>typeof x==='number'&&Number.isFinite(x)&&Math.abs(x)<=100))throw Error('Point is outside the drawing.');result=[{kind:'point',p:act.p.slice()}];}
            if(act.tool==='segment'){unit(sub(q,p));result=[{kind:'segment',p,q}];}
            if(act.tool==='line')result=[{kind:'line',p,d:unit(sub(q,p))}];
            if(act.tool==='midpoint')result=[{kind:'point',p:mid(p,q)}];
            if(act.tool==='bisector')result=[{kind:'line',p:mid(p,q),d:perp(unit(sub(q,p)))}];
            if(act.tool==='perpendicular'||act.tool==='parallel')result=[{kind:'line',p:q,d:act.tool==='parallel'?asCurve(args[0]).d:perp(asCurve(args[0]).d)}];
            if(act.tool==='circle') {const r=distance(p,q);if(r<EPS)throw Error('A circle needs a positive radius.');result=[{kind:'circle',p,r}];}
            if(act.tool==='intersection')result=intersections(...args).map(p=>({kind:'point',p}));
            if(act.tool==='foot'){const line=asCurve(args[1]);result=[{kind:'point',p:add(line.p,scale(line.d,dot(sub(p,line.p),line.d)))}];}
            if(act.tool==='reflect')result=[{kind:'point',p:sub(scale(q,2),p)}];
            if(act.tool==='triangle'){const r=args[2].p,area=Math.abs(cross(sub(q,p),sub(r,p)))/2;if(area<EPS)throw Error('Choose three non-collinear points.');result=[{kind:'triangle',p,q,r,area,perimeter:distance(p,q)+distance(q,r)+distance(r,p)}];}
            if(act.tool==='angleBisector')result=[{kind:'line',p:q,d:unit(add(unit(sub(p,q)),unit(sub(args[2].p,q))))}];
            if(act.tool==='angle')result=[{kind:'angle',p,q,r:args[2].p,degree:angle(p,q,args[2].p)}];
            for(const [j,o] of result.entries()) {
                if(!o.p.every(x=>Number.isFinite(x)&&Math.abs(x)<1e5))throw Error('The result is too far from this drawing.');
                const name=(o.kind==='point'?'P':o.kind==='circle'?'c':o.kind==='line'?'l':o.kind==='angle'?'a':o.kind==='triangle'?'t':'s')+(i+1)+(result.length>1?(j===0?'a':'b'):'');
                objects[name]={...o,id:name,tool:act.tool,inputs:act.ids.slice()};
            }
        }
        return objects;
    }
    function grade(id, trace) {
        let o;try{o=replay(id,typeof trace==='string'&&trace.length<=12000?JSON.parse(trace):null);}catch(e){return {correct:false,diagnostic:e.message};}
        const all=Object.values(o);
        const hasBisector=(a,b)=>all.some(x=>x.tool==='bisector'&&x.inputs.includes(a)&&x.inputs.includes(b));
        if(id==='circumcircle') {
            const count=[['A','B'],['B','C'],['C','A']].filter(pair=>hasBisector(...pair)).length;
            if(count<2)return {correct:false,diagnostic:'Construct perpendicular bisectors of two different sides of the given triangle.'};
            const center=all.filter(x=>x.tool==='intersection'&&x.inputs.every(k=>o[k].tool==='bisector')&&same(x.p,[0,1]));
            if(!center.length)return {correct:false,diagnostic:'Intersect two perpendicular bisectors to construct the centre.'};
            const circle=all.some(x=>x.tool==='circle'&&center.some(c=>c.id===x.inputs[0])&&near(x.r,5));
            return {correct:circle,diagnostic:circle?null:'Draw a circle centred at your intersection and passing through a triangle vertex.'};
        }
        if(id==='tangents') {
            const m=all.filter(x=>x.tool==='midpoint'&&x.inputs.includes('O')&&x.inputs.includes('P'));
            const diameter=all.filter(x=>x.tool==='circle'&&m.some(y=>x.inputs[0]===y.id)&&['O','P'].includes(x.inputs[1]));
            if(!diameter.length)return {correct:false,diagnostic:'Construct the midpoint of OP and the circle with diameter OP.'};
            const t=all.filter(x=>x.tool==='intersection'&&x.inputs.includes('g')&&diameter.some(c=>x.inputs.includes(c.id)));
            if(t.length<2)return {correct:false,diagnostic:'Intersect the two circles to obtain both points of tangency.'};
            const valid=t.filter(x=>all.some(s=>['segment','line'].includes(s.kind)&&s.inputs.includes('P')&&s.inputs.includes(x.id)));
            const correct=valid.some(x=>x.p[1]>EPS)&&valid.some(x=>x.p[1]<-EPS);
            return {correct,diagnostic:correct?null:'Draw both tangent segments from P to the two constructed points of tangency.'};
        }
        return {correct:false,diagnostic:'Unknown construction.'};
    }
    const api={setups,tools,replay,grade,intersections,angle,distance,dot,cross};
    if(typeof module==='object'&&module.exports)module.exports=api;else root.PlaneModel=api;
})(typeof window==='undefined'?globalThis:window);
