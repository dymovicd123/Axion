import * as T from '/vendor/three/three.module.js';
import { OrbitControls } from '/vendor/three-addons/controls/OrbitControls.js';
const M = window.VectorMath;
const colors = { u: 0x2563a4, v: 0xb4651d, w: 0x16856a, n: 0x9347a7, axis: 0x8492a2 };
const asVector = a => new T.Vector3(...a);
export async function createVectorView(host, initial) {
    let renderer, fallback = false;
    try {
        renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    }
    catch {
        const { SVGRenderer } = await import('/vendor/three-addons/renderers/SVGRenderer.js');
        renderer = new SVGRenderer();
        renderer.setQuality('high');
        fallback = true;
    }
    host.replaceChildren(renderer.domElement);
    host.dataset.engine = fallback ? 'three-svg' : 'webgl';
    const overlay = document.createElement('div');
    overlay.className = 'vector-overlay';
    host.append(overlay);
    const scene = new T.Scene(), camera = new T.OrthographicCamera(-7, 7, 7, -7, .01, 200), group = new T.Group();
    scene.add(group);
    camera.up.set(0, 0, 1);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.minZoom = .4;
    controls.maxZoom = 5;
    controls.enableDamping = false;
    let config = initial, extent = initial.extent || 5, halfSpan = 4, center = new T.Vector3(), labels = [], observer;
    function label(text, point) {
        const el = document.createElement('span');
        el.className = 'vector-label';
        el.textContent = text;
        overlay.append(el);
        labels.push({ el, point: asVector(point) });
    }
    function render() {
        if (!host.clientWidth || !host.clientHeight)
            return;
        renderer.render(scene, camera);
        if (fallback)
            renderer.domElement.style.backgroundColor = 'transparent';
        const occupied = [];
        const width = host.clientWidth, height = host.clientHeight;
        for (const item of labels) {
            const p = item.point.clone().project(camera), x = (p.x + 1) * width / 2, y = (1 - p.y) * height / 2;
            item.el.hidden = Math.abs(p.x) > 1 || Math.abs(p.y) > 1 || Math.abs(p.z) > 1;
            if (item.el.hidden)
                continue;
            const w = item.el.offsetWidth || 30, h = item.el.offsetHeight || 18;
            const options = [[6, -h - 4], [7, 6], [-w - 7, -h - 4], [-w - 7, 6], [6, -2 * h - 4], [-w - 7, -2 * h - 4]];
            const [dx, dy] = options.find(([a, b]) => x + a >= 2 && y + b >= 2 && x + a + w < width - 2 && y + b + h < height - 2 && !occupied.some(r => x + a < r.x + r.w && x + a + w > r.x && y + b < r.y + r.h && y + b + h > r.y)) || options[0];
            const left = Math.max(2, Math.min(width - w - 2, x + dx)), top = Math.max(2, Math.min(height - h - 2, y + dy));
            item.el.style.left = left + 'px';
            item.el.style.top = top + 'px';
            occupied.push({ x: left, y: top, w, h });
        }
    }
    function resize() {
        const w = host.clientWidth, h = host.clientHeight;
        if (!w || !h)
            return;
        const aspect = w / h, half = halfSpan / Math.min(1, aspect);
        camera.left = -half * aspect;
        camera.right = half * aspect;
        camera.top = half;
        camera.bottom = -half;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        render();
    }
    function reset(mode = 'orbit') {
        const pos = mode === 'top' ? [0, -.001, extent * 3] : mode === 'front' ? [0, -extent * 3, .001] : [extent * 1.65, -extent * 2.1, extent * 1.65];
        camera.position.copy(center).add(asVector(pos));
        camera.zoom = 1;
        controls.target.copy(center);
        controls.update();
        resize();
    }
    controls.addEventListener('change', render);
    observer = new ResizeObserver(resize);
    observer.observe(host);
    function clear() {
        for (const child of [...group.children]) {
            child.traverse(o => { o.geometry?.dispose(); if (Array.isArray(o.material))
                o.material.forEach(m => m.dispose());
            else
                o.material?.dispose(); });
            group.remove(child);
        }
        overlay.replaceChildren();
        labels = [];
    }
    function line(a, b, color = colors.axis, dashed = false) {
        const geo = new T.BufferGeometry().setFromPoints([asVector(a), asVector(b)]);
        const material = dashed ? new T.LineDashedMaterial({ color, dashSize: .15, gapSize: .12 }) : new T.LineBasicMaterial({ color });
        const obj = new T.Line(geo, material);
        if (dashed)
            obj.computeLineDistances();
        group.add(obj);
    }
    function arrow(a, b, color, name) {
        const delta = asVector(b).sub(asVector(a)), length = delta.length();
        if (length < 1e-10) {
            if (name)
                label(name + ' = 0', a);
            return;
        }
        const obj = new T.ArrowHelper(delta.normalize(), asVector(a), length, color, Math.min(.34, length * .25), Math.min(.2, length * .15));
        group.add(obj);
        if (name)
            label(name, b);
    }
    function point(a, name) {
        const obj = new T.Mesh(new T.SphereGeometry(.085, 12, 8), new T.MeshBasicMaterial({ color: colors.u }));
        obj.position.copy(asVector(a));
        group.add(obj);
        label(name, a);
    }
    function surface(vertices, faces, color, opacity) {
        const data = [];
        for (const face of faces) {
            for (let j = 1; j < face.length - 1; j++) {
                for (const i of [face[0], face[j], face[j + 1]])
                    data.push(...vertices[i]);
            }
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(data, 3));
        geo.computeVertexNormals();
        const material = new T.MeshBasicMaterial({ color, opacity, transparent: true, side: T.DoubleSide, depthWrite: false });
        group.add(new T.Mesh(geo, material));
    }
    function axes() {
        const end = Math.ceil(extent), grid = Math.min(8, Math.max(3, end));
        for (let i = -grid; i <= grid; i++) {
            if (i === 0)
                continue;
            line([-grid, i, 0], [grid, i, 0], 0xc0c9d2);
            line([i, -grid, 0], [i, grid, 0], 0xc0c9d2);
        }
        arrow([-grid, 0, 0], [grid, 0, 0], colors.axis, 'x');
        arrow([0, -grid, 0], [0, grid, 0], colors.axis, 'y');
        arrow([0, 0, -grid], [0, 0, grid], colors.axis, 'z');
        label('O', [0, 0, 0]);
    }
    function rebuild(next) {
        config = next;
        clear();
        const { kind, u, v, w, points, start, direction } = config;
        const vals = [...(u || []), ...(v || []), ...(w || []), ...(points || []).flatMap(p => p.slice(0, 3))];
        const candidates = config.fitPoints?.length ? config.fitPoints : (kind === 'points' || kind === 'line' ? [...(points || []).map(p => p.slice(0, 3)), [0, 0, 0]] : u && v ? (w ? M.solid(u, v, w).vertices : [[0, 0, 0], u, v, M.add(u, v)]) : [[0, 0, 0]]);
        const lo = [0, 1, 2].map(i => Math.min(...candidates.map(p => p[i]))), hi = [0, 1, 2].map(i => Math.max(...candidates.map(p => p[i])));
        const nextCenter = asVector(lo.map((n, i) => (n + hi[i]) / 2));
        const shift = nextCenter.clone().sub(center);
        camera.position.add(shift);
        controls.target.add(shift);
        center = nextCenter;
        halfSpan = Math.max(2.5, Math.hypot(...hi.map((n, i) => n - lo[i])) * .60);
        extent = Math.max(4, ...hi.map(Math.abs), ...lo.map(Math.abs), ...vals.map(Math.abs));
        axes();
        if (kind === 'points' || kind === 'line') {
            for (const p of points || [])
                point(p.slice(0, 3), p[3]);
            for (const [a, b, name] of config.arrows || [])
                arrow(a, b, colors.u, name);
            if (kind === 'points' && points?.length > 1)
                line(points[0].slice(0, 3), points[1].slice(0, 3), colors.v, true);
            if (kind === 'line') {
                const unit = M.scale(direction, 1 / M.norm(direction));
                line(M.add(start, M.scale(unit, -extent)), M.add(start, M.scale(unit, extent)), colors.u);
                arrow(start, M.add(start, direction), colors.v, 'd');
            }
        }
        else if (u && v) {
            const o = [0, 0, 0], base = [o, u, v, M.add(u, v)];
            if (w && !config.baseOnly) {
                const m = M.solid(u, v, w), p = m.vertices;
                surface(p, [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [0, 2, 6, 4], [1, 3, 7, 5], [2, 3, 7, 6]], colors.u, .18);
                for (const [a, b] of [[0, 1], [0, 2], [1, 3], [2, 3], [0, 4], [1, 5], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]])
                    line(p[a], p[b], colors.u);
                if (!config.cube && config.showHeight !== false) {
                    line(w, m.foot, colors.n, true);
                    point(m.foot, 'H');
                    label('height', M.scale(M.add(w, m.foot), .5));
                }
                arrow(o, w, colors.w, config.cube ? 'edge' : config.compareW ? 'wA' : 'w');
                if(config.compareW) {
                    const b=M.solid(u,v,config.compareW).vertices;
                    for(const [i,j] of [[0,4],[1,5],[2,6],[3,7],[4,5],[4,6],[5,7],[6,7]])line(b[i],b[j],colors.v,true);
                    arrow(o,config.compareW,colors.v,'wB');
                }
            }
            else {
                surface(base, [[0, 1, 3, 2]], colors.u, .23);
                line(u, M.add(u, v), colors.u);
                line(v, M.add(u, v), colors.v);
            }
            arrow(o, u, colors.u, config.cube ? 'edge' : 'u');
            arrow(o, v, colors.v, config.cube ? 'edge' : 'v');
            if (!config.cube && config.showNormal !== false) {
                const n = M.cross(u, v);
                if (M.norm(n) > 0)
                    arrow(o, M.scale(n, 2.2 / M.norm(n)), colors.n, 'unit normal');
            }
        }
        resize();
    }
    rebuild(config);
    reset();
    return { set: rebuild, reset, render, engine: host.dataset.engine, dispose() { observer.disconnect(); controls.dispose(); clear(); renderer.dispose?.(); } };
}
