(function (root, factory) {
    const model = factory();
    if (typeof module === 'object' && module.exports) module.exports = model;
    else root.RevolutionModel = model;
})(typeof window !== 'undefined' ? window : globalThis, function () {
    const tasks = {
        disk: {
            axis: 'y-axis', sample: 2, end: 3, variable: 'y', horizontal: true,
            lower: () => 0, upper: t => t + 1, area: t => (t + 1) ** 2,
            points: [['A', 1, 2], ['B', 0, 2], ['C', 3, 1], ['D', 3, 2], ['E', 4, 2]],
            boundary: 'x = y + 1', exact: 21
        },
        washer: {
            axis: 'y=-1', sample: 1, end: 2, variable: 'x', horizontal: false,
            lower: t => t, upper: t => t + 2, area: t => 4 * t + 8,
            points: [['A', 1, 3], ['B', 1, -1], ['C', 1, 1], ['D', 2, 4], ['E', 1, 2]],
            boundary: 'y = x + 2; y = x', exact: 24
        },
        shell: {
            axis: 'y-axis', sample: 1, end: 2, variable: 'x', horizontal: false,
            lower: () => 0, upper: t => 4 - t * t, area: t => 2 * t * (4 - t * t),
            points: [['A', 0, 3], ['B', 1, 3], ['C', 1, 4], ['D', 1, 0], ['E', 1, 1]],
            boundary: 'y = 4 − x²', exact: 8
        }
    };
    function piece(kind, n, i) {
        const task = tasks[kind];
        if (!task || !Number.isInteger(n) || n < 1 || n > 64 || !Number.isInteger(i) || i < 0 || i >= n) throw Error('Invalid slice.');
        const width = task.end / n, lo = i * width, hi = (i + 1) * width, mid = (lo + hi) / 2;
        return { lo, hi, mid, width, coefficient: task.area(mid) * width };
    }
    function profile(kind, t) {
        if (kind === 'disk') return [0, t + 1];
        if (kind === 'washer') return [t + 1, t + 3];
        return [0, Math.sqrt(Math.max(0, 4 - t))];
    }
    function fraction(x) {
        if (!Number.isFinite(x)) return '—';
        for (let d = 1; d <= 4096; d *= 2) {
            const n = Math.round(x * d);
            if (Math.abs(x - n / d) < 1e-10) return d === 1 ? String(n) : `${n}/${d}`;
        }
        return String(Number(x.toFixed(8)));
    }
    return { tasks, piece, profile, fraction };
});
