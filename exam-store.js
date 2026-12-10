const { randomUUID, randomBytes } = require('node:crypto');
const { paths, open, transaction } = require('./database');
const Bank = require('./exam-bank');
const Revision = require('./revision-store');
function bad(message, status = 400) {
    const e = new Error(message);
    e.status = status;
    throw e;
}
function createExamStore(file, profile, clock = Date.now) {
    const filename = paths(file).database;
    function use(fn) {
        const db = open(filename);
        try {
            db.exec(`CREATE TABLE IF NOT EXISTS exam_sessions (
                id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id),
                created_at INTEGER NOT NULL, payload TEXT NOT NULL CHECK(json_valid(payload))
            ); CREATE INDEX IF NOT EXISTS exam_sessions_owner ON exam_sessions(profile_id,created_at);
            CREATE TABLE IF NOT EXISTS exam_assignments (
                code TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES profiles(id),
                created_at INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0,
                payload TEXT NOT NULL CHECK(json_valid(payload))
            ); CREATE INDEX IF NOT EXISTS exam_assignments_owner ON exam_assignments(owner_id,created_at);
            CREATE TABLE IF NOT EXISTS exam_assignment_attempts (
                code TEXT NOT NULL REFERENCES exam_assignments(code),
                profile_id TEXT NOT NULL REFERENCES profiles(id),
                session_id TEXT NOT NULL REFERENCES exam_sessions(id) ON DELETE CASCADE,
                PRIMARY KEY(code,profile_id)
            );
            CREATE TABLE IF NOT EXISTS exam_assignment_recipients (
                code TEXT NOT NULL REFERENCES exam_assignments(code),
                profile_id TEXT NOT NULL REFERENCES profiles(id),
                PRIMARY KEY(code,profile_id)
            ); CREATE INDEX IF NOT EXISTS exam_recipients_inbox ON exam_assignment_recipients(profile_id,code);`);
            return transaction(db, 'IMMEDIATE', () => { Revision.initialize(db, profile); return fn(db); });
        }
        finally {
            db.close();
        }
    }
    function persist(db, e) {
        db.prepare('UPDATE exam_sessions SET payload=? WHERE id=? AND profile_id=?').run(JSON.stringify(e), e.id, profile);
    }
    function finish(db, e, reason) {
        if (e.status === 'submitted')
            return;
        e.status = 'submitted';
        e.finishedAt = clock();
        e.reason = reason;
        e.report = Bank.grade(e.questions, e.answers);
        persist(db, e);
        Revision.record(db, profile, e);
    }
    function expire(db, e) {
        if (e.status === 'active' && e.deadline !== null && clock() >= e.deadline)
            finish(db, e, 'time');
        return e;
    }
    function load(db, id) {
        const row = db.prepare('SELECT payload FROM exam_sessions WHERE id=? AND profile_id=?').get(String(id), profile);
        if (!row)
            bad('Variant not found.', 404);
        return expire(db, JSON.parse(row.payload));
    }
    function view(e, details = true, db = null) {
        const { questions, answers, marks, report, ...meta } = e;
        const result = { ...meta, serverTime: clock(), score: report ? { correct: report.correct, total: report.total } : null, answered: questions.filter(q => q.fields.every((_, i) => answers[q.id]?.[i]?.trim())).length };
        if (!details)
            return result;
        result.questions = questions.map(q => {
            const { solution, steps, fields, ...rest } = q;
            return { ...rest, fields: fields.map(({ answer, ...f }) => e.status === 'submitted' ? { ...f, answer } : f), ...(e.status === 'submitted' ? { solution, ...(Array.isArray(steps) ? { steps } : {}) } : {}) };
        });
        result.answers = answers;
        result.marks = marks;
        if (report) {
            result.report = report;
            if (db) result.savedQuestions = Revision.savedIds(db, profile, e);
        }
        return result;
    }
    function validateAnswers(e, input) {
        if (!input || typeof input !== 'object' || Array.isArray(input))
            bad('Invalid answers.');
        const result = {};
        for (const [id, values] of Object.entries(input)) {
            const q = e.questions.find(q => q.id === id);
            if (!q || !Array.isArray(values) || values.length !== q.fields.length || values.some(v => typeof v !== 'string' || v.length > 140))
                bad('Invalid answer fields.');
            result[id] = values;
        }
        return result;
    }
    function config(input, source) {
        const mode = input.mode;
        if (!['exam', 'worksheet', 'review'].includes(mode))
            bad('Choose an exam, worksheet or review.');
        let subjects = input.subjects, skills = null, count = Number(input.count), difficulty = input.difficulty;
        if (mode === 'review') {
            if (!source || source.status !== 'submitted')
                bad('Finish an exam first.');
            const missed = source.report.skills.filter(s => s.correct < s.total);
            if (!missed.length)
                bad('There are no missed skills in this report.');
            subjects = [...new Set(missed.map(s => s.topic))];
            skills = missed.map(s => s.id);
            count = Math.min(25, Math.max(6, missed.length * 2));
            difficulty = 'mixed';
        }
        if (!Array.isArray(subjects) || !subjects.length || subjects.some(s => !Object.hasOwn(Bank.topics, s)))
            bad('Choose at least one available topic.');
        subjects = [...new Set(subjects)];
        if (!['foundation', 'standard', 'mixed'].includes(difficulty))
            bad('Choose a difficulty.');
        if (![10, 15, 25].includes(count) && mode !== 'review')
            bad('Choose 10, 15 or 25 questions.');
        if (count < subjects.length)
            bad('Choose more questions than topics.');
        const minutes = mode === 'exam' && input.timed === true ? count * 3 : null;
        return { mode, subjects, difficulty, count, skills, minutes };
    }
    function insertSession(db, e) {
        if (db.prepare('SELECT COUNT(*) AS n FROM exam_sessions WHERE profile_id=?').get(profile).n >= 200)
            bad('Your history has 200 variants. Delete an old variant first.');
        db.prepare('INSERT INTO exam_sessions(id,profile_id,created_at,payload) VALUES (?,?,?,?)').run(e.id, profile, e.createdAt, JSON.stringify(e));
    }
    function assignment(db, code) {
        code = String(code).trim().toUpperCase();
        if (!/^[0-9A-F]{24}$/.test(code)) bad('Enter a valid assignment code.', 400);
        const row = db.prepare('SELECT * FROM exam_assignments WHERE code=?').get(code);
        if (!row) bad('Assignment not found.', 404);
        return row;
    }
    function permitted(db, row) {
        if (JSON.parse(row.payload).direct && row.owner_id !== profile &&
            !db.prepare('SELECT 1 FROM exam_assignment_recipients WHERE code=? AND profile_id=?').get(row.code, profile))
            bad('Assignment not found.', 404);
    }
    function accountName(db, id) {
        const row = db.prepare('SELECT u.username, p.display_name AS displayName FROM users u JOIN profiles p ON p.id=u.profile_id WHERE u.profile_id=?').get(id);
        return row ? {...row} : null;
    }
    function recipients(db, row) {
        return db.prepare(`SELECT u.username, p.display_name AS displayName, s.payload AS attempt
            FROM exam_assignment_recipients r JOIN users u ON u.profile_id=r.profile_id
            JOIN profiles p ON p.id=r.profile_id
            LEFT JOIN exam_assignment_attempts t ON t.code=r.code AND t.profile_id=r.profile_id
            LEFT JOIN exam_sessions s ON s.id=t.session_id
            WHERE r.code=? ORDER BY u.username`).all(row.code).map(({username,displayName,attempt}) => {
                const e = attempt ? JSON.parse(attempt) : null;
                const status = e ? (e.status === 'submitted' || (e.deadline !== null && clock() >= e.deadline) ? 'completed' : 'started') : row.revoked ? 'closed' : 'pending';
                return {username, displayName, status};
            });
    }
    function assignmentView(db, row) {
        const a = JSON.parse(row.payload);
        const attempt = db.prepare('SELECT t.session_id, s.payload FROM exam_assignment_attempts t JOIN exam_sessions s ON s.id=t.session_id WHERE t.code=? AND t.profile_id=?').get(row.code, profile);
        const e = attempt ? JSON.parse(attempt.payload) : null;
        const attemptStatus = e ? (e.status === 'submitted' || (e.deadline !== null && clock() >= e.deadline) ? 'completed' : 'started') : row.revoked ? 'closed' : 'pending';
        return { code: row.code, title: a.title, createdAt: row.created_at, revoked: !!row.revoked,
            owner: row.owner_id === profile, mode: a.mode, subjects: a.subjects, difficulty: a.difficulty,
            count: a.count, minutes: a.minutes, attemptId: attempt?.session_id || null,
            ...(a.direct ? { direct: true, attemptStatus, sender: accountName(db, row.owner_id),
                ...(row.owner_id === profile ? { recipients: recipients(db, row) } : {}) } : {}) };
    }
    function expireAll(db) {
        for (const row of db.prepare('SELECT payload FROM exam_sessions WHERE profile_id=?').all(profile)) expire(db, JSON.parse(row.payload));
    }
    return {
        revision: () => use(db => { expireAll(db); return Revision.overview(db, profile); }),
        bookmark: (sessionId, questionId, saved) => use(db => {
            const e = load(db, sessionId);
            if (e.status !== 'submitted') bad('Finish the variant before saving problems.', 409);
            const q = e.questions.find(q => q.id === questionId);
            if (!q) bad('Problem not found.', 404);
            if (typeof saved !== 'boolean') bad('Choose whether to save the problem.');
            const result = Revision.bookmark(db, profile, q, saved);
            if (!result) bad('Problem not found.', 404);
            return result;
        }),
        unbookmark: id => use(db => {
            if (!Revision.unbookmark(db, profile, id)) bad('Saved problem not found.', 404);
            return {ok:true};
        }),
        startRevision: input => use(db => {
            expireAll(db);
            let questions;
            if (input?.kind === 'exact') {
                const ids = input.ids;
                if (!Array.isArray(ids) || ids.length < 1 || ids.length > 10 || new Set(ids).size !== ids.length || ids.some(id => typeof id !== 'string' || !/^[a-f0-9]{64}$/.test(id))) bad('Choose 1–10 different problems.');
                questions = Revision.exactQuestions(db, profile, ids);
                if (questions.some(q => !q)) bad('Problem not found.',404);
            } else if (input?.kind === 'similar') {
                const skills = input.skills;
                if (!Array.isArray(skills) || skills.length < 1 || skills.length > 3 || new Set(skills).size !== skills.length || skills.some(s => typeof s !== 'string')) bad('Choose 1–3 skills.');
                try { questions = Revision.similarQuestions(db,profile,skills); }
                catch (e) { bad(e.message); }
                if (!questions) bad('Choose skills from your own results.');
            } else bad('Choose a revision type.');
            const e = {id:randomUUID(),createdAt:clock(),deadline:null,status:'active',mode:'revision',revisionKind:input.kind,
                subjects:[...new Set(questions.map(q=>q.topic))],difficulty:'mixed',count:questions.length,sourceId:null,questions,answers:{},marks:[]};
            insertSession(db,e);
            return view(e,true,db);
        }),
        findRecipients: query => use(db => {
            const q = typeof query === 'string' ? query.trim().toLowerCase().replace(/^@/, '') : '';
            if (!/^[a-z0-9_]{3,32}$/.test(q)) bad('Enter at least 3 username characters.');
            return db.prepare(`SELECT u.username, p.display_name AS displayName FROM users u JOIN profiles p ON p.id=u.profile_id
                WHERE u.profile_id<>? AND substr(u.username,1,length(?))=? ORDER BY (u.username=?) DESC,u.username LIMIT 10`).all(profile,q,q,q).map(row => ({...row}));
        }),
        inboxCount: () => use(db => ({ count: db.prepare(`SELECT COUNT(*) AS n FROM exam_assignment_recipients r
            JOIN exam_assignments a ON a.code=r.code
            LEFT JOIN exam_assignment_attempts t ON t.code=r.code AND t.profile_id=r.profile_id
            WHERE r.profile_id=? AND a.revoked=0 AND t.session_id IS NULL`).get(profile).n })),
        inbox: () => use(db => db.prepare(`SELECT a.* FROM exam_assignments a JOIN exam_assignment_recipients r ON a.code=r.code
            WHERE r.profile_id=? ORDER BY a.created_at DESC,a.code DESC`).all(profile).map(row => assignmentView(db,row))),
        listAssignments: () => use(db => ({
            shared: db.prepare('SELECT * FROM exam_assignments WHERE owner_id=? ORDER BY created_at DESC,code DESC').all(profile).map(row => assignmentView(db, row)),
            joined: db.prepare('SELECT a.* FROM exam_assignments a JOIN exam_assignment_attempts t ON a.code=t.code WHERE t.profile_id=? ORDER BY a.created_at DESC').all(profile).map(row => assignmentView(db, row))
        })),
        share: (id, input) => use(db => {
            const e = load(db, id);
            if (e.assignment) bad('Share the original assignment code instead.');
            if (e.mode === 'revision') bad('Personal revision sessions cannot be shared.');
            const title = typeof input?.title === 'string' ? input.title.trim() : '';
            if (!title || title.length > 100) bad('Enter a title of 1–100 characters.');
            if (db.prepare('SELECT COUNT(*) AS n FROM exam_assignments WHERE owner_id=? AND revoked=0').get(profile).n >= 100)
                bad('Close an existing assignment before sharing another.');
            const direct = input?.recipients !== undefined;
            let targetProfiles = [];
            if (direct) {
                if (!Array.isArray(input.recipients) || input.recipients.length < 1 || input.recipients.length > 20 ||
                    input.recipients.some(u => typeof u !== 'string' || !/^[a-z0-9_]{3,32}$/.test(u)))
                    bad('Choose 1–20 recipient accounts.');
                targetProfiles = [...new Set(input.recipients)].map(username => {
                    const u = db.prepare('SELECT profile_id FROM users WHERE username=?').get(username);
                    if (!u || u.profile_id === profile) bad('Choose an existing account other than your own.');
                    return u.profile_id;
                });
            }
            // Snapshot questions, never the creator's answers, marks, report or deadline.
            const a = { title, ...(direct ? {direct: true} : {}), mode: e.mode === 'worksheet' ? 'worksheet' : 'exam', subjects: e.subjects,
                difficulty: e.difficulty, count: e.count,
                minutes: e.deadline === null ? null : Math.round((e.deadline - e.createdAt) / 60000), questions: e.questions };
            const code = randomBytes(12).toString('hex').toUpperCase();
            db.prepare('INSERT INTO exam_assignments(code,owner_id,created_at,payload) VALUES (?,?,?,?)').run(code, profile, clock(), JSON.stringify(a));
            const insert = db.prepare('INSERT INTO exam_assignment_recipients(code,profile_id) VALUES (?,?)');
            for (const target of targetProfiles) insert.run(code,target);
            return assignmentView(db, assignment(db, code));
        }),
        previewAssignment: code => use(db => {
            const row = assignment(db, code);
            permitted(db, row);
            const a = assignmentView(db, row);
            if (a.revoked && !a.attemptId && !a.owner) bad('This assignment is closed.', 410);
            return a;
        }),
        joinAssignment: code => use(db => {
            const row = assignment(db, code);
            permitted(db, row);
            const a = assignmentView(db, row);
            if (a.attemptId) return view(load(db, a.attemptId), true, db);
            if (a.revoked) bad('This assignment is closed.', 410);
            const snapshot = JSON.parse(row.payload), now = clock();
            const e = { id: randomUUID(), createdAt: now, deadline: a.minutes === null ? null : now + a.minutes * 60000,
                status: 'active', mode: a.mode, subjects: a.subjects, difficulty: a.difficulty, count: a.count,
                sourceId: null, assignment: { code: a.code, title: a.title }, questions: snapshot.questions, answers: {}, marks: [] };
            insertSession(db, e);
            db.prepare('INSERT INTO exam_assignment_attempts(code,profile_id,session_id) VALUES (?,?,?)').run(a.code, profile, e.id);
            return view(e, true, db);
        }),
        revokeAssignment: code => use(db => {
            const row = assignment(db, code);
            if (row.owner_id !== profile) bad('Assignment not found.', 404);
            db.prepare('UPDATE exam_assignments SET revoked=1 WHERE code=?').run(row.code);
            return { ok: true };
        }),
        list: () => use(db => db.prepare('SELECT payload FROM exam_sessions WHERE profile_id=? ORDER BY created_at DESC,id DESC LIMIT 200').all(profile).map(r => view(expire(db, JSON.parse(r.payload)), false))),
        get: id => use(db => view(load(db, id), true, db)),
        create: input => use(db => {
            if (!input || typeof input !== 'object')
                bad('Missing settings.');
            const source = input.mode === 'review' ? load(db, input.sourceId) : null;
            const settings = config(input, source);
            if (db.prepare('SELECT COUNT(*) AS n FROM exam_sessions WHERE profile_id=?').get(profile).n >= 200)
                bad('Your history has 200 variants. Delete an old variant first.');
            let questions;
            try {
                questions = Bank.generate({ ...settings, exclude: source ? source.questions.map(q => q.prompt) : [] });
            }
            catch (e) {
                bad(e.message);
            }
            const now = clock(), e = { id: randomUUID(), createdAt: now, deadline: settings.minutes === null ? null : now + settings.minutes * 60000, status: 'active', mode: settings.mode, subjects: settings.subjects, difficulty: settings.difficulty, count: settings.count, sourceId: source?.id || null, questions, answers: {}, marks: [] };
            insertSession(db, e);
            return view(e, true, db);
        }),
        save: (id, input) => use(db => {
            const e = load(db, id);
            if (e.status !== 'active')
                return view(e, true, db);
            Object.assign(e.answers, validateAnswers(e, input?.answers || {}));
            if (input?.marks !== undefined) {
                if (!Array.isArray(input.marks) || input.marks.some(id => !e.questions.some(q => q.id === id)))
                    bad('Invalid marked questions.');
                e.marks = [...new Set(input.marks)];
            }
            persist(db, e);
            return view(e, false);
        }),
        submit: (id, input) => use(db => {
            const e = load(db, id);
            if (e.status === 'submitted')
                return view(e, true, db);
            Object.assign(e.answers, validateAnswers(e, input?.answers || {}));
            finish(db, e, 'manual');
            return view(e, true, db);
        }),
        remove: id => use(db => {
            load(db, id);
            db.prepare('DELETE FROM exam_sessions WHERE id=? AND profile_id=?').run(id, profile);
            return { ok: true };
        })
    };
}
module.exports = { createExamStore };
