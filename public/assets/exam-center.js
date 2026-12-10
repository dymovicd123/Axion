(function () {
    const topics = { quadratic: 'Quadratic functions', limits: 'Limits and continuity', derivative: 'Differential calculus', integral: 'Integral calculus', plane: 'Plane geometry', vectors: 'Vectors and coordinates', stereo: 'Solid geometry', curved: 'Curved solids' };
    const app = document.getElementById('exam-app'), print = document.getElementById('exam-print');
    const el = (tag, cls, text) => {
        const n = document.createElement(tag);
        if (cls)
            n.className = cls;
        if (text !== undefined)
            n.textContent = text;
        return n;
    };
    const btn = (text, fn, primary = false) => {
        const b = el('button', primary ? 'primary' : 'secondary', text);
        b.type = 'button';
        b.onclick = fn;
        return b;
    };
    const link = (text, href) => {
        const a = el('a', 'exam-link', text);
        a.href = href;
        return a;
    };
    function formMath(text, vector = false) {
        text = String(text);
        if (!/^(lim|int):/.test(text))
            return MathField.display(text, vector || text.includes('⟨'));
        const parts = text.split(':'), ns = 'http://www.w3.org/1998/Math/MathML';
        function node(name, children) {
            const n = document.createElementNS(ns, name);
            if (typeof children === 'string')
                n.textContent = children;
            else
                n.append(...children);
            return n;
        }
        const expression = s => NotebookNotation.display(s).firstElementChild;
        const math = node('math', []);
        math.classList.add('exam-notation');
        if (parts[0] === 'lim') {
            const under = node('mrow', [node('mi', 'x'), node('mo', '→'), expression(parts[1])]);
            math.append(node('mrow', [node('munder', [node('mi', 'lim'), under]), expression(parts[2])]));
            math.setAttribute('aria-label', `Limit as x approaches ${parts[1]} of ${parts[2]}`);
        }
        else {
            math.append(node('mrow', [node('msubsup', [node('mo', '∫'), expression(parts[1]), expression(parts[2])]), expression(parts[3]), node('mi', 'd'), node('mi', 'x')]));
            math.setAttribute('aria-label', `Integral from ${parts[1]} to ${parts[2]} of ${parts[3]} dx`);
        }
        return math;
    }
    function rich(host, text) {
        String(text).split(/(\[\[[\s\S]*?\]\])/).forEach(t => {
            if (t.startsWith('[[') && t.endsWith(']]'))
                host.append(formMath(t.slice(2, -2)));
            else
                host.append(document.createTextNode(t));
        });
        return host;
    }
    function paragraph(text, cls = '') {
        return rich(el('p', cls), text);
    }
    function date(ms) {
        return new Date(ms).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    }
    const key = e => e.id.slice(0, 8).toUpperCase();
    const modeName = m => ({ exam: 'Exam', worksheet: 'Worksheet', review: 'Targeted review', revision: 'Personal revision' })[m] || m;
    let current = null, index = 0, dirty = false, saving = null, saveTimer, timer, offset = 0, busy = false, history = [], handbook = null;
    let state = { subjects: new Set(['quadratic', 'limits', 'derivative', 'integral']), difficulty: 'mixed', count: 15, timed: true, mode: 'exam' };
    async function api(path = '', method = 'GET', body) {
        const r = await fetch('/api/exams' + path, { method, headers: { 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
        const data = await r.json();
        if (!r.ok)
            throw Error(data.error || 'Request failed.');
        return data;
    }
    const status = el('p', 'exam-status');
    status.setAttribute('role', 'status');
    function notice(text = '', error = false) {
        status.textContent = text;
        status.classList.toggle('bad', error);
    }
    function heading(title, sub) {
        const wrap = el('div', 'exam-heading');
        wrap.append(el('div', 'exam-kicker', 'AXION / EXAM CENTER'), el('h1', '', title), el('p', '', sub));
        return wrap;
    }
    function setPage(name) {
        const u = new URL(location.href);
        u.search = '';
        if (name)
            u.searchParams.set('view', name);
        if (current && name === 'session')
            u.searchParams.set('id', current.id);
        window.history.replaceState(null, '', u);
    }
    function layout(title, sub, active, body) {
        clearInterval(timer);
        app.replaceChildren();
        const side = el('aside', 'exam-sidebar');
        side.append(el('h2', '', 'Preparation'));
        for (const [name, label, fn] of [['create', 'New variant', () => home('exam')], ['worksheet', 'Printable worksheets', () => home('worksheet')], ['history', 'My variants', () => showHistory()], ['assignments', 'Assignments', () => showAssignments()], ['revision', 'Personal revision', () => showRevision()], ['handbook', 'Mathematical handbook', () => showHandbook()]]) {
            const b = btn(label, () => leave(fn));
            b.className = 'exam-side-btn' + (active === name ? ' active' : '');
            side.append(b);
        }
        side.append(el('p', 'exam-side-note', 'Your variants and working are saved in your account. Course progress stays separate.'));
        const main = el('div', 'exam-main');
        main.append(heading(title, sub), body, status);
        app.append(side, main);
        notice();
        return main;
    }
    function leave(fn) {
        if (busy)
            return;
        if (current && current.status === 'active' && (dirty || saving)) {
            flush().then(() => {
                if (!dirty)
                    fn();
            }).catch(e => notice(e.message, true));
        }
        else
            fn();
    }
    function selection() {
        const p = el('div', 'exam-config');
        const section = (title, caption) => {
            const s = el('section', 'exam-config-section');
            s.append(el('h2', '', title), el('p', 'exam-muted', caption));
            p.append(s);
            return s;
        };
        const s = section('1. Select topics', 'Questions are distributed across selected topics.');
        const choices = el('div', 'exam-topic-grid');
        for (const [id, label] of Object.entries(topics)) {
            const l = el('label', 'exam-topic-option');
            const c = el('input');
            c.type = 'checkbox';
            c.checked = state.subjects.has(id);
            c.onchange = () => {
                if (c.checked)
                    state.subjects.add(id);
                else
                    state.subjects.delete(id);
                refresh();
            };
            l.append(c, el('span', '', label));
            choices.append(l);
        }
        s.append(choices);
        const selection = el('div', 'exam-actions');
        selection.append(btn('Select all', () => {
            state.subjects = new Set(Object.keys(topics));
            choices.querySelectorAll('input').forEach(c => c.checked = true);
            refresh();
        }), btn('Clear selection', () => {
            state.subjects.clear();
            choices.querySelectorAll('input').forEach(c => c.checked = false);
            refresh();
        }));
        s.append(selection);
        const options = section('2. Configure variant', 'Foundation practises core rules; Standard combines steps. Mixed includes both.');
        const fields = el('div', 'exam-config-fields');
        function select(label, values, value, change) {
            const l = el('label', 'exam-field', label), sel = el('select');
            for (const [v, t] of values) {
                const o = el('option', '', t);
                o.value = v;
                sel.append(o);
            }
            sel.value = String(value);
            sel.onchange = () => {
                change(sel.value);
                refresh();
            };
            l.append(sel);
            fields.append(l);
        }
        select('Difficulty', [['foundation', 'Foundation'], ['standard', 'Standard'], ['mixed', 'Mixed']], state.difficulty, v => state.difficulty = v);
        select('Number of questions', [[10, '10 questions'], [15, '15 questions'], [25, '25 questions']], state.count, v => state.count = Number(v));
        if (state.mode === 'exam') {
            select('Time limit', [['true', '3 minutes per question'], ['false', 'No time limit']], state.timed, v => state.timed = v === 'true');
        }
        options.append(fields);
        const bottom = el('div', 'exam-create-bottom'), info = el('div'), start = btn(state.mode === 'exam' ? 'Generate & start exam' : 'Generate worksheet', async () => {
            if (busy)
                return;
            busy = true;
            start.disabled = true;
            notice('Generating variant…');
            try {
                const result = await api('', 'POST', { subjects: [...state.subjects], difficulty: state.difficulty, count: state.count, timed: state.timed, mode: state.mode });
                openSession(result);
            }
            catch (e) {
                notice(e.message, true);
            }
            finally {
                busy = false;
                start.disabled = false;
            }
        }, true);
        bottom.append(info, start);
        p.append(bottom);
        function refresh() {
            info.replaceChildren(el('strong', '', `${state.count} questions · ${state.subjects.size} topics`), el('p', 'exam-muted', state.mode === 'exam' && state.timed ? `${state.count * 3} minutes · starts immediately` : 'No time limit'));
            start.disabled = state.subjects.size === 0 || busy;
        }
        refresh();
        return p;
    }
    function home(mode = 'exam') {
        app.className = 'exam-shell';
        current = null;
        state.mode = mode;
        setPage(mode === 'worksheet' ? 'worksheet' : '');
        layout(mode === 'worksheet' ? 'Create a worksheet' : 'Prepare for your next exam', mode === 'worksheet' ? 'Generate a printable variant, solve on paper and check the same questions online.' : 'Choose the topics and difficulty. Each attempt generates fresh mathematical conditions.', mode === 'worksheet' ? 'worksheet' : 'create', selection());
    }
    async function showHistory() {
        app.className = 'exam-shell';
        current = null;
        setPage('history');
        const body = el('div', 'exam-history');
        layout('My variants', 'Resume unfinished work or revisit a completed report.', 'history', body);
        try {
            history = await api();
            body.replaceChildren();
            if (!history.length) {
                body.append(el('p', 'exam-muted', 'No variants yet.'), btn('Create your first exam', () => home(), true));
                return;
            }
            for (const e of history) {
                const card = el('article', 'exam-history-row');
                const info = el('div');
                info.append(el('h3', '', e.assignment ? e.assignment.title : `${modeName(e.mode)} · ${key(e)}`), el('p', 'exam-muted', `${e.assignment ? 'Assignment · ' : ''}${date(e.createdAt)} · ${e.count} questions · ${e.subjects.map(s => topics[s]).join(', ')}`));
                const result = el('div', 'exam-history-score', e.status === 'submitted' ? `${e.score.correct}/${e.score.total}` : `${e.answered}/${e.count} answered`);
                const actions = el('div', 'exam-actions');
                actions.append(btn(e.status === 'submitted' ? 'View report' : 'Resume', async () => {
                    try {
                        openSession(await api('/' + e.id));
                    }
                    catch (err) {
                        notice(err.message, true);
                    }
                }, true), btn('Delete', async () => {
                    if (!confirm(e.assignment ? 'Delete your attempt and its report? You can start again only if the assignment is still open.' : 'Delete this variant and its report?'))
                        return;
                    try {
                        await api('/' + e.id, 'DELETE');
                        await showHistory();
                    }
                    catch (err) {
                        notice(err.message, true);
                    }
                }));
                if (!e.assignment && e.mode !== 'revision') actions.prepend(btn('Send / share variant', () => shareVariant(e)));
                card.append(info, result, actions);
                body.append(card);
            }
        }
        catch (e) {
            notice(e.message, true);
        }
    }
    function assignmentLink(code) {
        const url = new URL('exam-center.html', location.href);
        url.searchParams.set('assignment', code);
        return url.href;
    }
    function assignmentMeta(a) {
        return `${modeName(a.mode)} · ${a.count} questions · ${a.difficulty} · ${a.minutes === null ? 'Untimed' : a.minutes + ' min'}`;
    }
    async function copyValue(value, field) {
        try {
            await navigator.clipboard.writeText(value);
            notice('Copied to clipboard.');
        } catch (_) {
            field.focus(); field.select();
            notice('Copy the selected text using Ctrl+C or your device’s copy command.');
        }
    }
    function copyField(label, value) {
        const group = el('div', 'assignment-copy');
        const field = el('input'); field.type = 'text'; field.readOnly = true;
        field.value = value; field.setAttribute('aria-label', label);
        const wrap = el('label', 'exam-field', label); wrap.append(field);
        group.append(wrap, btn('Copy', () => copyValue(value, field)));
        return group;
    }
    function shareVariant(e) {
        app.className = 'exam-shell';
        current = null;
        const body = el('section', 'exam-config assignment-card');
        layout('Share a variant', 'Make an independent copy of these exact questions available to other Axion accounts.', 'assignments', body);
        setPage('assignments');
        const l = el('label', 'exam-field', 'Assignment title'), input = el('input');
        input.type = 'text'; input.maxLength = 100; input.value = `Mathematics ${modeName(e.mode).toLowerCase()} · ${key(e)}`;
        l.append(input);
        body.append(el('h2', '', `${e.count} questions · ${e.difficulty}`), el('p', 'exam-muted', e.subjects.map(s => topics[s]).join(' · ')), l,
            el('p', 'exam-muted', 'The original questions and time limit are preserved. Your answers, marks and results stay private. Recipients need an account on this Axion server.'));
        const selected = new Map();
        const picker = el('section', 'assignment-picker');
        const searchForm = el('form', 'assignment-code-form');
        const searchLabel = el('label', 'exam-field', 'Find an Axion account');
        const search = el('input'); search.type = 'search'; search.placeholder = 'Enter @username';
        search.maxLength = 33; search.autocomplete = 'off'; search.spellcheck = false;
        searchLabel.append(search);
        const find = btn('Search', () => {}); find.type = 'submit'; find.onclick = null;
        searchForm.append(searchLabel, find);
        const results = el('div', 'assignment-search-results'); results.setAttribute('aria-live', 'polite');
        const chosen = el('div', 'assignment-selected');
        picker.append(el('h3', '', 'Send to accounts'), el('p', 'exam-muted', 'Search by username and select up to 20 recipients. They will receive the assignment inside Axion.'), searchForm, results, chosen);
        body.append(picker);
        const actions = el('div', 'exam-actions');
        const send = btn('Send assignment', () => deliver(true), true);
        const create = btn('Create share link instead', () => deliver(false));
        function renderSelected() {
            chosen.replaceChildren(el('h3', '', `Recipients (${selected.size})`));
            if (!selected.size) chosen.append(el('p', 'exam-muted', 'No accounts selected.'));
            for (const u of selected.values()) {
                const row = el('div', 'assignment-person');
                row.append(el('span', '', `${u.displayName} · @${u.username}`), btn('Remove', () => { selected.delete(u.username); renderSelected(); }));
                chosen.append(row);
            }
            send.disabled = busy || !selected.size;
        }
        searchForm.onsubmit = async event => {
            event.preventDefault();
            if (find.disabled || busy) return;
            const q = search.value.trim().replace(/^@/, '').toLowerCase();
            if (!/^[a-z0-9_]{3,32}$/.test(q)) { results.replaceChildren(el('p', 'exam-muted', 'Enter at least 3 username characters.')); return; }
            find.disabled = true; results.replaceChildren(el('p', 'exam-muted', 'Searching…'));
            try {
                const accounts = await api('/assignments/recipients?q=' + encodeURIComponent(q));
                if (!body.isConnected) return;
                results.replaceChildren();
                if (!accounts.length) results.append(el('p', 'exam-muted', 'No matching accounts. Check the username.'));
                for (const u of accounts) {
                    const row = el('div', 'assignment-person');
                    const add = btn('Add', () => {
                        if (selected.size >= 20 && !selected.has(u.username)) { notice('Choose at most 20 recipients.', true); return; }
                        selected.set(u.username, u); renderSelected();
                    });
                    row.append(el('span', '', `${u.displayName} · @${u.username}`), add); results.append(row);
                }
            } catch (err) { results.replaceChildren(el('p', 'exam-muted', err.message)); }
            finally { find.disabled = false; }
        };
        async function deliver(direct) {
            if (busy || (direct && !selected.size)) return;
            if (!direct && selected.size && !confirm('Create an open link instead? Selected accounts will not receive it directly.')) return;
            busy = true; send.disabled = true; create.disabled = true;
            try {
                const a = await api('/' + e.id + '/share', 'POST', { title: input.value, ...(direct ? { recipients: [...selected.keys()] } : {}) });
                body.replaceChildren(el('h2', '', a.title), el('p', 'exam-muted', assignmentMeta(a)));
                if (direct) {
                    body.append(el('h3', '', `Sent to ${a.recipients.length} account${a.recipients.length === 1 ? '' : 's'}`));
                    for (const u of a.recipients) body.append(el('p', '', `${u.displayName} · @${u.username}`));
                    body.append(el('p', 'exam-muted', 'Your recipients can open the assignment from Received in their Exam Center.'));
                } else body.append(copyField('Assignment code', a.code), copyField('Share link', assignmentLink(a.code)), el('p', 'exam-muted', 'Anyone with an Axion account and this link can start an attempt.'));
                body.append(btn('Manage assignments', () => showAssignments(), true));
                notice(direct ? 'Assignment sent.' : 'Assignment link created.');
            } catch (err) { notice(err.message, true); }
            finally { busy = false; send.disabled = !selected.size; create.disabled = false; }
        }
        actions.append(btn('Back to my variants', () => leave(showHistory)), send, create); body.append(actions);
        renderSelected();
    }
    async function showAssignments(initialCode = '') {
        app.className = 'exam-shell'; current = null; setPage('assignments');
        const body = el('div', 'assignment-page');
        layout('Assignments', 'Share exact variants or solve a set of questions shared with you.', 'assignments', body);
        if (initialCode) {
            const url = new URL(location.href); url.searchParams.set('assignment', initialCode);
            window.history.replaceState(null, '', url);
        }
        const join = el('details', 'exam-config assignment-card assignment-link-panel');
        join.open = !!initialCode;
        const form = el('form', 'assignment-code-form');
        const l = el('label', 'exam-field', 'Assignment code or link'), code = el('input');
        code.type = 'text'; code.placeholder = 'Paste a code or share link'; code.value = initialCode; code.maxLength = 2048; code.autocomplete = 'off'; code.spellcheck = false; l.append(code);
        const lookup = btn('Find assignment', () => {}, true); lookup.type = 'submit'; lookup.onclick = null;
        form.append(l, lookup);
        const preview = el('div', 'assignment-preview');
        join.append(el('summary', '', 'Join using a code or link'), el('p', 'exam-muted', 'Preview the settings before starting. A timed attempt begins only when you select Start.'), form, preview);
        const shared = el('section', 'exam-config assignment-card'), joined = el('section', 'exam-config assignment-card');
        shared.append(el('h2', '', 'Shared by you'), el('p', 'exam-muted', 'Loading…'));
        joined.append(el('h2', '', 'Joined assignments'), el('p', 'exam-muted', 'Loading…'));
        const received = el('section', 'exam-config assignment-card');
        received.append(el('h2', '', 'Received'), el('p', 'exam-muted', 'Loading…'));
        body.append(received, shared, joined, join);
        function readCode(value) {
            let c = value.trim();
            if (c.includes('://')) { try { c = new URL(c).searchParams.get('assignment') || ''; } catch (_) { c = ''; } }
            c = c.toUpperCase();
            if (!/^[0-9A-F]{24}$/.test(c)) throw Error('Enter a valid assignment code or link.');
            return c;
        }
        async function start(a) {
            if (busy) return;
            busy = true;
            try { const e = await api('/assignments/' + a.code + '/join', 'POST', {}); window.dispatchEvent(new Event('axion-assignments-changed')); openSession(e); }
            catch (err) { notice(err.message, true); }
            finally { busy = false; }
        }
        async function find() {
            if (busy) return;
            busy = true; lookup.disabled = true; preview.replaceChildren(); notice();
            try {
                const c = readCode(code.value);
                const a = await api('/assignments/' + c);
                if (!body.isConnected) return;
                const card = el('div', 'assignment-preview-card');
                card.append(el('h3', '', a.title), el('p', 'exam-muted', assignmentMeta(a)), el('p', 'exam-muted', a.subjects.map(s => topics[s]).join(' · ')));
                if (a.revoked) card.append(el('p', 'exam-muted', 'Closed to new attempts.'));
                if (a.attemptId || !a.revoked) card.append(btn(a.attemptId ? 'Open your attempt' : 'Start assignment', () => start(a), true));
                preview.append(card);
            } catch (err) { notice(err.message, true); }
            finally { busy = false; lookup.disabled = false; }
        }
        form.onsubmit = event => { event.preventDefault(); find(); };
        function entry(a, own) {
            const item = el('article', 'assignment-entry');
            item.append(el('h3', '', a.title), el('p', 'exam-muted', assignmentMeta(a) + (a.revoked ? ' · Closed' : ' · Open')));
            const actions = el('div', 'exam-actions');
            if (own) {
                if (a.direct) {
                    const people = el('div', 'assignment-selected');
                    people.append(el('h3', '', 'Recipients'));
                    for (const u of a.recipients || []) {
                        const person = el('div', 'assignment-person');
                        person.append(el('span', '', `${u.displayName} · @${u.username}`), el('span', 'assignment-state', ({pending:'Not started',started:'In progress',completed:'Completed',closed:'Closed'})[u.status] || u.status));
                        people.append(person);
                    }
                    item.append(people);
                }
                if (!a.revoked) {
                    if (!a.direct) item.append(copyField('Assignment code', a.code), copyField('Share link', assignmentLink(a.code)));
                    actions.append(btn('Close access', async () => {
                        if (busy || !confirm('Close this assignment to new attempts? Existing attempts remain available.')) return;
                        busy = true;
                        try { await api('/assignments/' + a.code + '/close', 'POST', {}); await load(); notice('Assignment closed.'); }
                        catch (err) { notice(err.message, true); }
                        finally { busy = false; }
                    }));
                }
                if (!a.direct && (!a.revoked || a.attemptId)) actions.append(btn(a.attemptId ? 'Open your attempt' : 'Try assignment', () => start(a)));
            } else {
                if (a.sender) item.append(el('p', 'exam-muted', `From ${a.sender.displayName} · @${a.sender.username}`));
                if (a.direct) item.append(el('span', 'assignment-state', ({pending:'Not started',started:'In progress',completed:'Completed',closed:'Closed'})[a.attemptStatus] || 'Not started'));
                if (a.attemptId || !a.revoked) actions.append(btn(a.attemptId ? (a.attemptStatus === 'completed' ? 'View results' : 'Resume assignment') : 'Start assignment', () => start(a), true));
                else item.append(el('p', 'exam-muted', 'Closed by the sender.'));
            }
            item.append(actions); return item;
        }
        async function load() {
            try {
                const [list, inbox] = await Promise.all([api('/assignments'), api('/assignments/inbox')]);
                if (!body.isConnected) return;
                received.replaceChildren(el('h2', '', 'Received'), el('p', 'exam-muted', 'Assignments sent to your account. The timer starts only when you start the assignment.'), btn('Refresh', () => load()));
                if (!inbox.length) received.append(el('p', 'exam-muted', 'No assignments received yet.'));
                inbox.forEach(a => received.append(entry(a, false)));
                shared.replaceChildren(el('h2', '', 'Sent and shared'), el('p', 'exam-muted', 'Send an original variant to Axion accounts or create a share link from My variants.'));
                shared.append(btn('Go to my variants', () => leave(showHistory)));
                if (!list.shared.length) shared.append(el('p', 'exam-muted', 'No shared assignments yet.'));
                list.shared.forEach(a => shared.append(entry(a, true)));
                joined.replaceChildren(el('h2', '', 'Joined assignments'));
                const others = list.joined.filter(a => !a.owner && !a.direct);
                if (!others.length) joined.append(el('p', 'exam-muted', 'Assignments you start using a code will appear here.'));
                others.forEach(a => joined.append(entry(a, false)));
            } catch (err) { notice(err.message, true); }
        }
        await load();
        if (initialCode && body.isConnected) await find();
    }
    async function showHandbook() {
        const initialTopic = new URLSearchParams(location.search).get('topic');
        current = null;
        setPage('handbook');
        const body = el('div', 'exam-handbook');
        layout('Mathematical handbook', 'Find a rule, read a worked example and jump to the corresponding lesson.', 'handbook', body);
        try {
            handbook = handbook || await api('/handbook');
            const controls = el('div', 'exam-hand-controls'), search = el('input');
            search.type = 'search';
            search.placeholder = 'Search rules, e.g. tangent or substitution';
            search.setAttribute('aria-label', 'Search handbook');
            const sel = el('select');
            for (const [v, t] of [['all', 'All topics'], ...Object.entries(topics)]) {
                const o = el('option', '', t);
                o.value = v;
                sel.append(o);
            }
            sel.setAttribute('aria-label', 'Filter topics');
            if (initialTopic && topics[initialTopic])
                sel.value = initialTopic;
            controls.append(search, sel);
            const list = el('div', 'exam-hand-list');
            body.append(controls, list);
            function refresh() {
                list.replaceChildren();
                const q = search.value.trim().toLowerCase();
                for (const e of handbook.entries.filter(e => (sel.value === 'all' || e.topic === sel.value) && (`${e.title} ${e.rule} ${topics[e.topic]}`).toLowerCase().includes(q))) {
                    const article = el('article', 'exam-hand-entry');
                    article.append(el('p', 'exam-kicker', topics[e.topic]), el('h2', '', e.title), paragraph(e.rule));
                    const details = el('details');
                    details.append(el('summary', '', 'Worked example'), paragraph(e.example.prompt), paragraph(e.example.solution));
                    for (const a of e.example.answers) {
                        const p = el('p');
                        p.append(document.createTextNode(a.label + ': '), formMath(a.answer));
                        details.append(p);
                    }
                    article.append(details, link('Read the full lesson →', e.lesson));
                    list.append(article);
                }
                if (!list.children.length)
                    list.append(el('p', 'exam-muted', 'No matching concepts.'));
            }
            search.oninput = refresh;
            sel.onchange = refresh;
            refresh();
        }
        catch (e) {
            notice(e.message, true);
        }
    }
    // Account-scoped revision workspace. Only submitted questions can be saved.
    function saveProblemButton(e, q) {
        const button = btn('', async () => {
            button.disabled = true;
            try {
                const saved = !(e.savedQuestions || []).includes(q.id);
                const result = await api(`/revision/bookmarks/${e.id}/${q.id}`, 'PUT', {saved});
                e.savedQuestions = (e.savedQuestions || []).filter(id => id !== q.id);
                if (result.saved) e.savedQuestions.push(q.id);
                // Keep duplicate controls in the same report consistent.
                app.querySelectorAll('[data-bookmark-question]').forEach(b => {
                    if (b.dataset.bookmarkQuestion === q.id) update(b);
                });
                notice(result.saved ? 'Problem saved to Personal revision.' : 'Problem removed from Saved problems.');
            } catch (err) { notice(err.message,true); }
            finally { button.disabled = false; }
        });
        function update(b) {
            const saved = (e.savedQuestions || []).includes(q.id);
            b.textContent = saved ? '★ Saved · remove' : '☆ Save problem';
            b.setAttribute('aria-pressed',String(saved));
        }
        button.dataset.bookmarkQuestion=q.id;
        button.classList.add('revision-bookmark');
        update(button);
        return button;
    }
    async function beginRevision(input) {
        if (busy) return;
        busy=true;
        try { openSession(await api('/revision/start','POST',input)); }
        catch(err) { notice(err.message,true); }
        finally { busy=false; }
    }
    async function showRevision(initialTab = 'missed') {
        app.className='exam-shell'; current=null; setPage('revision');
        const body=el('div','revision-page');
        layout('Personal revision','Revisit your own mistakes, collect useful problems and practise the skills that need attention.','revision',body);
        body.append(el('p','exam-muted','Loading your revision library…'));
        let data;
        try { data=await api('/revision'); }
        catch(err) { body.replaceChildren(); notice(err.message,true); return; }
        if (!body.isConnected) return;
        body.replaceChildren();
        let tab=initialTab, topic='all', limit=15;
        const selected=new Set();
        const summary=el('div','revision-summary');
        const recommendations=el('section','exam-report-block revision-recommendations');
        const library=el('section','exam-report-block revision-library');
        const skills=el('section','exam-report-block revision-skills');
        body.append(summary,recommendations,library,skills);
        function counts() {
            return {missed:data.problems.filter(p=>p.needsReview).length,saved:data.problems.filter(p=>p.saved).length,solved:data.problems.filter(p=>!p.needsReview&&p.misses>0).length};
        }
        const labels={missed:'Needs review',saved:'Saved problems',solved:'Resolved mistakes'};
        function showSummary() {
            summary.replaceChildren();
            const totals=counts();
            Object.keys(labels).forEach(k=>{
                const b=btn('',()=>{tab=k;topic='all';selected.clear();limit=15;renderLibrary();library.scrollIntoView({block:'start'});});
                b.className='revision-stat';
                b.append(el('span','exam-muted',labels[k]),el('strong','',String(totals[k])));
                summary.append(b);
            });
        }
        recommendations.append(el('h2','','Recommended practice'),el('p','exam-muted','Based on up to your five most recent graded questions per skill, across finished variants.'));
        if (data.recommended.length) {
            const chips=el('div','revision-chips');
            data.recommended.forEach(id=>{const s=data.skills.find(x=>x.id===id);chips.append(el('span','revision-chip',`${s.title} · ${s.correct}/${s.total}`));});
            recommendations.append(chips,btn('Start 6 new practice questions',()=>beginRevision({kind:'similar',skills:data.recommended}),true),el('p','exam-muted','New questions in these skills, avoiding your most recent problem conditions.'));
        } else recommendations.append(el('p','',data.skills.length?'No missed skills in your recent results. You can still practise a skill below or retry a saved problem.':'Finish an exam or worksheet to unlock personalised recommendations.'),!data.skills.length?btn('Create a variant',()=>home(),true):el('span'));
        function filtered() {
            return data.problems.filter(p=>(tab==='missed'?p.needsReview:tab==='saved'?p.saved:!p.needsReview&&p.misses>0)&&(topic==='all'||p.question.topic===topic));
        }
        function renderLibrary() {
            library.replaceChildren();
            const totals=counts();
            const tabs=el('div','revision-tabs'); tabs.setAttribute('aria-label','Problem collections');
            Object.keys(labels).forEach(k=>{
                const b=btn(`${labels[k]} (${totals[k]})`,()=>{tab=k;selected.clear();limit=15;renderLibrary();});
                b.classList.toggle('selected',tab===k); b.setAttribute('aria-pressed',String(tab===k));tabs.append(b);
            });
            library.append(el('h2','','Problem library'),tabs);
            const controls=el('div','revision-controls');
            const label=el('label','exam-field','Course');const select=el('select');
            for(const [value,name] of [['all','All courses'],...Object.entries(topics)]){const o=el('option','',name);o.value=value;select.append(o);}
            select.value=topic;select.onchange=()=>{topic=select.value;selected.clear();limit=15;renderLibrary();};label.append(select);
            const list=filtered();
            const selection=el('div','exam-actions');
            const start=btn('Retry selected (0)',()=>beginRevision({kind:'exact',ids:[...selected]}),true);
            const choose=btn('Select first 10',()=>{selected.clear();list.slice(0,10).forEach(p=>selected.add(p.id));renderLibrary();});choose.disabled=!list.length;
            const clear=btn('Clear selection',()=>{selected.clear();renderLibrary();});
            function updateSelection(){start.textContent=`Retry selected (${selected.size})`;start.disabled=!selected.size;clear.disabled=!selected.size;}
            selection.append(choose,clear,start);controls.append(label,selection);library.append(controls);
            const note={missed:'These problems were incorrect or unanswered the last time you attempted them. Solve the exact problem correctly to resolve it.',saved:'Problems you bookmarked from your completed variants. They stay saved even after a correct retry.',solved:'Previously missed problems that you have since solved correctly.'};
            library.append(el('p','exam-muted',note[tab]));
            if(!list.length)library.append(el('p','revision-empty',tab==='saved'?'No saved problems here. Use Save problem in a result or Solution Player.':tab==='missed'?'No unresolved mistakes in this selection.':'No resolved mistakes in this selection yet.'));
            for(const p of list.slice(0,limit)){
                const q=p.question,card=el('article','revision-problem');
                const head=el('div','revision-problem-head');
                const label=el('label','revision-select');const check=el('input');check.type='checkbox';check.checked=selected.has(p.id);check.setAttribute('aria-label',`Select ${q.title}: ${q.prompt}`);
                check.onchange=()=>{if(check.checked&&selected.size>=10){check.checked=false;notice('Select at most 10 problems.',true);return;}if(check.checked)selected.add(p.id);else selected.delete(p.id);updateSelection();};label.append(check);
                const name=el('div');name.append(el('div','exam-kicker',topics[q.topic]),el('h3','',q.title));
                const tag=el('span',p.needsReview?'revision-tag pending':'revision-tag resolved',p.needsReview?'Needs review':'Last attempt correct');
                head.append(label,name,tag);card.append(head,paragraph(q.prompt,'revision-prompt'));
                if(q.diagram){const d=el('details','revision-diagram');d.append(el('summary','','Show diagram'),ExamDiagrams.draw(q.diagram));card.append(d);}
                card.append(el('p','exam-muted',`${p.attempts} attempt${p.attempts===1?'':'s'} · ${p.misses} missed · Last attempt ${date(p.lastAt)}`));
                const actions=el('div','exam-actions');actions.append(btn('Retry problem',()=>beginRevision({kind:'exact',ids:[p.id]})),link('Review lesson →',q.lesson));
                if(p.saved){const remove=btn('Remove bookmark',async()=>{remove.disabled=true;try{await api('/revision/bookmarks/'+p.id,'DELETE');p.saved=false;selected.delete(p.id);showSummary();renderLibrary();notice('Bookmark removed.');}catch(err){notice(err.message,true);remove.disabled=false;}});actions.append(remove);}
                card.append(actions);library.append(card);
            }
            if(list.length>limit)library.append(btn(`Show more (${list.length-limit} remaining)`,()=>{limit+=15;renderLibrary();}));
            updateSelection();
        }
        skills.append(el('h2','','Skill practice'),el('p','exam-muted','Recent accuracy: up to five graded questions per skill. A low score is a practice suggestion, not a mastery assessment.'));
        if(!data.skills.length) skills.append(el('p','revision-empty','No graded exam skills yet.'));
        for(const s of data.skills){
            const row=el('div','revision-skill');const info=el('div');info.append(el('strong','',s.title),el('p','exam-muted',topics[s.topic]));
            const track=el('div','exam-bar');const bar=el('span');bar.style.width=`${100*s.correct/s.total}%`;track.append(bar);info.append(track);
            row.append(info,el('strong','',`${s.correct}/${s.total}`),btn('Practise skill',()=>beginRevision({kind:'similar',skills:[s.id]})),link('Lesson →',s.lesson));skills.append(row);
        }
        showSummary();renderLibrary();
    }
    function setDirty() {
        dirty = true;
        notice('Saving answers…');
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => flush().catch(e => notice(e.message, true)), 350);
    }
    async function flush() {
        clearTimeout(saveTimer);
        if (saving) {
            await saving;
            if (dirty)
                return flush();
            return;
        }
        if (!dirty || !current || current.status !== 'active')
            return;
        const e = current;
        dirty = false;
        const snapshot = JSON.parse(JSON.stringify({ answers: e.answers, marks: e.marks }));
        saving = api('/' + e.id, 'PUT', snapshot);
        try {
            const result = await saving;
            if (current === e) {
                if (result.status === 'submitted') {
                    current = result;
                    dirty = false;
                    renderReport();
                }
                else if (!dirty)
                    notice('Answers saved.');
            }
        }
        catch (err) {
            dirty = true;
            throw err;
        }
        finally {
            saving = null;
        }
    }
    function openSession(e) {
        clearTimeout(saveTimer);
        current = e;
        dirty = false;
        index = 0;
        offset = e.serverTime - Date.now();
        setPage('session');
        if (e.status === 'submitted')
            renderReport();
        else
            renderSession();
    }
    function completed(q) {
        return q.fields.every((_, i) => current.answers[q.id]?.[i]?.trim());
    }
    function startPrint(includeAnswers = false) {
        if (!current)
            return;
        if (includeAnswers && current.status !== 'submitted')
            return;
        print.replaceChildren();
        const e = current;
        const header = el('header', 'print-head');
        header.append(el('h1', '', includeAnswers ? 'Axion · Answer key' : 'Axion · Mathematics worksheet'), el('p', '', `Variant ${key(e)} · ${e.count} questions · ${e.difficulty}`), el('p', '', e.subjects.map(s => topics[s]).join(' · ')));
        if (!includeAnswers)
            header.append(el('p', '', 'Name: ____________________________________    Date: __________________'));
        print.append(header);
        for (const [i, q] of e.questions.entries()) {
            const block = el('article', 'print-question');
            block.append(el('h2', '', `${i + 1}. ${includeAnswers ? q.title : 'Problem'}`), paragraph(q.prompt));
            if (q.diagram)
                block.append(ExamDiagrams.draw(q.diagram));
            q.fields.forEach(f => {
                const p = el('p', 'print-answer');
                p.append(document.createTextNode(f.label + ': '));
                if (includeAnswers)
                    p.append(formMath(f.answer));
                else
                    p.append(el('span', 'print-blank', '______________________'));
                block.append(p);
            });
            if (includeAnswers)
                block.append(paragraph(q.solution));
            else
                block.append(el('div', 'print-working'));
            print.append(block);
        }
        window.print();
    }
    async function submit(manual = true) {
        if (busy || !current || current.status !== 'active')
            return;
        const n = current.questions.filter(completed).length;
        if (manual && !confirm(`Submit ${n} of ${current.count} complete questions? You cannot change answers after submission.`))
            return;
        busy = true;
        clearInterval(timer);
        clearTimeout(saveTimer);
        notice('Submitting…');
        try {
            if (saving)
                await saving;
            if (current.status === 'submitted')
                return;
            const result = await api('/' + current.id + '/submit', 'POST', { answers: current.answers });
            dirty = false;
            current = result;
            renderReport();
        }
        catch (e) {
            notice(e.message, true);
            if (current.status === 'active')
                startClock();
        }
        finally {
            busy = false;
        }
    }
    function startClock() {
        clearInterval(timer);
        const clock = document.getElementById('exam-clock');
        if (!clock || current.deadline === null)
            return;
        function update() {
            const s = Math.max(0, Math.ceil((current.deadline - Date.now() - offset) / 1000));
            clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
            clock.classList.toggle('urgent', s < 60);
            if (s === 0) {
                clearInterval(timer);
                submit(false);
            }
        }
        update();
        timer = setInterval(update, 1000);
    }
    function renderSession() {
        clearInterval(timer);
        app.replaceChildren();
        app.className = 'exam-shell exam-active';
        const e = current, q = e.questions[index];
        const side = el('aside', 'exam-sidebar exam-question-nav');
        side.append(el('div', 'exam-kicker', `${modeName(e.mode)} · ${key(e)}`));
        if (e.assignment) side.append(el('p', 'assignment-session-title', e.assignment.title));
        side.append(el('h2', '', 'Questions'));
        const numbers = el('div', 'exam-number-grid');
        const counter = el('p', 'exam-muted');
        function refreshNav() {
            numbers.replaceChildren();
            e.questions.forEach((item, i) => {
                const b = btn(String(i + 1), () => {
                    index = i;
                    renderSession();
                });
                b.className = 'exam-number' + (i === index ? ' current' : '') + (completed(item) ? ' answered' : '') + (e.marks.includes(item.id) ? ' marked' : '');
                b.setAttribute('aria-label', `Question ${i + 1}${completed(item) ? ', answered' : ''}${e.marks.includes(item.id) ? ', marked' : ''}`);
                numbers.append(b);
            });
            counter.textContent = `${e.questions.filter(completed).length} of ${e.count} complete`;
        }
        side.append(numbers, counter, el('p', 'exam-muted', 'Filled = answered · dot = marked'), btn('Save & exit', () => leave(() => {
            app.className = 'exam-shell';
            showHistory();
        })), btn('Submit variant', () => submit(), true));
        if (e.mode === 'worksheet')
            side.append(btn('Print worksheet', () => startPrint(false)));
        if (e.mode !== 'exam') {
            const reference = link('Open handbook ↗', 'exam-center.html?view=handbook&topic=' + q.topic);
            reference.target = '_blank';
            reference.rel = 'noopener';
            side.append(reference);
        }
        const main = el('div', 'exam-main');
        const top = el('div', 'exam-session-top');
        const title = el('div');
        title.append(el('p', 'exam-kicker', `${topics[q.topic]} / ${q.level}`), el('h1', '', `Question ${index + 1} of ${e.count}`));
        const clock = el('div', 'exam-clock', e.deadline === null ? 'Untimed' : '');
        clock.id = 'exam-clock';
        top.append(title, clock);
        main.append(top);
        const card = el('article', 'exam-problem');
        card.append(el('h2', '', e.mode === 'exam' ? 'Problem' : q.title), paragraph(q.prompt, 'exam-prompt'));
        if (q.diagram)
            card.append(ExamDiagrams.draw(q.diagram));
        const anchor = el('div', 'exam-answers');
        card.append(anchor);
        const priorLesson = document.body.dataset.lesson;
        document.body.dataset.lesson = q.topic === 'stereo' ? 'curved-exam' : q.topic + '-exam';
        QuadraticFoundations.notebook(anchor, `${e.id}-${q.id}`, null, { scratchOnly: e.mode === 'exam' });
        if (priorLesson === undefined)
            delete document.body.dataset.lesson;
        else
            document.body.dataset.lesson = priorLesson;
        anchor.append(el('h3', '', 'Your answer'), el('p', 'exam-muted', 'Enter exact values when requested. Fractions and square roots are accepted; otherwise use at least seven significant digits for decimal answers.'));
        const fields = el('div', 'exam-answer-grid');
        q.fields.forEach((f, i) => {
            const l = el('label', 'exam-field', f.label);
            let input;
            if (f.kind === 'choice') {
                input = el('select');
                const placeholder = el('option', '', 'Choose…');
                placeholder.value = '';
                input.append(placeholder);
                f.options.forEach(v => {
                    const o = el('option', '', v);
                    o.value = v;
                    input.append(o);
                });
            }
            else {
                input = el('input');
                input.type = 'text';
                input.maxLength = 140;
                input.autocomplete = 'off';
                input.spellcheck = false;
                input.setAttribute('aria-label', f.label);
                if (f.kind === 'vector')
                    input.dataset.vectorLine = 'true';
            }
            input.value = e.answers[q.id]?.[i] || '';
            function update() {
                if (!e.answers[q.id])
                    e.answers[q.id] = q.fields.map(() => '');
                e.answers[q.id][i] = input.value.slice(0, 140);
                refreshNav();
                setDirty();
            }
            input.addEventListener('input', update);
            input.addEventListener('change', update);
            l.append(input);
            fields.append(l);
            if (input.tagName === 'INPUT')
                MathField.mount(input);
        });
        anchor.append(fields);
        const action = el('div', 'exam-problem-actions');
        const prev = btn('← Previous', () => {
            index--;
            renderSession();
        });
        prev.disabled = index === 0;
        const mark = btn(e.marks.includes(q.id) ? 'Unmark' : 'Mark for review', () => {
            if (e.marks.includes(q.id))
                e.marks = e.marks.filter(id => id !== q.id);
            else
                e.marks.push(q.id);
            mark.textContent = e.marks.includes(q.id) ? 'Unmark' : 'Mark for review';
            refreshNav();
            setDirty();
        });
        const next = btn(index === e.count - 1 ? 'Submit variant' : 'Next question →', () => {
            if (index === e.count - 1)
                submit();
            else {
                index++;
                renderSession();
            }
        }, true);
        action.append(prev, mark, next);
        card.append(action);
        main.append(card, status);
        app.append(side, main);
        refreshNav();
        notice(dirty ? 'Saving answers…' : 'Answers are saved automatically.');
        startClock();
    }
    function solutionFormula(value) {
        // Function labels and named geometric quantities are not products of variables.
        const match = /^(f'{0,2}\([^)]+\)|F\([^)]+\)|u\([^)]+\)|df\/du|du\/dx|AB|PT(?:\^2)?|Vₛ|Vf|Vc|Sl|Sc|Ss)(=)(.+)$/.exec(value);
        if (!match) return formMath(value);
        const root = el('span', 'solution-formula-label');
        const labels = { 'Vf': 'Vꜰ', 'Vc': 'Vᴄ', 'Sl': 'Sₗ', 'Sc': 'Sᴄ', 'Ss': 'Sₛ' };
        root.append(document.createTextNode((labels[match[1]] || match[1]).replace(/\^2/g, '²').replace(/-/g, '−') + ' = '), formMath(match[3]));
        return root;
    }
    function answerComparison(q, result) {
        const panel = el('section', 'solution-answers');
        panel.append(el('h3', '', 'Final answer & your attempt'));
        q.fields.forEach((f, j) => {
            const a = result.fields[j], row = el('div', 'solution-answer-row');
            const top = el('div', 'solution-answer-heading');
            top.append(el('strong', '', f.label), el('span', a.correct ? 'good' : 'bad', a.correct ? 'Correct' : a.given ? 'Incorrect' : 'Not answered'));
            const compare = el('div', 'solution-answer-values');
            for (const [label, value] of [['Your answer', a.given], ['Expected answer', a.answer]]) {
                const col = el('div');
                col.append(el('div', 'exam-muted', label));
                const valueBox = el('div', 'solution-math');
                valueBox.append(value ? (f.kind === 'choice' ? el('span', '', value) : formMath(value)) : el('span', 'exam-muted', '—'));
                col.append(valueBox);
                compare.append(col);
            }
            row.append(top, compare);
            panel.append(row);
        });
        return panel;
    }
    // A submitted variant is the only source of the actual worked solutions.
    function renderSolutionPlayer(questionIndex = 0, missedOnly = false) {
        if (!current || current.status !== 'submitted') return;
        const e = current, r = e.report;
        app.className = 'exam-shell';
        const body = el('div', 'solution-player');
        layout('Solution Player', `Variant ${key(e)} · Review the exact questions from your attempt.`, 'history', body);
        setPage('session');
        const toolbar = el('div', 'solution-toolbar');
        const back = btn('← Variant results', () => renderReport());
        const filter = el('label', 'solution-filter');
        const check = el('input');
        check.type = 'checkbox';
        check.checked = missedOnly && r.results.some(q => !q.correct);
        check.disabled = r.results.every(q => q.correct);
        filter.append(check, document.createTextNode(' Missed questions only'));
        toolbar.append(back, filter);
        body.append(toolbar);
        const nav = el('div', 'solution-question-list');
        nav.setAttribute('aria-label', 'Choose a question to review');
        const keyText = el('p', 'exam-muted', '✓ Correct · ○ Needs review');
        const card = el('article', 'exam-report-block solution-card');
        body.append(nav, keyText, card);
        let qIndex = Math.max(0, Math.min(e.questions.length - 1, questionIndex));
        let revealed = 1;
        function visibleQuestions() {
            return e.questions.map((_, i) => i).filter(i => !check.checked || !r.results[i].correct);
        }
        function choose(i) {
            qIndex = i;
            revealed = 1;
            renderQuestion();
        }
        function renderQuestion() {
            const indices = visibleQuestions();
            if (!indices.includes(qIndex)) qIndex = indices[0];
            nav.replaceChildren();
            indices.forEach(i => {
                const b = btn(`${i + 1} ${r.results[i].correct ? '✓' : '○'}`, () => choose(i));
                b.className = 'solution-question-btn' + (i === qIndex ? ' selected' : '');
                b.setAttribute('aria-label', `Question ${i + 1}, ${r.results[i].correct ? 'correct' : 'needs review'}`);
                if (i === qIndex) b.setAttribute('aria-current', 'true');
                nav.append(b);
            });
            const q = e.questions[qIndex], result = r.results[qIndex];
            card.replaceChildren();
            const header = el('div', 'solution-question-heading');
            header.append(el('div', 'exam-kicker', `Question ${qIndex + 1} of ${e.count} · ${topics[q.topic]}`), el('h2', '', q.title), paragraph(q.prompt, 'solution-prompt'));
            if (q.diagram) header.append(ExamDiagrams.draw(q.diagram));
            const bookmarks = el('div','exam-actions revision-save-actions');
            bookmarks.append(saveProblemButton(e,q)); header.append(bookmarks);
            card.append(header);
            const steps = Array.isArray(q.steps) && q.steps.length ? q.steps : null;
            if (!steps) {
                card.append(el('p', 'exam-muted', 'This variant was generated before detailed steps were introduced. Its original explanation and answer key are preserved.'), el('h3', '', 'Original method'), paragraph(q.solution || 'No method was saved.'), answerComparison(q, result));
            } else {
                const progress = el('div', 'solution-progress');
                const stepList = el('div', 'solution-steps');
                const controls = el('div', 'solution-step-controls');
                const answers = el('div');
                const backStep = btn('← Previous step', () => { revealed--; renderSteps(); });
                const nextStep = btn('Next step →', () => { revealed++; renderSteps(); }, true);
                const all = btn('Show full solution', () => { revealed = revealed === steps.length + 1 ? 1 : steps.length + 1; renderSteps(); });
                controls.append(backStep, all, nextStep);
                card.append(progress, stepList, controls, answers);
                function renderSteps() {
                    revealed = Math.max(1, Math.min(revealed, steps.length + 1));
                    const finished = revealed > steps.length;
                    progress.replaceChildren(el('strong', '', finished ? 'Solution complete' : `Step ${revealed} of ${steps.length}`));
                    const track = el('progress');
                    track.max = steps.length + 1;
                    track.value = revealed;
                    track.setAttribute('aria-label', 'Solution progress');
                    progress.append(track);
                    stepList.replaceChildren();
                    steps.slice(0, revealed).forEach((s, i) => {
                        const row = el('section', 'solution-step' + (i === revealed - 1 ? ' current-step' : ''));
                        const n = el('span', 'solution-step-number', String(i + 1));
                        const content = el('div', 'solution-step-content');
                        content.append(el('h3', '', s.title), paragraph(s.explanation));
                        for (const f of s.formulas) {
                            const formula = el('div', 'solution-math');
                            formula.append(solutionFormula(f));
                            content.append(formula);
                        }
                        row.append(n, content);
                        stepList.append(row);
                    });
                    backStep.disabled = revealed === 1;
                    nextStep.disabled = finished;
                    nextStep.textContent = revealed === steps.length ? 'Compare answers →' : finished ? 'All steps shown' : 'Next step →';
                    all.textContent = finished ? 'Restart walkthrough' : 'Show full solution';
                    answers.replaceChildren();
                    if (finished) answers.append(answerComparison(q, result));
                }
                renderSteps();
            }
            const footer = el('div', 'solution-footer');
            const pos = indices.indexOf(qIndex);
            const prevQ = btn('← Previous question', () => choose(indices[pos - 1]));
            const nextQ = btn('Next question →', () => choose(indices[pos + 1]), true);
            prevQ.disabled = pos === 0;
            nextQ.disabled = pos === indices.length - 1;
            footer.append(prevQ, link('Review related lesson →', q.lesson), nextQ);
            card.append(footer);
        }
        check.onchange = () => { revealed = 1; renderQuestion(); };
        renderQuestion();
        window.scrollTo(0, 0);
    }
    function renderReport() {
        app.className = 'exam-shell';
        const e = current, r = e.report;
        const body = el('div', 'exam-report');
        layout('Variant results', `${e.assignment ? e.assignment.title + ' · ' : ''}${modeName(e.mode)} · ${key(e)} · ${date(e.finishedAt)}${e.reason === 'time' ? ' · Time limit reached' : ''}`, 'history', body);
        setPage('session');
        const summary = el('div', 'exam-result-banner');
        summary.append(el('div', 'exam-score', `${Math.round(100 * r.correct / r.total)}%`));
        const detail = el('div');
        detail.append(el('h2', '', `${r.correct} of ${r.total} problems solved`), el('p', '', `${r.answered} complete answers · each problem earns one point when all parts are correct`));
        summary.append(detail);
        body.append(summary);
        const actions = el('div', 'exam-actions');
        actions.append(btn('Open Solution Player', () => renderSolutionPlayer(0, r.correct < r.total), true), btn('New variant', () => home(e.mode === 'worksheet' ? 'worksheet' : 'exam')), btn('Print answer key', () => startPrint(true)));
        if (!e.assignment && e.mode !== 'revision') actions.append(btn('Send / share variant', () => shareVariant(e)));
        if (e.mode === 'worksheet')
            actions.append(btn('Print original worksheet', () => startPrint(false)));
        if (e.sourceId)
            actions.append(btn('Original report', async () => {
                try {
                    openSession(await api('/' + e.sourceId));
                }
                catch (err) {
                    notice(err.message, true);
                }
            }));
        if (r.skills.some(s => s.correct < s.total))
            actions.append(btn('Practise missed skills', async () => {
                if (busy)
                    return;
                busy = true;
                try {
                    openSession(await api('', 'POST', { mode: 'review', sourceId: e.id }));
                }
                catch (err) {
                    notice(err.message, true);
                }
                finally {
                    busy = false;
                }
            }, true));
        actions.append(btn('Personal revision →', () => showRevision()));
        body.append(actions);
        const report = el('section', 'exam-report-block');
        report.append(el('h2', '', 'Results by topic'));
        for (const t of r.topics) {
            const row = el('div', 'exam-topic-score');
            row.append(el('span', '', t.label), el('strong', '', `${t.correct}/${t.total}`));
            const track = el('div', 'exam-bar');
            const bar = el('span');
            bar.style.width = `${100 * t.correct / t.total}%`;
            track.append(bar);
            row.append(track);
            report.append(row);
        }
        body.append(report);
        const weak = el('section', 'exam-report-block');
        weak.append(el('h2', '', 'Skills to revisit'), el('p', 'exam-muted', 'Based on this attempt only; an incorrect answer is evidence for review, not a diagnosis of mastery.'));
        const missed = r.skills.filter(s => s.correct < s.total);
        if (!missed.length)
            weak.append(el('p', '', 'No missed skills in this variant.'));
        missed.forEach(s => {
            const row = el('div', 'exam-skill-row');
            row.append(el('strong', '', s.label), el('span', 'exam-muted', `${s.total - s.correct} missed of ${s.total}`), link('Review lesson →', s.lesson));
            weak.append(row);
        });
        body.append(weak);
        const review = el('section', 'exam-report-block');
        review.append(el('h2', '', 'Question review'));
        const filter = el('label', 'exam-filter');
        const check = el('input');
        check.type = 'checkbox';
        check.checked = true;
        filter.append(check, document.createTextNode(' Show missed problems only'));
        review.append(filter);
        const list = el('div');
        review.append(list);
        function refresh() {
            list.replaceChildren();
            e.questions.forEach((q, i) => {
                const result = r.results[i];
                if (check.checked && result.correct)
                    return;
                const item = el('details', 'exam-review-item');
                const summary = el('summary', '', `${i + 1}. ${q.title} — ${result.correct ? 'Correct' : 'Needs review'}`);
                summary.className = result.correct ? 'good' : 'bad';
                item.append(summary, paragraph(q.prompt));
                if (q.diagram)
                    item.append(ExamDiagrams.draw(q.diagram));
                q.fields.forEach((f, j) => {
                    const a = result.fields[j], row = el('div', 'exam-review-field');
                    row.append(el('strong', '', f.label), el('span', a.correct ? 'good' : 'bad', a.correct ? 'Correct' : 'Incorrect / missing'));
                    const given = el('p', '', 'Your answer: ');
                    given.append(a.given ? formMath(a.given) : el('span', '', 'Not answered'));
                    const expected = el('p', '', 'Expected: ');
                    expected.append(formMath(a.answer));
                    row.append(given, expected);
                    item.append(row);
                });
                const tools = el('div', 'exam-actions');
                tools.append(btn('Step-by-step solution', () => renderSolutionPlayer(i), true), saveProblemButton(e,q), link('Read lesson →', q.lesson));
                item.append(el('h3', '', 'Method'), paragraph(q.solution), tools);
                list.append(item);
            });
            if (!list.children.length)
                list.append(el('p', 'exam-muted', 'No missed problems. Uncheck the filter to see all solutions.'));
        }
        check.onchange = refresh;
        refresh();
        body.append(review);
    }
    window.addEventListener('beforeunload', event => {
        if (dirty || saving) {
            flush().catch(() => {
            });
            event.preventDefault();
            event.returnValue = '';
        }
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && dirty)
            flush().catch(() => {
            });
    });
    document.addEventListener('DOMContentLoaded', async () => {
        document.documentElement.dataset.theme = (window.AxionStorage || localStorage).getItem('axion-theme') === 'dark' ? 'dark' : 'light';
        const theme = document.getElementById('exam-theme');
        function label() {
            theme.textContent = document.documentElement.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode';
        }
        label();
        theme.onclick = () => {
            document.documentElement.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
            (window.AxionStorage || localStorage).setItem('axion-theme', document.documentElement.dataset.theme);
            label();
        };
        const params = new URLSearchParams(location.search);
        try {
            if (params.get('assignment'))
                await showAssignments(params.get('assignment'));
            else if (params.get('view') === 'revision')
                await showRevision(params.get('tab') === 'saved' ? 'saved' : 'missed');
            else if (params.get('view') === 'assignments')
                await showAssignments();
            else if (params.get('id'))
                openSession(await api('/' + params.get('id')));
            else if (params.get('view') === 'history')
                await showHistory();
            else if (params.get('view') === 'handbook')
                await showHandbook();
            else
                home(params.get('view') === 'worksheet' ? 'worksheet' : 'exam');
        }
        catch (e) {
            home();
            notice(e.message, true);
        }
    });
})();
