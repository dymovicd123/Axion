(function () {
    'use strict';
    const M = window.RatesModel, W = window.WorkshopMath;
    const $ = id => document.getElementById(id);
    const fmt = n => String(Number(n.toFixed(4))).replace('-', '−');
    const signed = n => (n > 0 ? '+' : '') + fmt(n);
    const line = (x1, y1, x2, y2, style) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${style}"/>`;
    const dot = (x, y, style, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" class="${style}"/>`;
    const text = (x, y, v, anchor = 'middle', style = 'tick') => `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${style}">${v}</text>`;
    let serial = 0;
    function graph({ domain, range, xticks, yticks, label, height = 190 }, layers) {
        const L = 43, R = 487, T = 24, B = height - 32, clip = 'rates-clip-' + (++serial);
        const x = v => L + (v - domain[0]) / (domain[1] - domain[0]) * (R - L);
        const y = v => B - (v - range[0]) / (range[1] - range[0]) * (B - T);
        const curve = (fn, style) => {
            let d = '', started = false;
            for (let i = 0; i <= 160; i++) {
                const t = domain[0] + i * (domain[1] - domain[0]) / 160, v = fn(t);
                if (!Number.isFinite(v)) {
                    started = false;
                    continue;
                }
                d += (started ? 'L' : 'M') + x(t).toFixed(2) + ' ' + Math.max(-2000, Math.min(2000, y(v))).toFixed(2);
                started = true;
            }
            return `<path d="${d}" class="${style}"/>`;
        };
        return `<svg viewBox="0 0 510 ${height}" role="img" aria-label="${label} versus time"><defs><clipPath id="${clip}"><rect x="${L}" y="${T}" width="${R - L}" height="${B - T}"/></clipPath></defs>${text(L, 14, label, 'start', 'axis-caption')}${xticks.map(t => line(x(t), T, x(t), B, 'grid') + text(x(t), B + 16, fmt(t))).join('')}${yticks.map(t => line(L, y(t), R, y(t), t === 0 ? 'axis' : 'grid') + text(L - 8, y(t) + 4, fmt(t), 'end')).join('')}${line(L, T, L, B, 'axis')}${line(L, B, R, B, 'axis')}${text(R, height - 2, 'x (s)', 'end', 'axis-caption')}<g clip-path="url(#${clip})">${layers({ x, y, curve })}</g></svg>`;
    }
    const posOpts = { domain: [-2, 2], range: [-9, 9], xticks: [-2, -1, 0, 1, 2], yticks: [-8, -4, 0, 4, 8], label: 'Position (m)', height: 211 };
    const rateOpts = { ...posOpts, range: [-3, 14], yticks: [0, 3, 6, 9, 12], label: 'Velocity (m/s)', height: 183 };
    const sumOpts = { domain: [0, 2], range: [2, 11], xticks: [0, .5, 1, 1.5, 2], yticks: [2, 4, 6, 8, 10], label: 'Position (m)', height: 250 };
    const vOpts = { ...sumOpts, range: [-3, 13], yticks: [-2, 0, 4, 8, 12], label: 'Velocity (m/s)', height: 150 };
    const aOpts = { ...sumOpts, range: [-7, 19], yticks: [-6, 0, 6, 12, 18], label: 'Acceleration (m/s²)', height: 150 };
    const inputMap = { 'power-rule': 'powerRule', 'sum-rule': 'sumRule', 'sum-value': 'sumValue', 'motion-rule': 'motionRule', 'motion-value': 'motionValue', 'test-rule': 'testRule', 'test-height': 'testHeight', 'test-slope': 'testSlope', 'test-accel': 'testAccel' };
    const chapters = ['power', 'sum', 'motion', 'assessment'];
    const defaults = { chapter: 'power', powerTime: 1, recorded: [], powerRule: '', sumTime: .5, sumRule: '', sumValue: '', offset: null, motionTime: .75, motionRule: '', motionValue: '', behaviour: null, testRule: '', testHeight: '', testSlope: '', testAccel: '', reason: null, feedback: {}, solved: {}, report: null };
    function mount(api) {
        const storage = window.AxionStorage || localStorage, key = 'axion-notebook-rates-investigation';
        let restored = {};
        try {
            restored = JSON.parse(storage.getItem(key) || '{}') || {};
        }
        catch { }
        const s = { ...defaults, ...restored }, pending = new Set();
        let status = null, connection = '', frame = 0, playStart = 0;
        const persist = () => { try {
            storage.setItem(key, JSON.stringify(s));
        }
        catch { } };
        const functionFor = value => {
            const p = M.polynomial(value);
            return p ? t => W.evaluate(p, t) : null;
        };
        function say(id, message, correct = false) {
            const el = $(id);
            el.textContent = message || '';
            el.dataset.kind = correct ? 'ok' : 'try';
        }
        function showFeedback(id) {
            const f = s.feedback[id];
            say(id + '-feedback', f?.feedback, f?.correct);
        }
        function invalidate(ch) {
            if (ch === 'assessment')
                s.report = null;
            else
                delete s.feedback[ch];
            persist();
        }
        function showPower() {
            const t = s.powerTime, v = M.cubicRate(t), p = M.cubic(t), prediction = functionFor(s.powerRule);
            $('power-position').innerHTML = graph(posOpts, ({ x, y, curve }) => curve(M.cubic, 'trace') + curve(u => p + v * (u - t), 'candidate') + dot(x(t), y(p), 'trace-point', 6));
            $('power-rate').innerHTML = graph(rateOpts, ({ x, y, curve }) => (prediction ? curve(prediction, 'proposal') : '') + s.recorded.map(u => dot(x(u), y(M.cubicRate(u)), 'trace-point')).join('') + line(x(t), y(-3), x(t), y(14), 'ruler'));
            $('power-reading').textContent = `At x=${fmt(t)} s: position ${fmt(p)} m; tangent slope ${fmt(v)} m/s.`;
            $('power-evidence').innerHTML = s.recorded.length ? s.recorded.slice().sort((a, b) => a - b).map(u => `<tr><td>${fmt(u)}</td><td>${fmt(M.cubicRate(u))}</td></tr>`).join('') : '<tr><td colspan="2">Record slopes to plot evidence below the position graph.</td></tr>';
            $('power-preview').textContent = s.powerRule ? (prediction ? `Your rule predicts ${fmt(prediction(t))} m/s at x=${fmt(t)}. Compare with the measured slope ${fmt(v)}.` : 'Use a polynomial in x. Example: 2*x^2 + 1.') : 'Enter a formula to draw your predicted velocity curve.';
            showFeedback('power');
        }
        function showSum() {
            const t = s.sumTime, p = M.position(t), v = M.velocity(t), prediction = functionFor(s.sumRule);
            $('sum-position').innerHTML = graph(sumOpts, ({ x, y, curve }) => curve(M.position, 'trace') + curve(u => M.position(u) + 2, 'candidate') + curve(u => p + v * (u - t), 'proposal') + curve(u => p + 2 + v * (u - t), 'proposal') + dot(x(t), y(p), 'trace-point') + dot(x(t), y(p + 2), 'amber-point'));
            $('sum-reading').textContent = `At x=${fmt(t)} s: A reads ${fmt(p)} m; B reads ${fmt(p + 2)} m. Both tangent slopes are ${signed(v)} m/s.`;
            $('sum-terms').innerHTML = [['2x³', 6 * t * t], ['−3x²', -6 * t], ['4', 0]].map(([a, b]) => `<tr><td>${a}</td><td>${signed(b)}</td></tr>`).join('');
            $('sum-preview').textContent = s.sumRule ? (prediction ? `Your formula at 0.5 s gives ${fmt(prediction(.5))} m/s.` : 'Use a polynomial in x.') : 'Build a rule for all times, then substitute 0.5.';
            showFeedback('sum');
        }
        function showMotion() {
            const t = s.motionTime, p = M.position(t), v = M.velocity(t), a = M.acceleration(t), prediction = functionFor(s.motionRule), px = p => 48 + (p - 2.5) * 83;
            const points = [3, 4, 5, 6, 7, 8];
            const vector = Math.abs(v) < .001 ? '' : `<path d="M${px(p)} 28h${Math.sign(v) * Math.min(55, 16 + Math.abs(v) * 4)}" stroke="var(--studio-accent)" stroke-width="3" marker-end="url(#cart-arrow)"/>`;
            $('motion-rail').innerHTML = `<svg viewBox="0 0 565 105" role="img" aria-label="Cart at ${fmt(p)} metres, velocity ${fmt(v)} metres per second"><defs><marker id="cart-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3L0 6Z" fill="var(--studio-accent)"/></marker></defs>${line(35, 76, 555, 76, 'rail')}${points.map(q => line(px(q), 76, px(q), 83, 'axis') + text(px(q), 100, fmt(q))).join('')}${vector}<g transform="translate(${px(p)} 67)"><rect x="-19" y="-19" width="38" height="17" rx="4" class="cart-body"/><rect x="-10" y="-16" width="20" height="7" class="cart-window"/>${dot(-12, 3, 'wheel', 5)}${dot(12, 3, 'wheel', 5)}</g></svg>`;
            $('motion-velocity').innerHTML = graph(vOpts, ({ x, y, curve }) => curve(M.velocity, 'trace') + curve(u => v + a * (u - t), 'candidate') + line(x(t), y(-3), x(t), y(13), 'ruler') + dot(x(t), y(v), 'trace-point'));
            $('motion-acceleration').innerHTML = graph(aOpts, ({ x, y, curve }) => (prediction ? curve(prediction, 'proposal') : '') + line(x(t), y(-7), x(t), y(19), 'ruler') + dot(x(t), y(a), 'amber-point'));
            $('motion-reading').textContent = `x=${fmt(t)} s · position ${fmt(p)} m · velocity ${signed(v)} m/s. The orange tangent on the velocity graph has slope ${signed(a)} m/s².`;
            $('motion-preview').textContent = s.motionRule ? (prediction ? `Your rule gives ${fmt(prediction(.75))} m/s² at 0.75 s.` : 'Use a polynomial in x.') : 'Use the velocity graph’s slope, rather than its height.';
            showFeedback('motion');
        }
        function showReport() {
            for (const id of ['differentiate', 'value', 'acceleration']) {
                const r = s.report?.results?.find(v => v.id === id);
                say(id + '-feedback', r?.feedback, r?.correct);
            }
            say('assessment-feedback', s.report ? s.report.passed ? 'Accepted. You can now use derivatives as functions, combine terms and interpret the second derivative.' : `${s.report.score}/3 accepted. Revise the answers that need another look.` : '', s.report?.passed);
        }
        const draws = { power: showPower, sum: showSum, motion: showMotion, assessment: showReport };
        function choices() { document.querySelectorAll('[data-choice] button').forEach(b => b.setAttribute('aria-pressed', String(s[b.closest('[data-choice]').dataset.choice] === b.dataset.value))); }
        function progress() {
            const done = chapters.slice(0, 3).map(id => Boolean(status?.practice?.[id]?.solved || s.solved[id]));
            done.push(Boolean(status?.latestAssessment?.passed || s.report?.passed));
            document.querySelectorAll('.invest-map a').forEach((a, i) => {
                a.classList.toggle('finished', done[i]);
                a.querySelector('.chapter-no').textContent = done[i] ? '✓' : String(i + 1);
            });
            $('rates-progress').textContent = connection || `${done.slice(0, 3).filter(Boolean).length}/3 investigations · ${done[3] ? 'Transfer passed' : 'Transfer open'}`;
        }
        function stop() {
            if (frame)
                cancelAnimationFrame(frame);
            frame = 0;
            $('play-motion').textContent = 'Play from start (½ speed)';
        }
        function chapter(id, focus = false) {
            if (!chapters.includes(id))
                id = 'power';
            stop();
            s.chapter = id;
            persist();
            for (const ch of chapters)
                $(ch).hidden = ch !== id;
            document.querySelectorAll('.invest-map a').forEach(a => { if (a.hash === '#' + id)
                a.setAttribute('aria-current', 'step');
            else
                a.removeAttribute('aria-current'); });
            draws[id]();
            choices();
            progress();
            if (focus)
                $(id).scrollIntoView({ block: 'start' });
        }
        for (const [id, field] of Object.entries(inputMap)) {
            const input = $(id);
            input.value = s[field] || '';
            input.addEventListener('input', () => {
                s[field] = input.value;
                invalidate(s.chapter);
                draws[s.chapter]();
            });
        }
        for (const id of ['power', 'sum', 'motion']) {
            const input = $(id + '-time');
            input.value = s[id + 'Time'];
            input.addEventListener('input', () => {
                if (id === 'motion')
                    stop();
                s[id + 'Time'] = Number(input.value);
                persist();
                draws[id]();
            });
        }
        $('record-power').onclick = () => {
            if (!s.recorded.includes(s.powerTime)) {
                s.recorded.push(s.powerTime);
                persist();
            }
            showPower();
        };
        $('focus-motion').onclick = () => {
            stop();
            s.motionTime = .75;
            $('motion-time').value = .75;
            persist();
            showMotion();
        };
        $('play-motion').onclick = () => {
            if (frame) {
                stop();
                persist();
                return;
            }
            playStart = performance.now();
            $('play-motion').textContent = 'Pause';
            function tick(now) {
                s.motionTime = Math.min(2, (now - playStart) / 2000);
                $('motion-time').value = s.motionTime;
                showMotion();
                if (s.motionTime < 2)
                    frame = requestAnimationFrame(tick);
                else {
                    stop();
                    persist();
                }
            }
            frame = requestAnimationFrame(tick);
        };
        document.querySelectorAll('[data-choice] button').forEach(b => b.onclick = () => {
            const field = b.closest('[data-choice]').dataset.choice;
            s[field] = b.dataset.value;
            invalidate(s.chapter);
            choices();
            draws[s.chapter]();
        });
        function answers(id) {
            if (id === 'power')
                return { derivative: s.powerRule };
            if (id === 'sum')
                return { derivative: s.sumRule, slope: s.sumValue, offset: s.offset };
            return { acceleration: s.motionRule, value: s.motionValue, behaviour: s.behaviour };
        }
        async function check(id, button) {
            if (pending.has(id))
                return;
            const answer = { ...answers(id), format: 'rates-investigation' };
            if (Object.values(answer).some(v => v === null || !String(v).trim())) {
                say(id + '-feedback', 'Complete the formula and the decision first.');
                return;
            }
            pending.add(id);
            button.disabled = true;
            try {
                const result = await api('/practice', { id, answer });
                if (result.status)
                    status = result.status;
                if (result.correct)
                    s.solved[id] = true;
                if (JSON.stringify(answer) === JSON.stringify({ ...answers(id), format: 'rates-investigation' }))
                    s.feedback[id] = { correct: result.correct, feedback: result.feedback };
                persist();
                draws[s.chapter]();
                progress();
            }
            catch {
                say(id + '-feedback', 'Your work is saved locally for this page. Could not check with the server; try again.');
            }
            finally {
                pending.delete(id);
                button.disabled = false;
            }
        }
        document.querySelectorAll('[data-check]').forEach(b => b.onclick = () => check(b.dataset.check, b));
        function reportAnswers() { return { differentiate: { expression: s.testRule }, value: { height: s.testHeight, slope: s.testSlope }, acceleration: { answer: s.testAccel, reason: s.reason, format: 'rates-investigation' } }; }
        $('submit-rates').onclick = async () => {
            const button = $('submit-rates');
            if (button.disabled)
                return;
            const answers = reportAnswers();
            if (Object.values(answers).some(a => Object.values(a).some(v => v === null || !String(v).trim()))) {
                say('assessment-feedback', 'Complete all three problems before submitting.');
                return;
            }
            button.disabled = true;
            try {
                const r = await api('/assessment', { answers });
                if (r.status)
                    status = r.status;
                if (JSON.stringify(answers) === JSON.stringify(reportAnswers()))
                    s.report = { passed: r.passed, score: r.score, results: r.results.map(x => ({ id: x.id, correct: x.correct, feedback: x.correct ? x.feedback : x.diagnostic || x.hint || 'Check your calculation.' })) };
                persist();
                showReport();
                progress();
            }
            catch {
                say('assessment-feedback', 'Could not check the report. Try again.');
            }
            finally {
                button.disabled = false;
            }
        };
        window.addEventListener('hashchange', () => chapter(location.hash.slice(1), true));
        chapter(location.hash.slice(1) || s.chapter);
        api().then(r => {
            status = r;
            progress();
        }).catch(() => {
            connection = 'Account progress unavailable. Reload to reconnect.';
            progress();
        });
    }
    window.RatesLesson = { mount };
})();
