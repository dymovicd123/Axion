(function (root) {
    'use strict';
    const scenes = {};
    const rad = d => d * Math.PI / 180;
    const polar = (r, d, p = [0, 0]) => [p[0] + r * Math.cos(rad(d)), p[1] + r * Math.sin(rad(d))];
    const polygon = names => names.map((n, i) => [n, names[(i + 1) % names.length]]);
    const dim = (a, b, text) => ({a,b,text});
    const angle = (a,b,c,text) => ({a,b,c,text});
    function scene(id, points, segments, options = {}) {
        const circles = options.circles || [];
        const bounds = Object.values(points).map(p => [...p]);
        for (const c of circles) {
            const p=points[c.center],q=points[c.through],r=Math.hypot(q[0]-p[0],q[1]-p[1]);
            bounds.push([p[0]-r,p[1]-r],[p[0]+r,p[1]+r]);
        }
        const x = bounds.map(p=>p[0]), y = bounds.map(p=>p[1]);
        const center = [(Math.min(...x)+Math.max(...x))/2,(Math.min(...y)+Math.max(...y))/2];
        const extent = Math.max((Math.max(...x)-Math.min(...x))/2/1.24,(Math.max(...y)-Math.min(...y))/2,1)*1.22;
        scenes[id] = {points,segments,circles,center,extent,dimensions:[],angles:[],faces:[],lines:[],tools:['segment','midpoint','angle','foot'],...options};
    }
    const tri = (id,p,opts={}) => scene(id,p,polygon(['A','B','C']),{faces:[['A','B','C']],...opts});
    const circ = (id,p,edges,opts={}) => scene(id,p,edges,{circles:[{id:'g',center:'O',through:Object.keys(p).find(k=>k!=='O')}],tools:['segment','angle','midpoint','perpendicular'],...opts});
    scene('1-mid',{A:[-5,0],M:[0,0],B:[5,0]},[['A','M'],['M','B']],{schematic:true,dimensions:[dim('A','M','3x − 2'),dim('M','B','x + 8')],tools:['segment','midpoint']});
    scene('1-between',{A:[0,0],B:[8,0],C:[21,0]},[['A','B'],['B','C']],{dimensions:[dim('A','B','8'),dim('A','C','21')],tools:['midpoint','segment']});
    scene('1-linear',{A:[-5,0],O:[0,0],B:[5,0],C:polar(4,70)},[['A','O'],['O','B'],['O','C']],{schematic:true,angles:[angle('A','O','C','4x + 10°'),angle('C','O','B','2x + 20°')],tools:['angle','line']});
    scene('1-vertical',{O:[0,0],A:[4,0],B:[-4,0],C:polar(4,45),D:polar(4,225)},[['A','B'],['C','D']],{schematic:true,angles:[angle('A','O','C','2x + 15°'),angle('B','O','D','5x − 30°')],tools:['angle','line']});
    {const t=polar(4,95);scene('1-alternate',{A:[-5,0],B:[5,0],C:[-5,t[1]],D:[5,t[1]],E:[0,0],F:t},[['A','B'],['C','D'],['E','F']],{schematic:true,angles:[angle('B','E','F','5x − 5°'),angle('C','F','E','3x + 35°')],tools:['angle','parallel','line']});}
    {const t=polar(4,118);scene('1-converse',{A:[-5,0],B:[5,0],C:[-5,t[1]],D:[5,t[1]],E:[0,0],F:t},[['A','B'],['C','D'],['E','F']],{angles:[angle('B','E','F','118°'),angle('E','F','D','62°')],tools:['angle','parallel','line']});}
    {const A=[0,0],B=[7,0],k=7*Math.sin(rad(74))/Math.sin(rad(64)),C=polar(k,42);tri('2-angles',{A,B,C,D:[C[0]+(C[0]-B[0])*.55,C[1]+(C[1]-B[1])*.55]});scenes['2-angles'].segments=[...polygon(['A','B','C']),['C','D']];scenes['2-angles'].angles=[angle('B','A','C','42°'),angle('A','C','D','116°')];scenes['2-angles'].tools=['angle','line'];scenes['2-angles'].angles.push(angle('A','B','C','?'),angle('A','C','B','?'));scenes['2-angles'].reasoning='The marked 42° and 116° are given. Find the two unknown angles marked ? using the exterior-angle theorem and a straight angle. Marking an angle does not calculate its value.';}
    tri('2-iso',{A:[0,Math.tan(rad(68))*3],B:[-3,0],C:[3,0]},{angles:[angle('A','B','C','68°')],equal:[['A','B'],['A','C']],tools:['midpoint','segment','angle','foot']});
    tri('2-median',{A:[-3,12],B:[-5,0],C:[5,0]},{schematic:true,note:'The median is 15 cm. Construct its midpoint on BC and use the centroid theorem; the sketch is not a scale drawing.',tools:['midpoint','segment','intersection','line']});
    {const x=(15*15-20*20+10*10)/20,y=Math.sqrt(225-x*x);const A=[0,0],B=[10,0],C=[x,y];scene('3-parallel',{A,B,C,D:[4,0],E:[.4*x,.4*y]},[...polygon(['A','B','C']),['D','E']],{faces:[['A','B','C']],dimensions:[dim('A','D','4'),dim('D','B','6'),dim('A','C','15'),dim('B','C','20')],tools:['parallel','segment','angle','triangle']});}
    scene('3-distance',{A:[0,0],B:[8,0],C:[8,15],D:[0,15]},polygon(['A','B','C','D']),{faces:[['A','B','C','D']],dimensions:[dim('A','B','8'),dim('A','C','17')],tools:['segment','triangle','angle','midpoint']});
    tri('3-classify',{A:[0,0],B:[9,0],C:[0,12]},{dimensions:[dim('A','B','9'),dim('A','C','12'),dim('B','C','15')],tools:['foot','segment','triangle','angle']});
    tri('3-ratios',{A:[0,0],B:[12,0],C:[12,5]},{dimensions:[dim('A','B','12'),dim('B','C','5'),dim('A','C','13')],angles:[angle('B','A','C','θ')],tools:['angle','triangle','segment']});
    {const h=18*Math.tan(rad(30));scene('3-tower',{A:[0,0],B:[18,0],E:[0,1.6],T:[18,h+1.6],H:[18,1.6]},[['A','B'],['A','E'],['B','T'],['E','T'],['E','H']],{dimensions:[dim('A','B','18 m'),dim('A','E','1.6 m')],angles:[angle('H','E','T','30°')],tools:['segment','triangle','angle','foot']});}
    scene('4-diag',{A:[-15,0],B:[0,-8],C:[15,0],D:[0,8]},polygon(['A','B','C','D']),{faces:[['A','B','C','D']],dimensions:[dim('A','C','30'),dim('B','D','16')],tools:['segment','intersection','midpoint','triangle']});
    {const p=polar(4,120);scene('4-parallelogram',{A:[0,0],B:[6,0],C:[6+p[0],p[1]],D:p},polygon(['A','B','C','D']),{faces:[['A','B','C','D']],schematic:true,angles:[angle('D','A','B','3x'),angle('A','B','C','x + 20°')],tools:['angle','segment','parallel']});}
    scene('4-height',{A:[0,0],B:[15,0],C:[11,6],D:[4,6]},polygon(['A','B','C','D']),{faces:[['A','B','C','D']],dimensions:[dim('A','B','15 cm'),dim('C','D','7 cm')],tools:['foot','segment','triangle','parallel']});
    scene('4-compound',{A:[0,0],B:[12,0],C:[12,6],D:[8,6],E:[8,9],F:[0,9]},polygon(['A','B','C','D','E','F']),{faces:[['A','B','C','D','E','F']],dimensions:[dim('A','B','12 cm'),dim('F','A','9 cm'),dim('C','D','4 cm'),dim('D','E','3 cm')],tools:['parallel','perpendicular','segment','triangle']});
    {const p={O:[0,0]};for(let i=0;i<6;i++)p['ABCDEF'[i]]=polar(6,i*60);scene('4-hex',p,polygon(['A','B','C','D','E','F']),{faces:[['A','B','C','D','E','F']],dimensions:[dim('A','B','6')],tools:['midpoint','segment','triangle','foot']});}
    circ('5-chord',{O:[0,0],R:[13,0],A:[-12,5],B:[12,5]},[['A','B']],{dimensions:[dim('O','R','13')],note:'The perpendicular distance from O to chord AB is 5. Draw the perpendicular foot and the radius to a chord endpoint.',tools:['foot','segment','midpoint','triangle']});
    {const A=polar(9,0),B=polar(9,80);circ('5-sector',{O:[0,0],A,B},[['O','A'],['O','B']],{dimensions:[dim('O','A','9')],angles:[angle('A','O','B','80°')],sectors:[['O','A','B']],tools:['angle','segment','circle']});}
    {const A=polar(5,28),B=polar(5,152),C=polar(5,270),D=polar(5,90);circ('5-arc',{O:[0,0],A,B,C,D},[['A','C'],['B','C']],{note:'Minor arc AB measures 124°. Add the central angle and connect D to A and B to compare the two inscribed angles.',tools:['segment','angle','triangle']});}
    {const p={O:[0,0],A:polar(5,0),B:polar(5,65),C:polar(5,200),D:polar(5,265)};circ('5-cyclic',p,polygon(['A','B','C','D']),{faces:[['A','B','C','D']],schematic:true,angles:[angle('D','A','B','2x + 10°'),angle('B','C','D','3x − 5°')],tools:['angle','segment','triangle']});}
    circ('5-tangent',{O:[0,0],A:[9,0],P:[15,0]},[['O','P']],{dimensions:[dim('O','P','15'),dim('O','A','9')],tools:['midpoint','circle','intersection','segment','angle']});
    scene('6-length',{A:[-3,2],B:[5,8]},[],{grid:true,tools:['segment','midpoint','triangle','foot']});
    scene('6-missing',{A:[-4,3],M:[2,-1]},[['A','M']],{grid:true,tools:['line','point','segment','midpoint','reflect']});
    scene('6-intersect',{A:[0,-2],B:[1,1],C:[0,6],D:[6,0]},[],{grid:true,lines:[['A','B','f'],['C','D','g']],lineLabels:{f:'y = 3x − 2',g:'y = −x + 6'},tools:['intersection','segment','line']});
    scene('6-perp',{A:[1,1],B:[7,3]},[['A','B']],{grid:true,tools:['bisector','midpoint','perpendicular','line']});
    scene('6-det',{A:[1,1],B:[7,3],C:[2,6]},polygon(['A','B','C']),{grid:true,faces:[['A','B','C']],tools:['triangle','foot','segment','angle']});
    for(const key of ['1-converse','2-angles','2-iso','5-arc'])scenes[key].angleOnly=true;
    const api=scenes;
    if(typeof module==='object'&&module.exports)module.exports=api;else root.PlaneScenes=api;
})(typeof window==='undefined'?globalThis:window);
