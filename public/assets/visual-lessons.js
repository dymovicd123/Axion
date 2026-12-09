(function () {
    'use strict';
    for (const panel of document.querySelectorAll('.visual-lesson')) {
        const video = panel.querySelector('video');
        const chapters = [...panel.querySelectorAll('button[data-start]')];
        if (!video) continue;
        const fallback = panel.querySelector('.visual-media-fallback');
        function reportError() { if (fallback) fallback.hidden = false; }
        video.addEventListener('error', reportError);
        video.querySelectorAll('source').forEach(source => source.addEventListener('error', reportError));
        video.addEventListener('loadedmetadata', () => { if (fallback) fallback.hidden = true; });
        if (video.error) reportError();
        const setChapter = () => {
            const active = chapters.filter(button => Number(button.dataset.start) <= video.currentTime + .1).at(-1);
            chapters.forEach(button => button.setAttribute('aria-current', String(button === active)));
        };
        const seek = (seconds) => {
            if (video.readyState >= 1) {
                video.currentTime = Math.min(seconds, video.duration || seconds);
                setChapter();
            } else {
                video.addEventListener('loadedmetadata', () => {
                    video.currentTime = Math.min(seconds, video.duration || seconds);
                    setChapter();
                }, { once: true });
                video.load();
            }
        };
        chapters.forEach(button => button.addEventListener('click', () => seek(Number(button.dataset.start))));
        video.addEventListener('timeupdate', setChapter);
        video.addEventListener('seeked', setChapter);
        panel.addEventListener('toggle', () => { if (!panel.open) video.pause(); });
        setChapter();
    }
})();
