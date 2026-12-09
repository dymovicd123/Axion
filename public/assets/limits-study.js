(function () {
    const make = (tag, text, className) => {
        const el = document.createElement(tag);
        if (text !== undefined) el.textContent = text;
        if (className) el.className = className;
        return el;
    };
    function formula(source) {
        const ns = 'http://www.w3.org/1998/Math/MathML';
        // The expression parser treats juxtaposition as multiplication; a function label is not a product.
        const match = source.match(/^([A-Za-z])\(([A-Za-z]|-?\d+(?:\.\d+)?)\)(?:=(.+))?$/);
        if (!match) return NotebookNotation.display(source);
        const math = document.createElementNS(ns, 'math');
        const row = document.createElementNS(ns, 'mrow');
        for (const [tag, text] of [['mi', match[1]], ['mo', '('], [/^[a-z]$/i.test(match[2]) ? 'mi' : 'mn', match[2]], ['mo', ')']]) {
            const token = document.createElementNS(ns, tag);
            token.textContent = text;
            row.append(token);
        }
        if (match[3]) {
            const equal = document.createElementNS(ns, 'mo');
            equal.textContent = '=';
            row.append(equal, NotebookNotation.display(match[3]).firstElementChild);
        }
        math.classList.add('notebook-math');
        math.setAttribute('aria-label', source);
        math.append(row);
        return math;
    }
    function link(text, url, className) {
        const a = make('a', text, className);
        a.href = url;
        return a;
    }
    function bind() {
        const lesson = document.body.dataset.lesson;
        if (!/^(limits|derivative|integral|vectors|curved|plane)-/.test(lesson || '')) return;
        document.querySelectorAll('[data-notation]').forEach(element => {
            element.replaceChildren(formula(element.dataset.notation));
        });
        const practice = document.body.dataset.module === 'practice';
        const problems = [...document.querySelectorAll('form.limit-problem[data-exercise]')].filter(form => !document.body.dataset.module || form.classList.contains('module-visible')); 
        if (!problems.length) return;
        const index = make(practice ? 'nav' : 'details', undefined, 'limit-problem-index');
        index.id = 'problems';
        index.setAttribute('aria-label', 'Lesson problem list');
        const head = make(practice ? 'div' : 'summary', undefined, 'limit-index-head');
        head.append(make(practice ? 'h2' : 'strong', practice ? 'Problem list' : 'Jump to a problem'));
        const count = make('span', '', 'limit-index-count');
        head.append(count);
        index.append(head);
        index.append(make('p', practice ? 'Choose a problem directly. Open the notebook to work out a solution; return to the explanation if you need it.' : 'Read the sections in order, or jump to a particular problem. The same exercises and answers are available in Practice.', 'small'));
        const list = make('div', undefined, 'limit-index-list');
        const states = [];
        problems.forEach((problem, i) => {
            const section = problem.closest('.lesson-section');
            const title = problem.querySelector('h3').textContent.trim().replace(/^\d+\.\s*/, '');
            const entry = make('a', undefined, 'limit-index-entry');
            entry.href = '#' + problem.id;
            const number = make('span', String(i + 1).padStart(2, '0'), 'limit-index-number');
            const content = make('span', undefined, 'limit-index-text');
            content.append(make('strong', title));
            const graph = !!problem.querySelector('.limit-task-graph,.vector-grid,.vector-scene,.curved-scene,.plane-diagram,.plane-workspace');
            if (graph) content.append(make('small', problem.querySelector('.curved-scene')?'Includes a 3D model':problem.querySelector('.plane-workspace')?'Construction workspace':problem.querySelector('.plane-diagram')?'Includes a diagram':'Includes a graph'));
            const state = make('span', 'Not solved', 'limit-index-state');
            entry.append(number, content, state);
            list.append(entry);
            const source = problem.querySelector('.exercise-state');
            states.push({ state, source, entry });
            const tools = make('div', undefined, 'limit-problem-links');
            if (practice || (lesson.startsWith('plane-') && document.body.dataset.module === 'labs')) tools.append(link('Read the method', lesson + '.html#' + section.id));
            const back = link('Problem list ↑', '#problems');
            back.addEventListener('click', () => { if (!practice) index.open = true; });
            tools.append(back);
            if (graph && problem.querySelector('.limit-graph-check')) {
                const detail = problem.querySelector('.limit-graph-check');
                detail.id = problem.id + '-graph';
                const graphLink = link('View graph', '#' + detail.id);
                graphLink.addEventListener('click', () => { detail.open = true; });
                tools.prepend(graphLink);
            }
            const fields = problem.querySelector('.answer-title, .fields');
            fields?.before(tools);
        });
        index.append(list);
        const update = () => {
            let solved = 0;
            for (const { state, source, entry } of states) {
                const result = source.textContent.trim();
                const complete = result.startsWith('Solved');
                if (complete) solved++;
                state.textContent = result || 'Not solved';
                entry.classList.toggle('solved', complete);
            }
            count.textContent = `${solved} / ${problems.length} solved`;
        };
        const observer = new MutationObserver(update);
        states.forEach(({ source }) => observer.observe(source, { childList: true, characterData: true, subtree: true }));
        update();
        const header = document.querySelector(practice ? '.module-picker' : '.limit-entry') || document.querySelector('.lesson-header');
        header.after(index);
        if (practice) {
            for (const section of document.querySelectorAll('.lesson-section')) {
                if (section.querySelector('.limit-problem')) section.classList.add('limit-practice-group');
            }
        }
        // Keep direct graph links working even when their disclosure is closed.
        const target = document.getElementById(location.hash.slice(1));
        if (target?.classList.contains('limit-graph-check')) target.open = true;
        if (target === index && !practice) index.open = true;
    }
    window.LimitsStudy = { bind };
})();
