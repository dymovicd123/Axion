(function () {
    function bind() {
        const lesson = document.body.dataset.lesson;
        if (!/^(derivative|integral)-[1-4]$/.test(lesson)) return;
        for (const form of document.querySelectorAll('form.diff-problem')) {
            const fields = [...form.querySelectorAll('.fields input[name], .fields select[name]')];
            if (fields.length < 2) continue;
            const block = document.createElement('div');
            block.className = 'diff-part-check';
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'secondary';
            button.textContent = 'Check entered parts';
            const results = document.createElement('ul');
            results.className = 'diff-part-results';
            results.setAttribute('aria-live', 'polite');
            block.append(button, results);
            form.querySelector('.fields').after(block);
            let revision = 0;
            form.addEventListener('input', () => { revision++; results.replaceChildren(); });
            button.addEventListener('click', async () => {
                const filled = fields.filter(input => input.value.trim());
                if (!filled.length) {
                    results.replaceChildren();
                    const item = document.createElement('li');
                    item.textContent = 'Enter at least one result to check.';
                    results.append(item);
                    return;
                }
                const current = revision;
                button.disabled = true;
                results.replaceChildren();
                try {
                    for (const input of filled) {
                        const value = input.value;
                        const response = await fetch('/api/course/' + lesson + '/practice-step', {
                            method: 'POST', headers: {'Content-Type': 'application/json'},
                            body: JSON.stringify({id: form.dataset.exercise, key: input.name, value})
                        });
                        const result = await response.json();
                        if (!response.ok) throw Error(result.error || 'Unable to check this part.');
                        if (revision !== current || input.value !== value) return;
                        const item = document.createElement('li');
                        item.className = result.correct ? 'good' : 'bad';
                        const label = input.closest('label');
                        const name = label ? [...label.childNodes].filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join('').trim() : input.name;
                        item.textContent = name + ': ' + result.message;
                        results.append(item);
                    }
                } catch (error) {
                    if (revision === current) {
                        const item = document.createElement('li');
                        item.textContent = error.message;
                        results.append(item);
                    }
                } finally { button.disabled = false; }
            });
        }
    }
    window.DerivativeStudy = { bind };
})();
