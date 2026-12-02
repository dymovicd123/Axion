(function () {
    const M = window.RevolutionModel, Mesh = window.RevolutionMesh;
    let libraries;
    function load() {
        return libraries ||= Promise.all([import('/vendor/three/three.module.js'), import('/vendor/three-addons/controls/OrbitControls.js')]);
    }
    const make = (tag, text, cls) => {
        const n = document.createElement(tag);
        if (text)
            n.textContent = text;
        if (cls)
            n.className = cls;
        return n;
    };
    window.createRevolutionViewer = function (kind, initial = {}) {
        const root = make('div', null, 'rv-viewer'), toolbar = make('div', null, 'rv-toolbar'), host = make('div', null, 'rv-webgl-host');
        const note = make('p', 'Drag to orbit · Scroll to zoom · Right-drag to pan.', 'rv-note');
        const status = make('div', '3D view loads when visible.', 'rv-render-status');
        const key = make('div', null, 'rv-legend');
        key.innerHTML = '<span><i class="rv-swatch solid"></i>Solid</span><span><i class="rv-swatch section"></i>Selected section</span><span><i class="rv-swatch axis"></i>Rotation axis</span>';
        host.append(status);
        root.append(toolbar, host, key, note);
        let T, scene, camera, renderer, controls, group, fallback = false, labels = [], state = { ...initial }, cut = (kind === 'washer' || initial.workshop === true) && !initial.construct, only = false, plane = false, ghost = false, sweep = null, frame = 0, fit = 5, started = false, lastExtent = 0, pickables = [];
        const buttons = {};
        function button(label, action, toggle = false, pressed = false) {
            const b = make('button', label, 'secondary');
            b.type = 'button';
            if (toggle)
                b.setAttribute('aria-pressed', String(pressed));
            b.onclick = () => {
                action();
                if (toggle)
                    b.setAttribute('aria-pressed', String(!(b.getAttribute('aria-pressed') === 'true')));
            };
            toolbar.append(b);
            buttons[label] = b;
            return b;
        }
        button('Cutaway', () => {
            cut = !cut;
            rebuild();
        }, true, cut);
        button('Section only', () => {
            only = !only;
            rebuild();
        }, true);
        button('Transparent', () => {
            ghost = !ghost;
            rebuild();
        }, true);
        button('Show region', () => {
            plane = !plane;
            rebuild();
        }, true);
        button('Rotate region', () => {
            if (!renderer)
                return;
            cancelAnimationFrame(frame);
            const start = performance.now();
            function tick(now) {
                sweep = Math.max(.005, Math.min(1, (now - start) / 2200));
                rebuild();
                if (sweep < 1)
                    frame = requestAnimationFrame(tick);
                else {
                    sweep = null;
                    cut = false;
                    buttons['Cutaway'].setAttribute('aria-pressed', 'false');
                    rebuild();
                }
            }
            frame = requestAnimationFrame(tick);
        });
        button('Front', () => reset('front'));
        button('Along axis', () => reset('axis'));
        button('Reset view', () => reset());
        if (initial.workshop) {
            buttons['Show region'].hidden = true;
            buttons['Rotate region'].hidden = true;
        }
        for (const b of Object.values(buttons))
            b.disabled = true;
        function render() {
            if (!renderer || !host.clientWidth || !host.clientHeight)
                return;
            renderer.render(scene, camera);
            if (fallback)
                renderer.domElement.style.backgroundColor = 'transparent';
            for (const [label, p] of labels) {
                const v = p.clone().project(camera);
                label.style.left = (v.x + 1) * 50 + '%';
                label.style.top = (1 - v.y) * 50 + '%';
                label.hidden = Math.abs(v.x) > .96 || Math.abs(v.y) > .96 || v.z > 1;
            }
        }
        function resize() {
            if (!renderer || !host.clientWidth || !host.clientHeight)
                return;
            const w = host.clientWidth, h = host.clientHeight, aspect = w / h, half = fit / Math.min(1, aspect);
            renderer.setSize(w, h);
            renderer.domElement.style.width = '100%';
            renderer.domElement.style.height = '100%';
            camera.left = -half * aspect;
            camera.right = half * aspect;
            camera.top = half;
            camera.bottom = -half;
            camera.updateProjectionMatrix();
            render();
        }
        function reset(mode) {
            if (!camera)
                return;
            const horizontal = kind === 'washer';
            camera.position.set(...(mode === 'front' ? [0, 0, fit * 5] : mode === 'axis' ? (horizontal ? [fit * 5, .001, 0] : [0, fit * 5, .001]) : [fit * 2.7, fit * 1.8, fit * 3.5]));
            camera.zoom = 1;
            controls.target.set(0, 0, 0);
            controls.update();
            resize();
        }
        function disposeGroup() {
            if (!group)
                return;
            group.traverse(o => {
                o.geometry?.dispose();
                if (o.material) {
                    for (const m of (Array.isArray(o.material) ? o.material : [o.material]))
                        m.dispose();
                }
            });
            scene.remove(group);
            for (const [l] of labels)
                l.remove();
            labels = [];
            pickables = [];
            group = new T.Group();
            scene.add(group);
        }
        function rebuild() {
            if (!renderer)
                return;
            if (state.pieces && !state.pieces.some(p => p.selected)) {
                only = false;
                buttons['Section only'].setAttribute('aria-pressed', 'false');
            }
            disposeGroup();
            const horizontal = kind === 'washer', end = state.end ?? (kind === 'shell' ? 4 : M.tasks[kind].end), center = end / 2, profile = state.profile || (t => M.profile(kind, t));
            const maxR = Math.max(0.5, ...Array.from({ length: 33 }, (_, i) => profile(end * i / 32)[1]));
            const extent = Math.hypot(maxR, end / 2);
            fit = extent * 1.22 + 0.35;
            const color = 0x4389c9, orange = 0xe58a2c, green = 0x23866c;
            const start = sweep !== null ? 0 : cut ? Math.PI / 2 : 0, angle = sweep !== null ? Math.PI * 2 * sweep : cut ? Math.PI * 1.5 : Math.PI * 2;
            const pos = (t, r, a = 0) => new T.Vector3(...Mesh.position(t, r, a, horizontal, center));
            function material(col, opacity = 1) {
                return new T.MeshStandardMaterial({ color: col, roughness: .61, metalness: .03, side: T.DoubleSide, transparent: opacity < 1, opacity, depthWrite: opacity === 1 });
            }
            function solid(lo, hi, p, col, opacity = 1, steps = 32, index) {
                if (hi - lo < 1e-8)
                    return;
                const data = Mesh.sector({ lo, hi, profile: p, horizontal, center, start, angle, steps: fallback ? Math.min(steps, 18) : steps, radial: fallback ? 36 : 64 });
                const g = new T.BufferGeometry();
                g.setAttribute('position', new T.Float32BufferAttribute(data.positions, 3));
                g.setIndex(data.indices);
                g.computeVertexNormals();
                const mesh = new T.Mesh(g, material(col, opacity));
                group.add(mesh);
                if (index !== undefined) {
                    mesh.userData.piece = index;
                    pickables.push(mesh);
                }
                return mesh;
            }
            function line(points, col = green, dash = false) {
                const g = new T.BufferGeometry().setFromPoints(points);
                const m = dash ? new T.LineDashedMaterial({ color: col, dashSize: .18, gapSize: .10, depthTest: false }) : new T.LineBasicMaterial({ color: col, depthTest: false });
                const l = new T.Line(g, m);
                if (dash)
                    l.computeLineDistances();
                l.renderOrder = 5;
                group.add(l);
            }
            function label(text, p) {
                const l = make('span', text, 'rv-3d-label');
                host.append(l);
                labels.push([l, p]);
            }
            function circle(t, r, col) {
                if (r < 1e-8)
                    return;
                line(Array.from({ length: 81 }, (_, i) => pos(t, r, start + angle * i / 80)), col);
            }
            function flatRegion() {
                const verts = [], idx = [];
                for (let i = 0; i <= 48; i++) {
                    const t = end * i / 48, [r, R] = profile(t);
                    verts.push(...pos(t, r).toArray(), ...pos(t, R).toArray());
                    if (i) {
                        let j = i * 2;
                        idx.push(j - 2, j - 1, j, j, j - 1, j + 1);
                    }
                }
                const g = new T.BufferGeometry();
                g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
                g.setIndex(idx);
                g.computeVertexNormals();
                const mesh = new T.Mesh(g, material(0x42a993, .66));
                group.add(mesh);
                line(Array.from({ length: 49 }, (_, i) => {
                    const t = end * i / 48;
                    return pos(t, profile(t)[1]);
                }), green);
            }
            const segment = state.segment;
            if (state.construct) {
                if (segment) {
                    if (segment.type === 'shell') {
                        const r = segment.radius;
                        solid(segment.lo, segment.hi, () => [Math.max(0, r - .025), r + .025], orange, 1, 1);
                        line([pos(segment.lo, r), pos(segment.hi, r)], orange);
                        label('h', pos((segment.lo + segment.hi) / 2, r));
                    }
                    else {
                        const t = segment.t;
                        solid(t - .025, t + .025, () => [segment.inner, segment.outer], orange, 1, 1);
                        line([pos(t, segment.inner), pos(t, segment.outer)], orange);
                        label('Generating segment', pos(t, segment.outer));
                    }
                }
                if (plane)
                    flatRegion();
            }
            else if (state.pieces) {
                for (const p of state.pieces) {
                    if (only && !p.selected)
                        continue;
                    const col = p.selected ? orange : color, opacity = ghost ? .28 : 1;
                    if (kind === 'shell') {
                        const h = M.tasks.shell.upper(p.mid);
                        solid(0, h, () => [p.lo, p.hi], col, opacity, 1, p.index);
                        if (p.selected) {
                            circle(h, p.hi, orange);
                            label(`Piece ${p.index + 1}`, pos(h, p.hi, Math.PI / 4));
                        }
                    }
                    else {
                        const [r, R] = profile(p.mid);
                        solid(p.lo, p.hi, () => [r, R], col, opacity, 1, p.index);
                        if (p.selected) {
                            circle(p.hi, R, orange);
                            label(`Piece ${p.index + 1}`, pos(p.hi, R, Math.PI / 4));
                        }
                    }
                }
            }
            else {
                const sample = state.sample, has = sample !== undefined;
                if (!only || !has) {
                    if (state.bands) {
                        for (const b of state.bands) solid(b.lo, b.hi, () => [b.inner, b.outer], color, ghost ? .22 : has && !cut ? .32 : 1, 1);
                    } else solid(0, end, profile, color, ghost ? .22 : has && !cut ? .32 : 1);
                }
                if (plane)
                    flatRegion();
                if (has) {
                    if (kind === 'shell' && !state.compare && !state.profile) {
                        const r = sample, h = M.tasks.shell.upper(r);
                        solid(0, h, () => [Math.max(0, r - .035), r + .035], orange, .95, 1);
                        circle(h, r, orange);
                        line([pos(0, 0), pos(0, r)], orange);
                        line([pos(0, r), pos(h, r)], orange);
                        label('r', pos(0, r / 2));
                        label('h', pos(h / 2, r));
                    }
                    else {
                        const [r, R] = profile(sample);
                        solid(sample - .022, sample + .022, () => [r, R], orange, .95, 1);
                        circle(sample, R, orange);
                        circle(sample, r, orange);
                        line([pos(sample, 0), pos(sample, R)], orange);
                        label('R', pos(sample, R * .8));
                        if (r > 0) {
                            line([pos(sample, 0, Math.PI), pos(sample, r, Math.PI)], green);
                            label('r', pos(sample, r * .65, Math.PI));
                        }
                    }
                }
            }
            line([pos(-.65, 0), pos(end + .65, 0)], green, true);
            label(horizontal ? (state.profile ? 'x-axis' : 'y = −1') : 'y-axis', pos(end + .64, 0));
            if (Math.abs(lastExtent - fit) > .01) {
                lastExtent = fit;
                resize();
            }
            render();
            buttons['Section only'].disabled = state.construct || (!state.pieces && state.sample === undefined) || (!!state.pieces && !state.pieces.some(p => p.selected));
            if (buttons['Section only'].disabled && only) {
                only = false;
                buttons['Section only'].setAttribute('aria-pressed', 'false');
            }
            buttons['Show region'].disabled = !!state.pieces;
            buttons['Rotate region'].disabled = !!state.pieces || (state.construct && !segment);
            note.textContent = sweep !== null ? `Rotation: ${Math.round(sweep * 360)}°` : state.construct && !segment ? 'Select two endpoints on the plane to generate a 3D section.' : 'Drag to orbit · Scroll to zoom · Right-drag to pan.';
        }
        async function init() {
            if (started)
                return;
            started = true;
            status.textContent = 'Loading interactive 3D…';
            try {
                const [three, addon] = await load();
                T = three;
                try {
                    renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
                    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
                }
                catch (error) {
                    const { SVGRenderer } = await import('/vendor/three-addons/renderers/SVGRenderer.js');
                    renderer = new SVGRenderer();
                    renderer.setQuality('high');
                    renderer.setPrecision(2);
                    renderer.setClearColor(new T.Color(0xffffff), 0);
                    fallback = true;
                }
                renderer.domElement.setAttribute('aria-label', 'Interactive 3D solid; drag to orbit, scroll to zoom');
                renderer.domElement.setAttribute('tabindex', '0');
                renderer.domElement.classList.add('rv-3d-surface');
                host.replaceChildren(renderer.domElement);
                scene = new T.Scene();
                camera = new T.OrthographicCamera(-5, 5, 5, -5, .01, 200);
                controls = new addon.OrbitControls(camera, renderer.domElement);
                controls.enableDamping = false;
                controls.minZoom = .45;
                controls.maxZoom = 5;
                controls.addEventListener('change', render);
                scene.add(new T.HemisphereLight(0xffffff, 0x687d96, 2.1));
                const light = new T.DirectionalLight(0xffffff, 2.2);
                light.position.set(6, 9, 10);
                scene.add(light);
                const fill = new T.DirectionalLight(0xb8d9ff, 1);
                fill.position.set(-6, 2, -6);
                scene.add(fill);
                group = new T.Group();
                scene.add(group);
                for (const b of Object.values(buttons))
                    b.disabled = false;
                let down;
                const ray = new T.Raycaster();
                renderer.domElement.addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
                renderer.domElement.addEventListener('pointerup', e => {
                    if (e.button !== 0 || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || !state.onPick)
                        return;
                    const b = renderer.domElement.getBoundingClientRect();
                    ray.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), camera);
                    scene.updateMatrixWorld(true);
                    const hit = ray.intersectObjects(pickables)[0];
                    if (hit)
                        state.onPick(hit.object.userData.piece);
                });
                renderer.domElement.addEventListener('keydown', e => {
                    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key))
                        return;
                    e.preventDefault();
                    const p = camera.position.clone().sub(controls.target), s = new T.Spherical().setFromVector3(p);
                    s.theta += (e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0) * .16;
                    s.phi = Math.max(.05, Math.min(Math.PI - .05, s.phi + (e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0) * .16));
                    camera.position.copy(new T.Vector3().setFromSpherical(s).add(controls.target));
                    controls.update();
                });
                rebuild();
                reset();
                new ResizeObserver(resize).observe(host);
                host.dataset.engine = fallback ? 'three-svg' : 'webgl';
                if (fallback) {
                    const flag = make('span', '3D compatibility mode', 'rv-engine-label');
                    host.append(flag);
                }
            }
            catch (e) {
                renderer?.dispose?.();
                renderer = null;
                host.replaceChildren(make('p', '3D view could not load. Reload the page and ensure the Three.js dependency is installed. The plane diagram and calculations remain available.', 'rv-render-status'));
                host.dataset.engine = 'unavailable';
                console.warn('Revolution WebGL:', e);
            }
        }
        const observer = new IntersectionObserver(entries => {
            if (entries.some(e => e.isIntersecting)) {
                observer.disconnect();
                init();
            }
        }, { rootMargin: '100px' });
        observer.observe(host);
        return { root, update(next) {
                state = { ...next };
                rebuild();
            } };
    };
})();
