const W = require('./public/assets/revolution-workshop-model');
const Algebra = require('./course-algebra');
function gradeWorkshop(kind, input, number) {
    const near = (v, expected, tolerance = 1e-6) => Number.isFinite(number(v)) && Math.abs(number(v)-expected) <= tolerance;
    let fields, diagnostic;
    if (kind === 'reconstruct') {
        const stations = typeof input.stations === 'string' && /^[0-4](?:,[0-4])*$/.test(input.stations) ? new Set(input.stations.split(',')) : new Set();
        fields = {stations:stations.size >= 2, radius:typeof input.radius === 'string' && !/x/i.test(input.radius) && Algebra.equivalent(input.radius.replace(/y/g,'x'),[1,.5]), area:typeof input.area === 'string' && !/x/i.test(input.area) && Algebra.equivalent(input.area.replace(/y/g,'x'),[1,1,.25]), volume:near(input.volume,52/3)};
        diagnostic = !fields.stations ? 'Record measurements at two or more different heights.' : !fields.radius ? 'The reconstructed radius does not match the measurements. Use the slope and intercept of a straight line.' : !fields.area ? 'The section area divided by π is R(y)².' : 'Evaluate the area integral from y=0 to y=4. Enter the coefficient of π.';
    } else if (kind === 'component') {
        const radii = ['left','middle','right'].map(k=>number(input[k]));
        const result = W.component(radii);
        if (!result || !result.walls) return {correct:false,fields:{left:radii[0]>=1.5&&radii[0]<=3.5,middle:radii[1]>=1.5&&radii[1]<=3.5,right:radii[2]>=1.5&&radii[2]<=3.5},diagnostic:'Each outer radius must be between 1.5 and 3.5 cm. The bore radius is 1 cm.',feedback:'Choose radii within the size and wall thickness requirements.'};
        fields = {left:true,middle:result.shoulder,right:true,part1:near(input.part1,result.parts[0]),part2:near(input.part2,result.parts[1]),part3:near(input.part3,result.parts[2]),total:near(input.total,result.total)&&result.budget};
        diagnostic = !result.shoulder ? 'The middle band must have a radius at least 0.5 cm larger than both ends.' : ![fields.part1,fields.part2,fields.part3].every(Boolean) ? 'Check each band: its volume divided by π is length × (outer radius² − 1).' : !near(input.total,result.total) ? 'Add the three material volumes.' : 'Your design is outside the material budget of 21π to 23π. Change a radius and recalculate.';
    } else if (kind === 'survey') {
        const p = W.partition(input.partition), exact = W.reference;
        const refined = p ? W.estimate(p) : NaN;
        const err = Math.abs(refined-exact)/exact*100;
        fields = {partition:!!p && p.length>3,coarse:near(input.coarse,W.estimate([0,2,4]),.0005),estimate:near(input.estimate,refined,.0005),error:near(input.error,err,.05)&&err<=2+1e-8};
        diagnostic = !fields.partition ? 'Split the initial intervals into smaller ones; use no more than eight intervals.' : !fields.coarse ? 'For the two original intervals, multiply each midpoint area divided by π by its width, then add.' : !fields.estimate ? 'Recalculate the midpoint sum using your current partition.' : err>2 ? 'The current partition has more than 2% error. Add or move a cut, especially where the radius changes rapidly.' : 'Compute 100 × |estimate − 16.8| / 16.8.';
    } else throw Error('Unknown rotation workshop.');
    const correct=Object.values(fields).every(Boolean);
    const feedback={reconstruct:'Your linear radius matches the measured sections. Squaring and integrating it gives 52π/3 cm³.',component:'Your component meets the wall, shoulder and material constraints; the three band volumes agree with the design.',survey:'Your midpoint sum and relative error agree with your chosen partition. The required accuracy has been reached.'}[kind];
    return {correct,fields,diagnostic:correct?null:diagnostic,feedback};
}
module.exports = { gradeWorkshop };
