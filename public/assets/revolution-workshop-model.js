(function (root, factory) {
    const model = factory();
    if (typeof module === 'object' && module.exports) module.exports = model;
    else root.RotationWorkshopModel = model;
})(typeof window !== 'undefined' ? window : globalThis, function () {
    const reconstructionRadius = y => 1 + y / 2;
    const scanArea = x => 1 + (x / 2) ** 4;
    const reference = 84 / 5;
    const lengths = [1, 2, 1];
    function bands(radii) {
        return radii.map((outer, i) => ({lo: [0, 1, 3][i], hi: [1, 3, 4][i], inner: 1, outer}));
    }
    function component(radii) {
        if (radii.length !== 3 || !radii.every(Number.isFinite)) return null;
        const parts = radii.map((r, i) => lengths[i] * (r * r - 1));
        const total = parts.reduce((a, b) => a + b, 0);
        return {parts, total, walls: radii.every(r => r >= 1.5 && r <= 3.5), shoulder: radii[1] >= Math.max(radii[0], radii[2]) + .5 - 1e-8, budget: total >= 21 - 1e-8 && total <= 23 + 1e-8};
    }
    function partition(value) {
        if (typeof value !== 'string' || value.length > 60 || !/^\d+(?:\.\d+)?(?:,\d+(?:\.\d+)?)+$/.test(value)) return null;
        const points = value.split(',').map(Number);
        if (points.length < 3 || points.length > 9 || points[0] !== 0 || points.at(-1) !== 4 || !points.includes(2) || !points.every((x,i) => Number.isInteger(x*4) && (i===0 || x>points[i-1]))) return null;
        return points;
    }
    function samples(points) {
        return points.slice(0,-1).map((lo,i) => {
            const hi=points[i+1], mid=(lo+hi)/2, width=hi-lo, area=scanArea(mid);
            return {lo,hi,mid,width,area,radius:Math.sqrt(area), contribution:area*width};
        });
    }
    function estimate(points) {
        return samples(points).reduce((sum,p)=>sum+p.contribution,0);
    }
    return {reconstructionRadius,scanArea,reference,bands,component,partition,samples,estimate};
});
