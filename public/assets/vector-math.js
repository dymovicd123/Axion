(function (root, factory) {
    const model = factory();
    if (typeof module === 'object' && module.exports)
        module.exports = model;
    else
        root.VectorMath = model;
})(typeof window === 'undefined' ? globalThis : window, function () {
    const add = (a, b) => a.map((x, i) => x + b[i]);
    const subtract = (a, b) => a.map((x, i) => x - b[i]);
    const scale = (a, k) => a.map(x => k * x);
    const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const norm = a => Math.hypot(...a);
    function project(a, onto) {
        const square = dot(onto, onto);
        if (!square)
            throw Error('Cannot project onto the zero vector.');
        return scale(onto, dot(a, onto) / square);
    }
    function solid(u, v, w) {
        const normal = cross(u, v), area = norm(normal), signed = dot(normal, w);
        if (!area)
            throw Error('Base vectors must be nonparallel.');
        const height = Math.abs(signed) / area;
        return { normal, area, signed, volume: Math.abs(signed), height, foot: subtract(w, project(w, normal)),
            vertices: [[0, 0, 0], u, v, add(u, v), w, add(u, w), add(v, w), add(add(u, v), w)] };
    }
    function route(waypoint) {
        const u = [2, 1], v = [-1, 2], target = [-1, 7];
        const remaining = subtract(target, waypoint);
        const first = dot(waypoint, u) / dot(u, u), second = dot(remaining, v) / dot(v, v);
        const firstError = norm(subtract(waypoint, scale(u, first))), secondError = norm(subtract(remaining, scale(v, second)));
        return { first, second, firstOK: first > 0 && firstError < 1e-8, secondOK: second > 0 && secondError < 1e-8, remaining };
    }
    return { add, subtract, scale, dot, cross, norm, project, solid, route };
});
