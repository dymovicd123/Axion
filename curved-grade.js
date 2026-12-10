const M=require('./public/assets/curved-model');
function gradeCurved(kind,q,submitted,numeric){
    const a=Object.fromEntries(q.keys.map(k=>[k,numeric(submitted[k])]));
    const close=(x,y)=>Number.isFinite(x)&&Math.abs(x-y)<1e-7;
    let fields=Object.fromEntries(q.keys.map(k=>[k,false])), diagnostic='Check the dimensions and calculations.';
    if(kind==='tank'){
        const parts=String(submitted.parts||'').split(',');
        const h=parts.filter(p=>['2','3','4'].includes(p)).reduce((s,p)=>s+Number(p),0);
        if([2,3,4].includes(a.r)&&h>0&&h<=12&&parts.length<=5){
            const m=M.tank(a.r,h,.5), req=M.tankRequirements(m,parts);
            fields={r:true,parts:req.assembly,capacity:req.capacity&&close(a.capacity,m.capacity/Math.PI),material:req.material&&close(a.material,m.material/Math.PI),area:close(a.area,m.area/Math.PI),length:req.length&&close(a.length,m.length)};
            if(!req.assembly)diagnostic='Join a cylinder or cylinders between exactly two hemispherical ends.';
            else if(!req.capacity)diagnostic='The capacity must be between 60π and 90π. Revise the internal radius or middle length.';
            else if(!req.material)diagnostic='The wall material exceeds 40π. Reduce the design dimensions.';
            else if(!req.length)diagnostic='The overall outside length exceeds 12.';
            else diagnostic='The geometry meets the design brief. Recheck your exact calculations for this assembly.';
        }else diagnostic='Choose an internal radius of 2, 3 or 4 and assemble the allowed parts.';
    }
    const correct=Object.values(fields).every(Boolean);
    return {correct,fields,diagnostic:correct?null:diagnostic,feedback:q.feedback,hint:q.hint};
}
module.exports={gradeCurved};
