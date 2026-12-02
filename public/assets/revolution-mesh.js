(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports)
        module.exports = api;
    else
        root.RevolutionMesh = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
    const tau = Math.PI * 2;
    function position(t, r, angle, horizontal, center) {
        const a = r * Math.cos(angle), b = r * Math.sin(angle);
        return horizontal ? [t - center, a, b] : [a, t - center, b];
    }
    function sector({ lo, hi, profile, horizontal = false, center = 0, start = 0, angle = tau, steps = 32, radial = 64 }) {
        const positions = [], indices = [];
        const closed = Math.abs(angle - tau) < 1e-8;
        const samples = Array.from({ length: steps + 1 }, (_, i) => {
            const t = lo + (hi - lo) * i / steps;
            return [t, ...profile(t)];
        });
        if (!samples.every(([t, r, R]) => [t, r, R].every(Number.isFinite) && r >= 0 && R >= r))
            throw Error('Invalid radial profile');
        const add = (t, r, a) => {
            positions.push(...position(t, r, a, horizontal, center));
            return positions.length / 3 - 1;
        };
        function tri(a, b, c, reverse = false) {
            indices.push(a, ...(reverse !== horizontal ? [c, b] : [b, c]));
        }
        function quad(a, b, c, d, reverse = false) {
            tri(a, b, c, reverse);
            tri(a, c, d, reverse);
        }
        function surface(column, reverse) {
            const width = closed ? radial : radial + 1;
            const offset = positions.length / 3;
            for (const s of samples)
                for (let j = 0; j < width; j++)
                    add(s[0], s[column], start + angle * j / radial);
            for (let i = 0; i < steps; i++)
                for (let j = 0; j < radial; j++) {
                    const k = (j + 1) % width, a = offset + i * width, b = a + width;
                    quad(a + j, b + j, b + k, a + k, reverse);
                }
        }
        surface(2, false);
        if (samples.some(s => s[1] > 0))
            surface(1, true);
        function cap(s, reverse) {
            const [t, r, R] = s;
            if (R - r < 1e-10)
                return;
            for (let j = 0; j < radial; j++) {
                const a = start + angle * j / radial, b = start + angle * (j + 1) / radial;
                quad(add(t, r, a), add(t, R, a), add(t, R, b), add(t, r, b), reverse);
            }
        }
        cap(samples[0], false);
        cap(samples[steps], true);
        if (!closed)
            for (const [a, reverse] of [[start, false], [start + angle, true]]) {
                for (let i = 0; i < steps; i++) {
                    const [t, r, R] = samples[i], [u, q, Q] = samples[i + 1];
                    quad(add(t, r, a), add(u, q, a), add(u, Q, a), add(t, R, a), reverse);
                }
            }
        return { positions, indices };
    }
    function generatingSegment(axis, a, b) {
        if (!a || !b)
            return null;
        const horizontalAxis = axis !== 'y-axis', offset = axis === 'y=-1' ? -1 : 0;
        const coord = p => horizontalAxis ? [p[0], p[1] - offset] : [p[1], p[0]];
        const [t, r] = coord(a), [u, s] = coord(b);
        if (Math.abs(t - u) < 1e-9 && Math.abs(r - s) > 1e-9 && r * s >= 0)
            return { type: Math.min(Math.abs(r), Math.abs(s)) === 0 ? 'disk' : 'washer', t, inner: Math.min(Math.abs(r), Math.abs(s)), outer: Math.max(Math.abs(r), Math.abs(s)) };
        if (Math.abs(r - s) < 1e-9 && Math.abs(t - u) > 1e-9 && Math.abs(r) > 1e-9)
            return { type: 'shell', lo: Math.min(t, u), hi: Math.max(t, u), radius: Math.abs(r) };
        return null;
    }
    return { sector, position, generatingSegment };
});
