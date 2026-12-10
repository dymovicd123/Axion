(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.CurvedModel=api;})(globalThis,function(){
    const PI=Math.PI;
    function positive(...values){if(values.some(n=>!Number.isFinite(n)||n<=0||n>1000))throw Error('Dimensions must be positive and at most 1000.');}
    function cylinder(r,h){positive(r,h);return {volume:PI*r*r*h,lateral:2*PI*r*h,surface:2*PI*r*(h+r),axial:2*r*h};}
    function cone(r,h){positive(r,h);const l=Math.hypot(r,h);return {r,h,l,angle:360*r/l,volume:PI*r*r*h/3,lateral:PI*r*l,surface:PI*r*(l+r)};}
    function sector(l,angle){positive(l,angle);if(angle>=360)throw Error('A cone needs a sector smaller than a full circle.');const r=l*angle/360;return cone(r,Math.sqrt(l*l-r*r));}
    function frustum(r,R,h){positive(r,R,h);const l=Math.hypot(R-r,h);return {l,volume:PI*h*(R*R+R*r+r*r)/3,lateral:PI*(R+r)*l,surface:PI*((R+r)*l+R*R+r*r)};}
    function sphere(R){positive(R);return {volume:4*PI*R**3/3,surface:4*PI*R*R};}
    function section(R,z){positive(R);if(!Number.isFinite(z)||Math.abs(z)>R)throw Error('The plane must intersect the sphere.');const r=Math.sqrt(Math.max(0,R*R-z*z));return {r,area:PI*r*r};}
    function cap(R,h){positive(R);if(!Number.isFinite(h)||h<0||h>2*R)throw Error('Cap height must be between zero and the diameter.');return {volume:PI*h*h*(R-h/3),surface:2*PI*R*h};}
    function tank(r,h,t){positive(r,h,t);const R=r+t;return {r,h,t,R,length:h+2*R,capacity:cylinder(r,h).volume+sphere(r).volume,outerVolume:cylinder(R,h).volume+sphere(R).volume,area:cylinder(R,h).lateral+sphere(R).surface,material:PI*((R*R-r*r)*h+4*(R**3-r**3)/3)};}
    function tankRequirements(m,parts){return {assembly:parts.length>=3&&parts[0]==='cap'&&parts.at(-1)==='cap'&&parts.slice(1,-1).every(p=>['2','3','4'].includes(p))&&parts.length<=5,capacity:m.capacity>=60*PI-1e-8&&m.capacity<=90*PI+1e-8,material:m.material<=40*PI+1e-8,length:m.length<=12+1e-8};}
    // An isometric development of a cone: at every intermediate stage the
    // generator length and arc length at a given generator distance stay fixed.
    function coneDevelopment(l,r,progress){positive(l,r);if(r>=l)throw Error('Slant length must exceed the radius.');const q=r/l+(1-r/l)*Math.max(0,Math.min(1,progress));return {q,span:2*PI*r/(l*q),height:l*Math.sqrt(Math.max(0,1-q*q)),radius:l*q};}
    function developmentPoint(l,r,p,d,u){const m=coneDevelopment(l,r,p),a=(u-.5)*m.span;return [d*m.q*Math.cos(a),d*Math.sqrt(Math.max(0,1-m.q*m.q)),d*m.q*Math.sin(a)];}
    // Coordinates use Three.js convention: y is the vertical axis.
    const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),scale=(a,k)=>a.map(x=>x*k);
    const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
    const norm=a=>Math.hypot(...a),distance=(a,b)=>norm(sub(a,b)),midpoint=(a,b)=>scale(add(a,b),.5);
    function angle(a,b,c){const u=sub(a,b),v=sub(c,b),d=norm(u)*norm(v);if(d<1e-9)throw Error('Choose three distinct points.');return Math.acos(Math.max(-1,Math.min(1,dot(u,v)/d)))*180/PI;}
    function landmarks(c){
        const points={};const put=(id,p,description)=>points[id]={p,description};
        const R=c.R||c.r,h=c.h,lo=-h/2,hi=h/2;
        if(['cylinder','cone','frustum','tube','stack'].includes(c.kind)){
            const off=c.section==='chord'?c.offset:0,b=Math.sqrt(Math.max(0,R*R-off*off));
            const t=c.kind==='cone'?0:c.kind==='frustum'?c.r:R;
            put('A',[-b,lo,off],'Lower rim, left');put('B',[b,lo,off],'Lower rim, right');
            if(c.kind==='cone')put('T',[0,hi,0],'Apex');else {put('C',[Math.sqrt(Math.max(0,t*t-off*off)),hi,off],'Upper rim, right');put('D',[-Math.sqrt(Math.max(0,t*t-off*off)),hi,off],'Upper rim, left');}
            put('O',[0,lo,0],'Lower base centre');if(c.kind!=='cone')put('P',[0,hi,0],'Upper base centre');
            put('E',[0,lo,R],'Lower rim, front');if(t)put('F',[0,hi,t],'Upper rim, front');
            if(off)put('H',[0,lo,off],'Chord midpoint');
            if(c.kind==='cone'&&Number.isFinite(c.cut)){const y=hi-c.cut,r=R*c.cut/h;put('K',[0,y,0],'Section centre');put('L',[r,y,0],'Section rim');}
            if(c.kind==='tube'){put('I',[c.r,lo,0],'Inner rim');put('J',[c.r,hi,0],'Upper inner rim');}
            if(c.kind==='stack')put('T',[0,hi+c.ch,0],'Cone apex');
            if(Number.isFinite(c.liquid)){put('W',[0,lo+c.liquid,0],'Liquid level centre');put('X',[R,lo+c.liquid,0],'Liquid level rim');}
        }else if(['sphere','sphere-lab'].includes(c.kind)){
            if(c.explode||c.part&&c.part!=='all')return points;
            put('O',[0,0,0],'Sphere centre');put('N',[0,R,0],'North pole');put('S',[0,-R,0],'South pole');put('E',[R,0,0],'Equatorial rim');put('F',[0,0,R],'Equatorial rim');
            for(const [id,z] of [['U',c.z],['L',c.lower]])if(Number.isFinite(z)&&Math.abs(z)<R-1e-9){const r=section(R,z).r;put(id,[0,z,0],id==='U'?'Upper section centre':'Lower section centre');put(id+'1',[r,z,0],'Section rim');put(id+'2',[-r,z,0],'Opposite section rim');put(id+'3',[0,z,r],'Section rim, front');}
        }else if(['tank','tank-lab'].includes(c.kind)&&!c.explode&&!c.isolate){
            const r=c.r||3,R=r+(c.t||0),parts=c.parts||[],h=parts.filter(p=>p!=='cap').reduce((s,p)=>s+Number(p),0);
            if(h){put('O',[0,-h/2,0],'Lower join centre');put('P',[0,h/2,0],'Upper join centre');put('A',[R,-h/2,0],'Outer rim');put('B',[R,h/2,0],'Outer rim');put('I',[r,-h/2,0],'Inner rim');put('J',[r,h/2,0],'Inner rim');if(parts[0]==='cap')put('S',[0,-h/2-R,0],'Lower end');if(parts.at(-1)==='cap')put('N',[0,h/2+R,0],'Upper end');}
        }else if(c.kind==='profile'){
            for(const [id,z] of [['A',0],['B',c.h/2],['C',c.h]]){const y=z-c.h/2,r=c.profile==='root'?Math.sqrt(1+z):c.profile==='bore'?4:Math.sqrt(Math.max(0,4-z));put(id,[0,y,0],'Axis at z='+z);put(id+'1',[r,y,0],'Outer profile');if(c.profile==='bore')put(id+'2',[1+z,y,0],'Inner profile');}
        }
        return points;
    }
    function planeThrough(a,b,c){const n=cross(sub(b,a),sub(c,a)),length=norm(n);if(length<1e-8)throw Error('The points are collinear. Choose three points that form a triangle.');return {n:scale(n,1/length),origin:a};}
    function planeSection(c,a,b,d){
        const {n,origin}=planeThrough(a,b,d),R=c.R||c.r,h=c.h;
        const ref=Math.abs(n[0])<.8?[1,0,0]:[0,1,0],u=scale(cross(n,ref),1/norm(cross(n,ref))),v=cross(n,u);
        if(c.kind==='sphere'||c.kind==='sphere-lab'){
            if(c.explode||c.cap||c.part&&c.part!=='all')throw Error('Show the whole sphere before making a new section.');
            const offset=dot(n,origin);if(Math.abs(offset)>=R-1e-8)throw Error('The plane is tangent to the sphere or misses its interior.');
            const r=Math.sqrt(R*R-offset*offset),center=scale(n,offset);
            return {points:Array.from({length:96},(_,i)=>add(center,add(scale(u,r*Math.cos(2*PI*i/96)),scale(v,r*Math.sin(2*PI*i/96))))),area:PI*r*r,exact:true};
        }
        if(!['cylinder','cone','frustum'].includes(c.kind))throw Error('Three-point sections are supported for solid cylinders, cones, frustums and whole spheres.');
        // Intersect the plane with a high-resolution inscribed polyhedral model.
        // The axial-section edges are exact; other curved outlines are approximations.
        const top=c.kind==='cone'?0:c.kind==='frustum'?c.r:R,N=192;
        const ring=(r,y)=>Array.from({length:N},(_,i)=>[r*Math.cos(2*PI*i/N),y,r*Math.sin(2*PI*i/N)]);
        const A=ring(R,-h/2),B=ring(top,h/2),points=[];
        const push=p=>{if(!points.some(q=>distance(p,q)<1e-7))points.push(p);};
        function edge(p,q){const x=dot(n,sub(p,origin)),y=dot(n,sub(q,origin));if(Math.abs(x)<1e-8)push(p);if(Math.abs(y)<1e-8)push(q);if(x*y<0)push(add(p,scale(sub(q,p),x/(x-y))));}
        for(let i=0;i<N;i++){const j=(i+1)%N;edge(A[i],A[j]);edge(B[i],B[j]);edge(A[i],B[i]);}
        if(points.length<3)throw Error('The plane does not cut out a region of positive area.');
        const center=scale(points.reduce(add,[0,0,0]),1/points.length);const uv=p=>[dot(sub(p,center),u),dot(sub(p,center),v)];
        points.sort((p,q)=>{const a=uv(p),b=uv(q);return Math.atan2(a[1],a[0])-Math.atan2(b[1],b[0]);});
        const area=points.reduce((s,p,i)=>{const a=uv(p),b=uv(points[(i+1)%points.length]);return s+a[0]*b[1]-b[0]*a[1];},0)/2;
        if(Math.abs(area)<1e-8)throw Error('The section has no positive area.');return {points,area:Math.abs(area),exact:false};
    }
    function planarCoordinates(points){const origin=points[0],u=scale(sub(points[1],origin),1/distance(points[1],origin)),third=points.slice(2).find(p=>norm(cross(u,sub(p,origin)))>1e-8);if(!third)throw Error('The points are collinear.');const {n}=planeThrough(origin,points[1],third),v=cross(n,u);return points.map(p=>[dot(sub(p,origin),u),dot(sub(p,origin),v)]);}
    return {cylinder,cone,sector,frustum,sphere,section,cap,tank,tankRequirements,coneDevelopment,developmentPoint,landmarks,distance,midpoint,angle,planeThrough,planeSection,planarCoordinates};
});
