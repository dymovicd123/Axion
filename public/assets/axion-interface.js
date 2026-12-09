(function () {
    const el = (tag, cls, text) => {
        const node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
    };
    const icons = {
        courses: '<rect x="3" y="4" width="7" height="7" rx="1"/><rect x="14" y="4" width="7" height="7" rx="1"/><rect x="3" y="15" width="7" height="7" rx="1"/><rect x="14" y="15" width="7" height="7" rx="1"/>',
        review: '<path d="M3 12a9 9 0 1 1 3 7M3 12V5m0 7h7M12 7v5l3 2"/>',
        'exam center': '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/>',
        progress: '<path d="M4 20V4M4 20h17M8 15v-4m5 4V6m5 9V9"/>',
        focus: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
        search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
        list: '<path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1"/>'
    };
    function icon(name) {
        const span = el('span', 'ax-icon');
        span.setAttribute('aria-hidden', 'true');
        span.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${icons[name] || ''}</svg>`;
        return span;
    }
    function decorateHeader() {
        const brand = document.querySelector('.brand-mark');
        if (brand) brand.innerHTML = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M7 30 20 7 33 30M12 22h16M20 7v28" stroke="currentColor" stroke-width="2.5" fill="none" stroke-linejoin="round"/><circle cx="20" cy="7" r="2" fill="currentColor"/></svg>';
        document.querySelectorAll('.main-nav a').forEach(a => {
            const key = a.textContent.trim().toLowerCase();
            if (icons[key]) a.prepend(icon(key));
        });
    }
    function catalogue() {
        const main = document.querySelector('main.catalog');
        const paths = [...main.querySelectorAll('.catalog-path')];
        if (!paths.length) return;
        const cards = paths.flatMap(path => [...path.querySelectorAll('.course-card')]);
        const search = main.querySelector('.ax-search input');
        const result = main.querySelector('.ax-search-result');
        const filters = main.querySelector('.ax-track-filters');
        if (!search || !result || !filters) return;
        let active = 'all';
        function refresh() {
            const query = search.value.trim().toLowerCase();
            let count = 0;
            cards.forEach(card => {
                const visible = (active === 'all' || card.dataset.track === active) && card.querySelector('.course-card-body').textContent.toLowerCase().includes(query);
                card.hidden = !visible;
                if (visible) count++;
            });
            paths.forEach(path => { path.hidden = !path.querySelector('.course-card:not([hidden])'); });
            filters.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === active)));
            result.textContent = count === 0 ? 'No matching courses. Try a different search.' : `${count} ${count === 1 ? 'course' : 'courses'}${query ? ' found' : ''}`;
        }
        filters.querySelectorAll('button[data-filter]').forEach(button => {
            button.onclick = () => { active = button.dataset.filter; refresh(); };
        });
        search.addEventListener('input', refresh); refresh();
    }
    function lesson() {
        const shell = document.querySelector('.lesson-shell');
        const main = shell?.querySelector('.lesson-main');
        const sidebar = shell?.querySelector('.course-sidebar');
        const header = main?.querySelector('.lesson-header');
        const tabs = main?.querySelector('.course-module-tabs');
        if (!shell || !main || !sidebar || !header) return;
        shell.classList.add('ax-learning-shell');
        // Keep the original lesson and assessment DOM in place for the grading engine.
        if (tabs) header.after(tabs);
        const toolbar = el('div', 'ax-lesson-tools');
        const focus = el('button','ax-focus-button'); focus.type = 'button'; focus.setAttribute('aria-pressed','false');
        const focusText = el('span','','Focus mode'); focus.append(icon('focus'), focusText);
        focus.onclick = () => {
            const enabled = shell.classList.toggle('ax-focus');
            focus.setAttribute('aria-pressed', String(enabled)); focusText.textContent = enabled ? 'Exit focus' : 'Focus mode';
            window.dispatchEvent(new Event('resize'));
        };
        toolbar.append(focus);
        if (tabs) tabs.append(toolbar); else header.append(toolbar);
        const original = sidebar.querySelector('.lesson-outline');
        if (original && !document.body.dataset.module && sidebar.id !== 'stereo-sidebar') {
            const rail = el('aside','ax-reading-rail');
            const nav = original.cloneNode(true);
            rail.append(el('p','ax-side-label','ON THIS PAGE'),nav);
            shell.append(rail); shell.classList.add('ax-has-reading-rail');
        }
    }
    function practiceNavigator() {
        if (document.body.dataset.module !== 'practice') return;
        const main = document.querySelector('.lesson-main');
        const forms = [...main.querySelectorAll('.lesson-section > form[data-exercise].module-visible')];
        if (forms.length < 2) return;
        const navigator = el('nav', 'ax-practice-nav');
        navigator.setAttribute('aria-label', 'Practice navigation');
        const title = el('div','ax-practice-title');
        title.append(el('strong','','Practice workspace'));
        const count = el('span','ax-practice-count'); title.append(count);
        const controls = el('div','ax-practice-controls');
        const select = el('select'); select.setAttribute('aria-label','Choose problem');
        forms.forEach((form, i) => {
            const option = el('option','',`${i+1}. ${form.querySelector('h3')?.textContent.trim().replace(/^\d+\.\s*/, '') || 'Problem'}`);
            option.value = i; select.append(option);
            if (!form.id) form.id = `ax-problem-${i+1}`;
        });
        const prev = el('button','secondary','←'); prev.type = 'button'; prev.setAttribute('aria-label','Previous problem');
        const next = el('button','secondary','→'); next.type = 'button'; next.setAttribute('aria-label','Next problem');
        const all = el('button','secondary','Show all'); all.type = 'button';
        controls.append(prev,select,next,all); navigator.append(title,controls);
        const anchor = main.querySelector('.module-picker') || main.querySelector('.course-module-tabs');
        if (!anchor) return;
        anchor.after(navigator);
        main.classList.add('ax-has-practice-nav');
        const sections = [...new Set(forms.map(form => form.parentElement))];
        let active = 0, single = true;
        function refresh() {
            main.classList.toggle('ax-single-problem', single);
            forms.forEach((form,i) => form.classList.toggle('ax-problem-hidden', single && i !== active));
            sections.forEach(section => section.classList.toggle('ax-section-hidden', single && !section.contains(forms[active])));
            select.value = active;
            prev.disabled = !single || active === 0; next.disabled = !single || active === forms.length-1;
            all.textContent = single ? 'Show all' : 'One problem at a time';
            all.setAttribute('aria-pressed',String(!single));
            updateCount();
            window.dispatchEvent(new Event('resize'));
        }
        function updateCount() {
            const solved = forms.filter(form => form.querySelector('.exercise-state')?.textContent.trim().startsWith('Solved')).length;
            count.textContent = `${single ? `Problem ${active+1} of ${forms.length}` : `${forms.length} problems`} · ${solved} solved`;
        }
        const statusObserver = new MutationObserver(updateCount);
        forms.forEach(form => {
            const state = form.querySelector('.exercise-state');
            if (state) statusObserver.observe(state,{childList:true,characterData:true,subtree:true});
        });
        function choose(i) { active = i; single = true; refresh(); }
        function fromHash() {
            const target = document.getElementById(location.hash.slice(1));
            if (!target) return;
            if (target.id === 'problems') { single = false; refresh(); return; }
            const index = forms.findIndex(form => form === target || form.contains(target) || form.parentElement === target);
            if (index !== -1 && single) choose(index);
        }
        select.onchange = () => choose(Number(select.value));
        prev.onclick = () => choose(Math.max(0,active-1));
        next.onclick = () => choose(Math.min(forms.length-1,active+1));
        all.onclick = () => { single = !single; refresh(); };
        main.addEventListener('click', event => {
            const link = event.target.closest('a[href^="#"]');
            if (!link) return;
            const target = document.getElementById(link.hash.slice(1));
            if (!target) return;
            if (target.id === 'problems') { single = false; refresh(); return; }
            const index = forms.findIndex(form => form === target || form.contains(target));
            if (index !== -1 && single) choose(index);
        });
        window.addEventListener('hashchange',fromHash);
        refresh(); fromHash();
    }
    function init() {
        document.body.classList.add('axion-interface');
        decorateHeader();
        if (document.body.dataset.page === 'home') catalogue();
        lesson();
        practiceNavigator();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
