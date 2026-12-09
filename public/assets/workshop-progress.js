(function () {
    const el = document.getElementById('workshop-progress');
    if (!el)
        return;
    const groups = { graph: ['stationary', 'inflection', 'asymptotes', 'derivative', 'recover', 'design'], algebra: ['linear', 'two-sides', 'fractions', 'factor', 'zero-root', 'scaled'] };
    const titles = { graph: ['Stationary points', 'Inflection and concavity', 'Asymptotes', 'Construct a derivative', 'Recover a function', 'Design a cubic'], algebra: ['Expand and solve', 'Expressions on both sides', 'Clear a denominator', 'Two roots', 'Keep the zero root', 'A non-monic quadratic'] };
    const review = new URLSearchParams(location.search).get('view') === 'review';
    fetch('/api/workshops/results').then(r => {
        if (!r.ok)
            throw Error();
        return r.json();
    }).then(rows => {
        for (const kind of ['graph', 'algebra']) {
            const done = new Set(rows.filter(r => r.workshop === kind && r.correct).map(r => r.id));
            const h = document.createElement('h2');
            h.textContent = (kind === 'graph' ? 'Graph' : 'Algebra') + ' Workshop';
            const p = document.createElement('p');
            p.textContent = `${done.size}/${groups[kind].length} tasks solved`;
            const list = document.createElement('ol');
            list.className = 'syllabus-list';
            groups[kind].forEach((id, i) => {
                if (review && done.has(id))
                    return;
                const li = document.createElement('li'), a = document.createElement('a'), title = document.createElement('strong'), status = document.createElement('span');
                a.href = kind + '-workshop.html?task=' + id;
                title.textContent = titles[kind][i];
                status.textContent = done.has(id) ? 'Completed' : 'Open task';
                a.append(title, status);
                li.append(a);
                list.append(li);
            });
            el.append(h, p, list);
        }
    }).catch(() => {
        el.textContent = 'Workshop results could not be loaded.';
    });
})();
