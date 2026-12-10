(function () {
    const NS = 'http://www.w3.org/2000/svg';
    function draw(d) {
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', '0 0 380 220');
        svg.setAttribute('role', 'img');
        svg.setAttribute('aria-label', 'Diagram of the given mathematical problem');
        svg.classList.add('exam-diagram');
        function tag(name, attr, text) {
            const n = document.createElementNS(NS, name);
            for (const [k, v] of Object.entries(attr))
                n.setAttribute(k, v);
            if (text !== undefined)
                n.textContent = text;
            svg.append(n);
            return n;
        }
        const ink = 'currentColor', accent = '#3267aa';
        const line = (a, b, dash = false) => tag('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: ink, 'stroke-width': 1.5, ...(dash ? { 'stroke-dasharray': '5 4' } : {}) });
        const path = (s, fill = 'none', color = accent) => tag('path', { d: s, fill, stroke: color, 'stroke-width': 1.9, 'stroke-linejoin': 'round' });
        const label = (p, t) => tag('text', { x: p[0], y: p[1], fill: ink, 'font-size': 12, 'text-anchor': 'middle' }, t);
        const point = (p, t, offset = [9, -8]) => {
            tag('circle', { cx: p[0], cy: p[1], r: 3.5, fill: accent });
            if (t)
                label([p[0] + offset[0], p[1] + offset[1]], t);
        };
        if (d.type === 'triangle') {
            const rad = Math.PI / 180, a = d.a * rad, b = d.b * rad, t = 240 * Math.tan(b) / (Math.tan(a) + Math.tan(b));
            const h = t * Math.tan(a), scale = Math.min(1, 142 / h), A = [190 - 120 * scale, 177], B = [190 + 120 * scale, 177], C = [A[0] + t * scale, 177 - h * scale], D = [C[0] + (C[0] - B[0]) * .22, C[1] + (C[1] - B[1]) * .22];
            path(`M${A}L${B}L${C}Z`, '#3267aa0a');
            line(C, D);
            point(A, 'A', [-9, 17]);
            point(B, 'B', [9, 17]);
            point(C, 'C', [10, -7]);
            point(D, 'D', [11, -5]);
            label([A[0] + 26, A[1] - 9], d.a + '°');
            label([B[0] - 26, B[1] - 9], d.b + '°');
        }
        else if (d.type === 'tangent') {
            const O = [105, 110], r = Math.min(76, 235 * d.r / d.d), P = [105 + r * d.d / d.r, 110], u = r * r / (P[0] - O[0]), T = [O[0] + u, O[1] - Math.sqrt(r * r - u * u)];
            tag('circle', { cx: O[0], cy: O[1], r, fill: '#3267aa0a', stroke: accent, 'stroke-width': 2 });
            line(O, P);
            line(O, T);
            line(P, T);
            point(O, 'O', [-8, 16]);
            point(P, 'P', [9, 12]);
            point(T, 'T', [6, -9]);
            label([(O[0] + P[0]) / 2, 130], `${d.d} cm`);
            label([(O[0] + T[0]) / 2 - 10, (O[1] + T[1]) / 2], `${d.r}`);
        }
        else if (d.type === 'cuboid') {
            const scale = Math.min(245 / (d.a + .58 * d.b), 150 / (d.c + .35 * d.b)), A = [(380 - scale * (d.a + .58 * d.b)) / 2, 188], u = [d.a * scale, 0], v = [d.b * scale * .58, -d.b * scale * .35], w = [0, -d.c * scale], sum = (...vs) => [A[0] + vs.reduce((s, p) => s + p[0], 0), A[1] + vs.reduce((s, p) => s + p[1], 0)];
            const p = [A, sum(u), sum(u, v), sum(v), sum(w), sum(u, w), sum(u, v, w), sum(v, w)];
            path(`M${p[0]}L${p[1]}L${p[5]}L${p[4]}Z`, '#3267aa0c');
            path(`M${p[1]}L${p[2]}L${p[6]}L${p[5]}Z`, '#3267aa12');
            path(`M${p[4]}L${p[5]}L${p[6]}L${p[7]}Z`, '#3267aa12');
            line(p[0], p[3], true);
            line(p[3], p[2], true);
            line(p[3], p[7], true);
            label([(p[0][0] + p[1][0]) / 2, 205], String(d.a));
            label([(p[1][0] + p[2][0]) / 2 + 12, (p[1][1] + p[2][1]) / 2 + 15], String(d.b));
            label([p[0][0] - 16, (p[0][1] + p[4][1]) / 2], String(d.c));
        }
        else if (d.type === 'cone' || d.type === 'cylinder') {
            const scale = Math.min(125 / d.h, 100 / d.r), r = d.r * scale, h = d.h * scale, cx = 190, cy = 174, ry = r * .27;
            const ell = (y) => tag('ellipse', { cx, cy: y, rx: r, ry, stroke: accent, 'stroke-width': 1.6, fill: '#3267aa0b' });
            if (d.type === 'cone')
                path(`M${cx} ${cy - h}L${cx - r} ${cy}A${r} ${ry} 0 0 0 ${cx + r} ${cy}Z`, '#3267aa11');
            else
                path(`M${cx - r} ${cy - h}V${cy}A${r} ${ry} 0 0 0 ${cx + r} ${cy}V${cy - h}Z`, '#3267aa11');
            ell(cy);
            if (d.type === 'cylinder')
                ell(cy - h);
            line([cx, cy - h], [cx, cy], true);
            line([cx, cy], [cx + r, cy]);
            label([cx + r / 2, cy - 7], `${d.r}`);
            label([cx + 13, cy - h / 2], `${d.h}`);
        }
        else {
            let xmin, xmax, ymin, ymax, curves = [], points = [];
            if (d.type === 'coordinates') {
                points = d.points;
                xmin = Math.min(...points.map(p => p[0]), 0) - 1;
                xmax = Math.max(...points.map(p => p[0]), 0) + 1;
                ymin = Math.min(...points.map(p => p[1]), 0) - 1;
                ymax = Math.max(...points.map(p => p[1]), 0) + 1;
            }
            if (d.type === 'area') {
                xmin = -.5;
                xmax = d.a + .5;
                ymin = -.5;
                ymax = d.k * d.a * d.a * 1.15;
                curves = [x => d.k * d.a * x, x => d.k * x * x];
            }
            if (d.type === 'parabola') {
                xmin = d.h - 4;
                xmax = d.h + 4;
                ymin = Math.min(d.k, d.k + 9 * d.a) - 2;
                ymax = Math.max(d.k, d.k + 9 * d.a) + 2;
                curves = [x => d.a * (x - d.h) ** 2 + d.k];
            }
            if (d.type === 'rational') {
                xmin = d.a - 2;
                xmax = d.b + 3;
                ymin = d.m - 8;
                ymax = d.m + 8;
                curves = [x => d.m + d.n / (x - d.b)];
            }
            if (xmin === undefined)
                return svg;
            const px = x => 36 + (x - xmin) / (xmax - xmin) * 316, py = y => 190 - (y - ymin) / (ymax - ymin) * 166;
            for (let i = 0; i <= 6; i++) {
                const x = xmin + (xmax - xmin) * i / 6;
                tag('line', { x1: px(x), x2: px(x), y1: 24, y2: 190, stroke: '#9aa8bf', 'stroke-opacity': .24 });
            }
            if (ymin <= 0 && ymax >= 0)
                line([36, py(0)], [352, py(0)]);
            if (xmin <= 0 && xmax >= 0)
                line([px(0), 24], [px(0), 190]);
            label([355, 205], 'x');
            label([18, 24], 'y');
            if (d.type === 'coordinates') {
                path('M' + points.map(p => [px(p[0]), py(p[1])]).join('L') + 'Z', '#3267aa15');
                points.forEach((p, i) => point([px(p[0]), py(p[1])], 'ABC'[i]));
            }
            if (d.type === 'area') {
                const pts = Array.from({ length: 61 }, (_, i) => {
                    const x = d.a * i / 60;
                    return [px(x), py(d.k * x * x)];
                });
                path('M' + pts.join('L') + 'L' + [px(0), py(0)] + 'Z', '#3267aa18', 'none');
            }
            for (const [idx, f] of curves.entries()) {
                let s = '', prev = false, last = 0;
                for (let i = 0; i <= 500; i++) {
                    const x = xmin + (xmax - xmin) * i / 500, y = f(x);
                    const ok = Number.isFinite(y) && y >= ymin && y <= ymax && !(d.type === 'rational' && Math.abs(px(x) - px(d.a)) < 3.8);
                    if (ok) {
                        s += (prev && Math.abs(y - last) < (ymax - ymin) * .5 ? 'L' : 'M') + px(x) + ' ' + py(y);
                        last = y;
                    }
                    prev = ok;
                }
                path(s, 'none', idx ? '#a0642b' : accent);
            }
            if (d.type === 'rational') {
                const y = d.m + d.n / (d.a - d.b);
                if (y >= ymin && y <= ymax)
                    tag('circle', { cx: px(d.a), cy: py(y), r: 4.5, fill: 'var(--paper)', stroke: accent, 'stroke-width': 1.8 });
            }
            label([194, 214], d.type === 'coordinates' ? 'Coordinate sketch' : d.type === 'area' ? 'Line and parabola' : 'Function sketch · not for measurement');
        }
        return svg;
    }
    window.ExamDiagrams = { draw };
})();
