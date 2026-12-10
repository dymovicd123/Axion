const { createHash } = require('node:crypto');
const Bank = require('./exam-bank');

// Identity is independent of a variant's local q1/q2 numbering.
function identity(q) {
    return createHash('sha256').update(JSON.stringify([q.topic, q.skill, q.prompt, q.fields, q.diagram || null])).digest('hex');
}
function publicProblem(q) {
    const { solution, steps, fields, ...rest } = q;
    return { ...rest, fields: fields.map(({ answer, ...field }) => field) };
}
function initialize(db, profile) {
    db.exec(`CREATE TABLE IF NOT EXISTS exam_revision_profiles (
        profile_id TEXT PRIMARY KEY REFERENCES profiles(id)
    ); CREATE TABLE IF NOT EXISTS exam_revision_problems (
        profile_id TEXT NOT NULL REFERENCES profiles(id), problem_id TEXT NOT NULL,
        payload TEXT NOT NULL CHECK(json_valid(payload)), saved INTEGER NOT NULL DEFAULT 0,
        attempts INTEGER NOT NULL, misses INTEGER NOT NULL, last_correct INTEGER NOT NULL,
        last_at INTEGER NOT NULL, PRIMARY KEY(profile_id,problem_id)
    ); CREATE INDEX IF NOT EXISTS exam_revision_recent ON exam_revision_problems(profile_id,last_at DESC);`);
    if (db.prepare('SELECT 1 FROM exam_revision_profiles WHERE profile_id=?').get(profile)) return;
    // Migrate old reports once, in completion order; no answers are regenerated.
    const history = db.prepare('SELECT payload FROM exam_sessions WHERE profile_id=?').all(profile)
        .map(r => JSON.parse(r.payload)).filter(e => e.status === 'submitted' && e.report)
        .sort((a,b) => (a.finishedAt || a.createdAt) - (b.finishedAt || b.createdAt));
    for (const e of history) record(db, profile, e);
    db.prepare('INSERT INTO exam_revision_profiles VALUES (?)').run(profile);
}
function record(db, profile, e) {
    const upsert = db.prepare(`INSERT INTO exam_revision_problems(profile_id,problem_id,payload,attempts,misses,last_correct,last_at)
        VALUES (?,?,?,1,?,?,?) ON CONFLICT(profile_id,problem_id) DO UPDATE SET
        attempts=attempts+1, misses=misses+excluded.misses,
        last_correct=CASE WHEN excluded.last_at>=last_at THEN excluded.last_correct ELSE last_correct END,
        last_at=max(last_at,excluded.last_at)`);
    const results = new Map(e.report.results.map(r => [r.id,r.correct]));
    for (const q of e.questions) {
        if (!results.has(q.id)) continue;
        const correct = Number(results.get(q.id));
        upsert.run(profile, identity(q), JSON.stringify(q), 1-correct, correct, e.finishedAt || e.createdAt);
    }
}
function savedIds(db, profile, e) {
    const query = db.prepare('SELECT saved FROM exam_revision_problems WHERE profile_id=? AND problem_id=?');
    return e.questions.filter(q => query.get(profile, identity(q))?.saved).map(q => q.id);
}
function bookmark(db, profile, q, saved) {
    const id = identity(q);
    const result = db.prepare('UPDATE exam_revision_problems SET saved=? WHERE profile_id=? AND problem_id=?').run(Number(saved),profile,id);
    return result.changes ? { id, saved } : null;
}
function unbookmark(db, profile, id) {
    return !!db.prepare('UPDATE exam_revision_problems SET saved=0 WHERE profile_id=? AND problem_id=? AND saved=1').run(profile,id).changes;
}
function rows(db, profile) {
    return db.prepare('SELECT * FROM exam_revision_problems WHERE profile_id=? AND (saved=1 OR misses>0) ORDER BY last_at DESC,problem_id').all(profile);
}
function skillStats(db, profile) {
    const history = db.prepare('SELECT payload FROM exam_sessions WHERE profile_id=?').all(profile)
        .map(r => JSON.parse(r.payload)).filter(e => e.status==='submitted' && e.report)
        .sort((a,b) => (b.finishedAt || b.createdAt) - (a.finishedAt || a.createdAt));
    const skills = new Map();
    for (const e of history) {
        const results = new Map(e.report.results.map(r => [r.id,r.correct]));
        for (const q of [...e.questions].reverse()) {
            if (!results.has(q.id)) continue;
            if (!skills.has(q.skill)) skills.set(q.skill,{id:q.skill,topic:q.topic,title:q.title,lesson:q.lesson,correct:0,total:0});
            const s=skills.get(q.skill);
            if(s.total>=5) continue;
            s.total++; s.correct+=Number(results.get(q.id));
        }
    }
    return [...skills.values()].filter(s => Bank.templates.some(t => t.id===s.id && t.topic===s.topic))
        .sort((a,b) => a.correct/a.total-b.correct/b.total || b.total-a.total || a.title.localeCompare(b.title));
}
function overview(db, profile) {
    const problems = rows(db, profile).map(r => ({id:r.problem_id, question:publicProblem(JSON.parse(r.payload)),
        saved:!!r.saved, needsReview:!r.last_correct, misses:r.misses, attempts:r.attempts, lastAt:r.last_at}));
    const skills = skillStats(db,profile);
    return {problems,skills,recommended:skills.filter(s => s.correct<s.total).slice(0,3).map(s=>s.id)};
}
function exactQuestions(db, profile, ids) {
    const find = db.prepare('SELECT payload FROM exam_revision_problems WHERE profile_id=? AND problem_id=? AND (saved=1 OR misses>0)');
    return ids.map(id => find.get(profile,id)).map((r,i) => r ? {...JSON.parse(r.payload),id:`q${i+1}`} : null);
}
function similarQuestions(db, profile, skills) {
    const selected = skillStats(db,profile).filter(s => skills.includes(s.id));
    if (selected.length !== skills.length) return null;
    // Exclude the most recent five seen prompts per chosen skill to favour transfer, not memorization.
    const recent = db.prepare('SELECT payload FROM exam_revision_problems WHERE profile_id=? ORDER BY last_at DESC').all(profile);
    const counts = new Map(), exclude=[];
    for (const row of recent) {
        const q=JSON.parse(row.payload), n=counts.get(q.skill)||0;
        if (skills.includes(q.skill) && n<5) { exclude.push(q.prompt); counts.set(q.skill,n+1); }
    }
    return Bank.generate({subjects:[...new Set(selected.map(s=>s.topic))],skills,difficulty:'mixed',count:6,exclude});
}
module.exports={initialize,record,savedIds,bookmark,unbookmark,overview,exactQuestions,similarQuestions};
