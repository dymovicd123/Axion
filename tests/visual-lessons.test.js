const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

const root = path.join(__dirname, '..', 'public');
const sections = { 'completing-square': 'balance', 'limits-1': 'holes', 'derivative-1': 'limit', 'integral-2': 'rectangles', 'vectors-6': 'volume', 'curved-5': 'disks' };
const lessons = {
    'completing-square': 'square', 'limits-1': 'limits', 'derivative-1': 'derivative',
    'integral-2': 'riemann', 'vectors-6': 'vectors', 'curved-5': 'sphere'
};

test('Visual explanations have local playable media, ordered chapters and transcripts', () => {
    for (const [page, key] of Object.entries(lessons)) {
        const source = fs.readFileSync(path.join(root, page + '.html'), 'utf8');
        assert.match(source, new RegExp(`data-visual-lesson="${key}"`));
        const panelStart = source.indexOf('<details class="visual-lesson"');
        assert.ok(panelStart > 0);
        const precedingSections = [...source.slice(0, panelStart).matchAll(/<section\b[^>]*id="([^"]+)"[^>]*>/g)];
        assert.equal(precedingSections.at(-1)[1], sections[page]);
        assert.match(source.slice(panelStart, source.indexOf('>', panelStart) + 1), /\bopen\b/);
        assert.match(source, /<video controls playsinline preload="metadata"/);
        assert.match(source, /<summary>Read the explanation<\/summary>/);
        assert.match(source, new RegExp(`videos/visual-${key}\\.mp4`));
        const times = [...source.matchAll(/data-start="([\d.]+)"/g)].map(m => Number(m[1]));
        assert.equal(times.length, key === 'derivative' ? 6 : 5);
        assert.equal(times[0], 0);
        assert.ok(times.every((t, i) => i === 0 || t > times[i - 1]));
        const video = fs.readFileSync(path.join(root, 'videos', `visual-${key}.mp4`));
        assert.equal(video.subarray(4, 8).toString(), 'ftyp');
        assert.ok(video.includes(Buffer.from('moov')));
        assert.ok(video.length > 10000);
        assert.ok(fs.statSync(path.join(root, 'videos', `visual-${key}.jpg`)).size > 1000);
    }
    const css = fs.readFileSync(path.join(root, 'assets', 'visual-lessons.css'), 'utf8');
    assert.match(css, /body\[data-module\].*\.visual-lesson\s*\{\s*display:\s*none/);
});

test('Express serves the video with byte-range support for seeking', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'axion-media-'));
    process.env.AXION_DATA_FILE = path.join(dir, 'media.sqlite');
    const app = require('../server');
    const server = await new Promise((resolve, reject) => {
        const listener = app.listen(0, '127.0.0.1', () => resolve(listener));
        listener.once('error', reject);
    });
    try {
        const url = `http://127.0.0.1:${server.address().port}/videos/visual-square.mp4`;
        const response = await fetch(url, { headers: { Range: 'bytes=0-127' } });
        assert.equal(response.status, 206);
        assert.match(response.headers.get('content-type'), /video\/mp4/);
        assert.match(response.headers.get('content-range'), /^bytes 0-127\//);
        assert.equal((await response.arrayBuffer()).byteLength, 128);
    } finally {
        await new Promise(resolve => server.close(resolve));
        fs.rmSync(dir, { recursive: true, force: true });
    }
});
