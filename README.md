# Axion

Axion is a web-based mathematics learning platform for high school students. The main learning path combines explanations, worked examples, interactive diagrams and exercises in a single lesson, followed by independent assessment.

## Run locally

The Differential calculus course opens with Study. The original Missing Velocity investigation remains available as an optional illustration after the first lesson.

Install Node.js 22.16.0 or newer (Node 24 LTS is recommended; SQLite is built into Node). In the folder containing `package.json`, run:

```bash
npm install
npm test
npm start
```

Open the address printed by the server (usually `http://127.0.0.1:3001/`). Register the first account, or sign in to an existing account. Use the Node.js server rather than opening HTML files directly. The HTTP integration test requires Express, which is installed by `npm install`.

## Course 1: Quadratic functions and equations

The full course contains five lessons, each with five embedded exercises and a five-question independent assessment:

1. **Quadratic functions** — standard and vertex form, symmetry, translations, intercepts, domain, range and graph construction.
2. **Completing the square** — the area model, maintaining equivalence, non-unit and negative leading coefficients, expansion, and using vertex form.
3. **Quadratic equations** — factorisation, missing terms, completing the square, derivation of the quadratic formula, discriminant and real roots.

4. **Quadratic inequalities** — signs, endpoints, repeated roots, exact intervals and intersections.
5. **Applications** — building quadratic models, domain restrictions, optimisation, projectile height, and an interactive basketball trajectory investigation.

The **Final assessment** has ten independent problems spanning the five lessons. There are 25 embedded exercises, 25 lesson-assessment questions and 10 final-assessment questions. The course is complete when all five lessons have been completed and the final assessment has been passed with 10/10.

## Course 2: Limits and continuity

Four lessons, each with four embedded exercises and a four-question independent assessment:

1. **Understanding limits** — approaching a point, measuring a hidden function, holes and function values, and an experiment with output-error bounds.
2. **One-sided limits and continuity** — left and right limits, removable discontinuities, parameters, and constructing a piecewise function by drawing two lines or entering coefficients.
3. **Calculating limits** — limit laws, direct substitution, factorisation, rationalisation, and common denominators. The factorisation exercise also supports checking each algebraic step separately.
4. **Infinity and asymptotes** — infinite limits, horizontal and vertical asymptotes, leading powers, and designing a rational function with prescribed properties.

The **Final assessment** has eight independent problems. The course contains 40 graded questions (16 embedded exercises, 16 lesson-assessment questions and 8 final questions). Completion requires all four lessons and the final assessment. The precision experiment checks the whole interval using its endpoint bounds, and the construction tasks accept multiple mathematically valid solutions.

## Applied calculus

Three lessons connect calculus to design, changing quantities and motion:

1. **Optimisation** — objective functions, constraints, critical points and boundary comparisons. Build an open-box design for two clients with different requirements, compare the mathematical candidates, construct both nets and calculate the capacity trade-off.
2. **Related rates** — the chain rule, implicit differentiation, units, and tank filling. Calibrate a sliding-ladder instrument, infer the motor speed, predict a height event and compare average and instantaneous velocities.
3. **Accumulation and motion** — Riemann sums, the fundamental theorem, net change, signed area, distance and average rate. Construct a piecewise velocity graph, mark its zero crossings, calculate five signed areas and replay the reconstructed motion.

Each lesson contains three graded exercises (including one investigation) and three independent assessment problems. The final assessment contains six new problems. The course shares the existing Study, Practice, Labs, Review and Progress mechanisms. Answers are graded on the server using the existing polynomial and numerical checkers; drafts and results use the existing account storage. Each investigation has three sequential stages. The server checks intermediate expressions, constructed dimensions, measured readings, graph vertices, crossing times and numerical predictions. Incorrect intermediate answers do not unlock the next stage. The final submission is checked separately and recorded by the existing course API. Construction values and answer drafts sync using the existing account system; stage acceptance is rechecked when the page is reopened. Models use local SVG, including an isometric box projection, and require no new dependencies. Previous versions of these three investigations use different task IDs, so their results do not count as completions of the redesigned tasks.

Theory includes derivations, worked examples distinct from the investigation tasks, sign and candidate analysis, model assumptions, units and error explanations. The exercises use fixed problem scenarios and are not a general symbolic proof checker.

Verification: 79 Node tests passed, including the Express integration and SQLite persistence tests. The three investigation flows were tested in Chromium with inline local assets and requests bridged to a running Express server because direct browser navigation was restricted. No account database or installed dependencies are distributed in the archive.

## Solids of revolution

The course has three lessons, ten theory sections, six conventional practice problems, four construction investigations, nine independent lesson-assessment questions and six final-assessment questions.

- **Disks and slicing:** connect a planar generating segment to a circular section; construct and compare midpoint stacks of four and eight disks.
- **Washers and shifted axes:** locate inner and outer radii relative to the actual axis, inspect hollow cross-sections and assemble annular slices. A separate reverse-design investigation accepts different tapered hollow components satisfying exact volume and wall-thickness constraints.
- **Cylindrical shells and method selection:** assemble concentric shells of a paraboloid, then construct horizontal disk sections of the same solid and verify both volume integrals independently.

The workspaces use local SVG plane diagrams and actual indexed Three.js meshes for the solids, their inner walls, cut faces and finite pieces. WebGLRenderer is preferred; if WebGL is unavailable, Three.js SVGRenderer renders the same 3D scene with fewer subdivisions. OrbitControls supports orbit, zoom, pan and standard views. The given axis is fixed, the selected endpoints determine the strip direction, and the generating section is previewed immediately. Move a cross-section by clicking the plane, isolate it, measure it, show the original region or animate rotation. The assembly supports selecting pieces in 3D and placing an entire partition. Parts can be visited in any order; partial checks are optional. The finite-piece models are midpoint approximations. The design preview uses 32 midpoint pieces; the server verifies the exact polynomial integral and all geometric constraints. Mathematical answers use the existing polynomial checker (now also supporting the variable `y` in explicitly designated questions). Volumes are entered as coefficients of π. Stage checks are partial checks only; a completed exercise must be submitted to record progress. Drafts sync with the existing authenticated profile, and completion uses the existing SQLite course-attempt records.

Files: `public/revolution-1.html` through `public/revolution-3.html`, `public/revolution-final.html`, `public/assets/course-revolution-{meta,model,ui}.js`, `public/assets/course-revolution.css`, `public/assets/revolution-mesh.js`, `public/assets/revolution-three.js`, `course-revolution.js`, `tests/revolution.test.js`, `tests/revolution-mesh.test.js`. No new dependencies or database tables are required.

## Learning flow

- **Courses**: course programmes and independent links to resume each course.
- **Study**: the existing sequential lessons, with demonstrations, exercises and assessments.
- **Practice**: choose a lesson topic and solve its exercises and notebooks without scrolling through theory. Eight additional notebook problems are available exclusively here.
- **Labs**: choose a topic with a graded investigation. Nine graded investigations are available across algebra, limits and applied calculus, in addition to the separate solid geometry workspace. Study and the standalone modes share task IDs, drafts and server results; repeating a task does not create another completion. The separate modes use `?mode=practice` and `?mode=labs` on the lesson URL.
- **Review**: relevant sections based on unresolved mistakes in supported courses, including final assessments.
- **Progress**: per-lesson results grouped by course. A lesson is complete when all its exercises are solved and its assessment is passed in full.
- Light and dark themes share a saved preference. Draft answers are kept in browser local storage. Submitted results are stored on the server.

Previous calculus lessons, Function Studio, 3D projects, geometry workshop, Manim videos and practice bank are retained under **Previous materials and tools**. They use their original interface and are not counted in the current courses' progress.

## Implementation

- `public/index.html` — course catalogue and resume link.
- `public/quadratic.html`, `public/completing-square.html`, `public/quadratic-equations.html`, `public/quadratic-inequalities.html`, `public/applications.html`, `public/quadratic-final.html` — sequential lessons with embedded exercises and assessments.
- `public/course-progress.html` — progress and review views.
- `public/assets/course.css` — responsive course layout and theme variables.
- `public/assets/course.js` — learning flow, drafts, answer submission, review, theme and resume logic.
- `public/assets/course-graph.js` — SVG coordinate graph, overlays, and vertex/point construction.
- `public/limits-1.html` through `public/limits-4.html`, and `public/limits-final.html` — sequential limits course.
- `public/assets/limits-study.js` — mathematical notation formatting for the analytical Limits lessons.
- `public/assets/course-limits-meta.js` — limits lesson navigation and review mappings; it contains no grading keys.
- `public/assets/course-limits.css` — activity layout and theme-compatible controls.
- `course-bank.js`, `course-quadratics.js`, `course-final.js`, `course-limits.json` — question banks, grading and progress.
- `tests/limits.test.js`, `tests/limits-answers.json` — reference answers, alternative models, step checks and persistence tests.
- `course-algebra.js` — polynomial coefficient and expression-form validation, numeric root evaluation.
- `public/assets/course-algebra-ui.js` — interactive area model and discriminant graphs.
- `course-intervals.js` — interval notation, unions, singletons, empty and full sets, and numeric endpoint equivalence.
- `public/assets/course-model.js` — shared trajectory mathematics used by both browser and server.
- `public/assets/course-applications-ui.js` — interactive sign demonstration, optimisation graph, and trajectory preview and animation.
- `tests/course-final.test.js` — checks for the last two lessons, interval notation, trajectory constraints, and final assessment.
- `server.js`, `store.js`, `database.js` — Express API, validation and SQLite persistence. The legacy `data/db.json` is a migration source, not the active store.
- `tests/course.test.js` — mathematical checks, completion and persistence tests.
- `tests/http.test.js` — HTTP integration test for course and project routes.

The course uses native HTML, CSS, JavaScript and SVG. The existing MathJax library and other tools are retained in the archive. No new npm or CDN dependencies were added.

## Mathematical notebook and input

The original 100 graded questions are retained. Nine notebook exercises are embedded in the relevant sections of the quadratic functions, completing the square, quadratic equations and calculating limits lessons. Eight more are available only in Practice (17 notebook problems in total). Each exercise accepts a sequence of independently entered transformations, with line checks and a separate final solution check. Equation exercises require all real roots; limit exercises require an equivalent expression that permits direct substitution. Worked solutions are optional and initially collapsed.

Click an answer field to use the visual editor. The fraction, exponent and square-root buttons insert editable two-dimensional structures. Typing `/` or `^` inserts a fraction or exponent; use the arrow keys to move between parts. Backspace and Delete edit the current selection or character; at a structured boundary they move into the adjacent part, and empty structures can be removed. A notebook line can be removed even if it is the last line; add another line to continue. Text mode remains available for pasting or editing longer expressions. The editor is implemented locally in `public/assets/math-field.js` and `math-field.css`; it is not MathLive or a complete computer algebra editor. Interval fields and live model controls retain their specialised interfaces.

Notebook drafts are saved locally; final submissions and their rows are stored in `notebookAttempts` and shown separately in Progress. These additional exercises are optional and do not invalidate previously completed lessons. `course-notebook.js` validates polynomial transformations, proportional quadratic equations and rational expressions near a finite limit point. It does not check arbitrary proofs or symbolic transformations involving variable radicals, transcendental functions or general equation solving. Roots and coefficients are compared numerically with tolerances. `tests/notebook.test.js` covers reference solutions, alternative transformations, invalid steps and persistence.

## Course API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/course/:lessonId` | Read progress, recent exercise results and assessment score |
| POST | `/api/course/:lessonId/practice` | Validate and save one exercise (`id`, `answer`) |
| POST | `/api/course/limits-3/practice-step` | Check one algebraic step (`id`, `key`, `value`) without recording completion |
| GET | `/api/course/:lessonId/notebooks` | List notebook exercises and saved submissions |
| POST | `/api/course/:lessonId/notebook` | Check rows and optionally save the complete solution (`id`, `rows`, `answer`, `finish`) |
| GET | `/api/course/:lessonId/notebook/:id/solution` | Open a worked notebook solution |
| POST | `/api/course/:lessonId/assessment` | Validate and save the independent assessment (`answers`) |
| GET | `/api/health` | Check server availability |

Existing `/api/progress`, `/api/study`, `/api/studio`, `/api/lesson` and `/api/projects` routes remain available for previous materials.

Accounts now have separate results. Back up `data/db.sqlite` and `data/db.json` before replacing an existing project. See Accounts (v6) below. The algebra and limits courses have fixed exercises; solid geometry also has a parameterized generator. Supported lesson IDs are `quadratic-1` through `quadratic-5`, `quadratic-final`, `limits-1` through `limits-4`, and `limits-final`. The algebra and limits final lessons are assessment only. Attempts without a lesson ID belong to lesson 1 for compatibility. Polynomial answers use coefficient comparison with a numerical tolerance and check the requested factored or expanded form. Roots may be entered in either order with fractions and square roots (`sqrt(...)`); equality is checked numerically within 1e-8. The checker is not a general symbolic algebra engine and does not verify arbitrary proofs.

Interval answers use parentheses and brackets, `U` or ∪ for unions, `inf` or ∞ for infinity, `{2}` for a singleton, `empty` for the empty set, and `all` for all real numbers. Endpoints can include fractions and `sqrt(...)`; equivalent unions are normalised. The trajectory checker evaluates the specified mathematical constraints rather than a single predetermined answer. Its preview is an idealised 2D point trajectory, not a full basketball physics simulation.

The Limits course treats tables and graphs as evidence, not proofs. The step checker verifies the specified polynomial transformations, not arbitrary symbolic derivations. Piecewise construction supports two affine branches and an independent point value; asymptote design supports the reciprocal family A/(x − h) + k.

## Exercise interface

Exercises distinguish the problem, answer controls, optional answer-format guidance and the result. Missing fields are detected before sending a request. Assessments open one question at a time by default; question buttons show answer status, and Show all questions is available. Answers remain in the browser draft until submitted. The optional interval editor produces interval notation from endpoints and inclusion choices. Graph construction, parameter editors and live model requirements use the same fields submitted to the existing course API. The Limits explanations now include worked examples and numerical evidence before exercises.

### Solid geometry

Open the Solid geometry card on the course catalogue. Five English-language lessons cover incidence, relative positions, angles and distances, cube cross-sections, and surface area and volume. Each lesson includes expanded theory, standalone construction-based practice and a lab. The final assessment contains five construction problems. Rotate models by dragging or use the view buttons. Browser drafts and accepted server results are shown separately; see the workspace sections below.

### Solid geometry: construction-based workspace

The stereometry course now has separate Study diagrams, ten Practice problems, five Labs and five Assessment problems. Practice and Labs require constructions and numerical expressions, rather than multiple-choice quizzes. Select vertices on the 3D model (or use the point buttons), choose Segment, Midpoint, Plane / polygon or Extract 2D, and press Construct. Select points in boundary order for a polygon. Extracted planar figures use an orthonormal coordinate system so distances and angles are preserved. The solution notebook retains reasoning, intermediate and final answers. Practice provides checks and optional hints; assessment reports acceptance without hints. Constructions and numerical answers are automatically checked; free-text reasoning is not graded.

Run `npm install` again: the Three.js dependency is new. Express serves its modules locally, including OrbitControls. If WebGL or the dependency is unavailable, the workspace automatically uses the existing Canvas view. Planar figures use SVG, not JSXGraph. Drafts remain in this browser; accepted completions are also submitted to the server. Previous multiple-choice completion does not count toward the new course. No changes were made to GitHub.

Verification: `npm test` — 53 passed, 1 HTTP test skipped when Express was unavailable. Chromium with inlined project scripts and a storage shim verified a diagonal task, restoration of a draft, a triangular cross-section, and absence of assessment hints. Actual HTTP navigation and the Three.js rendering path could not be verified in the restricted build environment.

### Solid geometry workspace: drawing and analysis update

The Practice, Labs and Assessment layouts have a wider workspace, named construction actions and a separate planar panel. Given dimensions are visible in the task and on the solid. Select two vertices in Inspect or click a side in the extracted 2D diagram to record a calculated length. In Practice and Labs, Measure provides an optional numerical check; Assessment does not expose that tool. Known and recorded lengths share the same state in 3D and 2D. Supported checked length answers also populate matching segments. Extracted figures remain proportional and show right-angle marks in Study, Practice and Labs. Tall solids default to an explicitly labelled schematic view; switch to true scale at any time. Schematic transformations never change calculations or point coordinates stored in the solution. Existing local drafts remain compatible.

Validation: 56 passing Node tests, one skipped HTTP test (Express unavailable in the test environment). Chromium tested with directly loaded scripts and Canvas fallback; live Three.js/WebGL and Express routes were not verified in this environment.

### Solid geometry workspace v4

- The **Generator** tab provides parameterized problems for all five geometry topics and three difficulty levels. Each variant is reproducible from its topic, difficulty and seed. The advanced level uses independent solving without hints, measurement or worked solutions. The recent-problem menu restores up to 15 variants and their local drafts.
- The solution notebook now contains ordered construction, reasoning, calculation and conclusion blocks. Each block supports the shared visual math editor, theorem names and an attached extracted figure. Legacy free-form reasoning migrates into a reasoning block. The notebook is not an automatic proof checker.
- In the planar workspace, select a tool and vertices to draw auxiliary segments, create midpoints, mark angles or mark equal sides. The midpoint and segment share the 3D model. Angle and equal-side marks are planar annotations; practice checks entered marks, assessment does not reveal their correctness. Annotations are not required for final grading.
- `GET /api/stereo/results` lists accepted geometry tasks; `POST /api/stereo/results` validates known vertices, midpoint constructions, polygon validity, required constructions and numerical answers before storing a completion in SQLite. Repeated submissions are idempotent. The Progress page displays the server records separately from browser drafts. SQLite is now implemented; authentication is not, and the server still uses one local learner profile. A failed network submission remains local and can be retried with Check solution. Previous local completions must be resubmitted to sync.
- Test with `npm test`; install dependencies before running the Express HTTP integration test. No new npm dependencies were added.


## SQLite database and migration (v5)

Axion uses Node's built-in `node:sqlite` module, without a native npm addon or a separate database service. The minimum Node version is 22.16.0. Node 22 may print an experimental SQLite warning; this does not indicate a failed migration.

### Upgrade an existing copy

1. Stop the old server. Back up the **existing** `data/db.json` outside the project before extracting or overwriting files. A clean checkout does not contain a legacy database; the server creates a fresh SQLite database if no previous data exists. If an existing `data/db.sqlite` already exists, back it up as well.
2. Extract the updated project, and copy the saved JSON into `data/db.json` if this is your first SQLite upgrade. Keep the same browser and origin if you want existing local drafts to remain accessible.
3. Check `node -v`; install a supported version if needed. Run `npm install`, `npm run db:migrate`, `npm test`, then `npm start`. The migration also runs automatically during normal server startup.
4. Check the counts printed by `db:migrate` and the Progress page. The first migration reads the legacy JSON, creates `data/db.sqlite`, and copies all nine supported collections in one transaction. It records import counts in `migrations` and leaves the source file unchanged. A second launch never imports the JSON again. Invalid legacy collections abort the migration rather than silently dropping data.

`AXION_DATA_FILE` optionally selects a database path. A `.json` path means import that file into a sibling `.sqlite` database (compatible with the older configuration); a `.sqlite` path imports its same-base-name `.json` if present. If neither file exists, a fresh database is initialized. Never delete the SQLite file to re-import JSON: doing so would lose work created after migration. Back up the SQLite file while the server is stopped.

### Database structure

| Table | Purpose | Important indexed/searchable columns |
| --- | --- | --- |
| `profiles` | Learner identity, one profile per account | `id` |
| `course_attempts` | Algebra and limits practice/assessments | `lesson_id`, `kind`, `exercise_id` |
| `notebook_attempts` | Submitted mathematical notebook solutions | `lesson_id`, `task_id` |
| `stereo_results` | Accepted fixed/generated geometry tasks | `task_id`, `generated`, `completed_at` |
| `progress` | Legacy lesson completion | `activity` |
| `study_attempts` | Legacy practice bank attempts | `question_id`, `skill` |
| `lab_results` | Legacy lab/challenge completions | `kind`, `challenge` |
| `lesson_checks` | Legacy lesson checks | `lesson_id`, `correct` |
| `experiments` | Saved Function Studio configurations | `experiment_id` |
| `project_attempts` | Legacy project submissions | `project_id` |
| `migrations` | Schema version and first import counts | `version` |

Every learning record has a SQL row ID and a `profile_id` foreign key. The original per-record JSON is preserved in `payload` to retain all heterogeneous answer shapes, timestamps and feedback, including missing legacy fields. SQL generated columns expose common attributes without duplicating them manually; indexes cover profile and the primary lookup attribute of each table. The existing `store.js` public methods and API paths keep the same validation and response contracts. Writes use SQLite transactions; unchanged row prefixes are retained and only the changed suffix of each affected collection is rewritten. This compatibility adapter reads the authenticated profile's collections into memory; direct SQL queries and narrower updates can replace that layer as the app grows.

### Solid geometry theory (v5)

All five Study lessons now have five expanded sections with a contents navigator, definitions, theorem conditions, geometric proofs, coordinate methods as an alternative, original labeled diagrams, worked multi-step problems, common mistakes, and self-check explanations. Study remains distinct from Practice, Labs, Generator and Assessment. The examples use the same A–H cuboid convention as the workspace.

Verification of v5: 63 Node tests passed, 1 HTTP integration test skipped because Express is not installed in the build environment. The four new database tests cover all nine legacy collections, restart, repeated migration, rollback, concurrent submissions, SQL integrity and profile isolation. Chromium verified rendering and section navigation for all five Study lessons and separation from Practice using directly injected local scripts; HTTP navigation was blocked in the build environment. The actual Express HTTP server and Three.js render path were not tested here.


## Accounts and draft synchronization (v6)

Stop the old server and back up the existing `data/db.sqlite` (and `data/db.json`) outside the project. Keep the original SQLite file when replacing v5 with v6. `npm install`, `npm test`, then `npm start`. The server automatically upgrades schema version 1 to version 2; if upgrading directly from JSON, both migrations run. The first account created on a new account database claims the existing local profile and all its SQL learning records; create that account yourself before permitting anyone else to register. Subsequent accounts get new profiles and no inherited progress. No default credentials are supplied.

New tables: `users` (unique username, password hash, profile FK), `sessions` (hashed random token, user FK, expiry), `drafts` (profile FK and draft key, JSON value, update time). Passwords are salted and hashed using scrypt; opaque session tokens are hashed in SQLite and held in HttpOnly, SameSite=Strict cookies with a seven-day lifetime. Logout revokes the session. Registration/login have an in-process rate limit. Learning endpoints use the authenticated profile, never a client-supplied profile as authority. Mutations require the same-origin request header and matching profile header; stale tabs cannot write to a newly signed-in account.

Sign in through the new login page; the account name, sync indicator and Sign out are in the header. Profile links to individual Progress. Algebra/limits drafts, solution notebooks, geometry constructions and generator history, and old project drafts sync to the server; theme remains a device preference. Use Profile → Import old drafts in the original browser and at the original server address to explicitly import pre-v6 localStorage drafts into the first account without overwriting server drafts. No other account receives these old browser drafts. A Saved indicator means the last draft write was acknowledged; click it to retry on failure. Draft synchronization requires a connection; simultaneous edits to the same draft use last-write-wins, not collaborative editing. Do not sign out or close the tab while unsaved work remains.

This is a local educational app. The default server binds to 127.0.0.1. For external hosting, first claim the legacy profile locally, configure HTTPS and `AXION_SECURE_COOKIE=1`, review proxy settings and rate limiting, and add account recovery and operational safeguards. There is no password reset, email verification or administrator role. Different devices must connect to the same server for synchronization; separate local installations do not share databases.

Verification: 66 automated tests passed, one HTTP integration test skipped because Express was not installed in the build environment. New tests cover migration, isolation, password/token hashing, duplicate username, expiry, session rotation, logout and non-destructive draft import. Full Express/Three.js runtime remains to be verified after installing dependencies.

## Week 14: Graph Workshop and Algebra Workshop

The two workshops are available directly from the Workshops section on the home page. Both contain six independent tasks and an ungraded free workspace. There is no mandatory tutorial or locked sequence. The Mathematical reference section contains theory and worked examples; it can be opened at any time.

### Graph Workshop

- Select **Add point**, click the coordinate plane to preview a position or enter exact coordinates, choose the point type and confirm. Points can be edited from the Objects list or selected on the graph.
- **Add tangent** connects a line to an existing point using a student-entered slope. Moving that point updates its attached tangent. Deleting the point removes attached tangents after confirmation.
- **Add line** supports vertical lines and slope-intercept form. **Mark interval** adds a labelled open interval to the number line. Infinite endpoints can be entered with the infinity buttons. **Add function** plots a user-entered expression.
- The six tasks cover stationary points, concavity, asymptotes, derivatives, reconstruction from a derivative and cubic design. Multiple valid cubic designs are accepted. Free workspace supports the existing expression parser. Exact polynomial grading is limited to rational coefficients, and point/line coordinates use numeric tolerances.
- Use **Select / edit**, **Undo**, **Redo**, **Reset task**, and view controls as needed. Each point card includes its classification menu and a direct tangent action. Object forms open above the plot. The notebook has a graded formula field, independent editable calculation lines with fractions, powers and roots, and optional reasoning. Calculation lines may be duplicated, reordered, removed or transformed using the same operation on both sides of a supported equation. Free-form reasoning is not automatically graded. Graph constructions and notes synchronize to the account; graph Undo/Redo is scoped to the current open page.

### Algebra Workshop

Click a term or **Select side**. Expand brackets and Combine like terms operate on the selected additive terms; Factor selected terms validates a proposed equivalent product. Operations on both sides accept a student-entered expression or nonzero rational constant. Move across = subtracts the selected signed terms from both sides, and every transformation has a preview before confirmation. Only currently applicable selected-term operations are shown. The zero-product rule splits a quadratic into two linear equations, which can be solved in either order. Undo and Redo preserve the transformation history. The server replays the operation history and checks all roots before accepting a task. It is not a general CAS: the implemented scope is linear and rationally factorable quadratic equations, selected whole additive terms (not arbitrary nested subexpressions), rational coefficients, and the nine operations provided. Unsupported division by variable expressions is rejected. The scratch notebook is ungraded and saved with the equation history.

### Integration

`workshop-results.js` validates submissions with the shared mathematical models in `public/assets/`. `GET /api/workshops/results` and `POST /api/workshops/check` use the authenticated profile and existing SQLite course-attempt collection; no schema migration or new dependencies are required. Correct results are recorded once per task; drafts use the existing account synchronization. Progress and Review show the workshops separately from the sequential courses. Applied Calculus, Solids of Revolution and Solid geometry remain unchanged by the workshop implementation.

For testing: `npm install`, `npm test`, `npm start` (Node.js 22.16 or newer). The workshop tests cover all 12 reference solutions, different transformation orders, rational fractions, incorrect factorisations, missing roots, wrong tangents, missing intervals, alternative cubic designs, draft keys and idempotent storage. Chromium UI checks use a test-only HTTP bridge where direct navigation is restricted.

### Solids of revolution: applied workshops

Each lesson includes one distinct, assessed workshop in Study, also accessible in Practice and Labs. Reconstruct a linear radius from recorded scan sections, design a three-band hollow spacer with a material budget, or improve a nonuniform midpoint-rule partition until its relative error is below 2%. Each uses the existing Three.js viewer, linked 2D axial profile, optional mathematical notebook, server grading and account drafts. Older construction tasks are retained in Study and Practice. The three added tasks count toward course progress; a previously finished lesson can require the new workshop to be solved. The scan exercises are simulated measurements, not imported scanner data. The spacer uses piecewise constant cylindrical bands rather than unrestricted CAD.

## Single-variable calculus foundations

The main calculus sequence is now Limits and continuity → Differential calculus → Integral calculus → Applied calculus / Solids of revolution. The geometry course remains an independent path.

Both foundation courses use the original Study / Practice / Labs layout and the same account-scoped `/api/course/:lessonId` endpoints. Each of the eight instructional lessons contains three teaching sections, worked examples, three practice problems with optional hints and three assessment problems. The two course finals contain five new questions each. Four investigations teach measurement of secant slopes, classification by derivative signs, bounds on Riemann sums, and the difference between net displacement and total distance. In multi-part practice exercises, the existing `/practice-step` route checks each answer independently without recording the exercise as solved. Full submission is required for progress.

Three checked notebooks cover simplifying a difference quotient, preserving both stationary roots and recovering an antiderivative from a derivative and an initial condition. The last notebook intentionally accepts any correct polynomial primitive on a calculation line, then separately checks the required initial value on final submission. Free-form reasoning is not automatically graded. Symbolic answers in the foundation courses are limited to supported polynomial expressions; non-polynomial differentiation rules are introduced and checked at numerical points. The courses do not cover every topic in a university calculus syllabus.

### How to evaluate the educational changes (without giving the learner the solutions)

Use a fresh account. Before a lesson, ask the learner to solve the first problem below, without a simulator. Then let them use the corresponding Study lesson and its tools. Afterward give the second problem, outside Axion. The pairs are examples of a small formative usability check, not a validated learning assessment.

| Skill | Before study | After study |
| --- | --- | --- |
| Derivative meaning | Find the average and instantaneous rates for s(t)=t² at [1,3] and t=3. Explain their difference. | Find both rates for s(t)=2t² at [1,2] and t=2. Explain their units and why they differ. |
| Classification | Explain whether a horizontal tangent of x³ at zero means an extremum. | Find and classify both stationary points of x³−48x. Explain the sign test. |
| Integral meaning | Explain how to estimate accumulation from a varying rate over three intervals. | For a rate of 2, 5 and 3 L/min over intervals of widths 1, 2 and 3 min, find the total and explain the products. |
| Signed change | Explain the difference between displacement and distance. | For v(t)=t−1 on [0,3], compute both and justify the split. |

Record whether the learner can start without external help, the first point where they hesitate, whether the feedback helps them correct a wrong answer, and whether they solve the new problem without copying an example. For usability, also test the first Graph Workshop task after the derivative course and the first Solids of revolution task after the integral course. Do not treat the number of completed forms or automated test results as proof of learning. The software can be verified automatically; independent learning outcomes require a real learner.

## Investigation pilot (historical)

The two investigation-first lessons were replaced by the analytical edition described below. The original Missing Velocity activity is retained as an optional illustration at `derivative-motion-study.html`; legacy exercise IDs and grading support are retained for existing accounts.

## Quadratic functions — first-lesson revision

The first lesson begins with function notation, input/output tables, coordinates, and the distinction between linear and quadratic change. The comparison and vertex tools connect exact table values to plotted points. Seven graded exercises include two new foundation tasks; the recognition task now requires both expanded expressions. The existing five-question assessment remains. Previously earned progress is retained; the two new tasks must be completed for the revised lesson to count as complete.

Each exercise and the assessment has a separate saved scratch notebook. Inactive rows display formatted mathematics; select Edit to change a line. Enter adds a math line, Alt+Up/Down navigates, and Ctrl/Cmd+Z and Ctrl/Cmd+Y undo/redo. A selected line can be duplicated, moved or removed. Polynomial expansion and comparison use exact rational coefficients within the existing parser limits; constant evaluation may use a rounded real numerical value. Plotting supports constant, linear and quadratic functions. These notebook operations are aids, not a universal equation solver or a server-graded proof checker. The other notebooks and lessons have not been redesigned.

Multivariable Calculus has been removed from navigation, progress, grading routes and its implementation files. Old user data is not destructively migrated.

### Quadratic lesson 2 revision

The Completing the Square lesson now connects binomial expansion, balancing an expression, factoring a leading coefficient, and interpreting the resulting vertex. Study includes the area model and a comparison of balanced and unbalanced expressions. Practice retains the original exercises and checked mathematical notebooks; Labs adds the repair investigation, where an equivalent completed-square expression and the signed difference are graded by the server. Completing the lesson now requires six exercises and the existing five-question assessment. Existing saved attempts are retained.

The compact notebook is shared by the first two quadratic lessons, including their checked square-transformation notebooks. It accepts keyboard notation and math keys, renders fractions, powers and radicals as native MathML, retains editable text, and shows placeholders in unfinished drafts. The Done editing button collapses a line to its typeset representation. Calculations still use the existing expression engine; displayed free notation is not a general symbolic solver. Checked notebooks verify polynomial equivalence and the final completed-square form, not arbitrary proofs.

No additional dependencies or database migrations are required.

### Quadratic lessons 3–5 and final revision

The equations lesson explains factoring, missing terms, completing the square, the quadratic formula and discriminant; its root explorer connects coefficients to graph intersections and numerical substitution. Checked equation notebooks preserve both roots and verify polynomial equation transformations. The inequalities lesson provides a sign explorer and number-line previews of interval answers, including boundary inclusion and unions. Applications includes a rectangle-area investigation, a height model and an exact rational coefficient helper for the trajectory exercise. The compact MathML notebook is now shared throughout the five lessons, with independent scratch working for each final problem. Existing assessment contracts and completed attempts are retained. The graph and number-line previews use numerical coordinates and do not replace the server's mathematical grading. No new dependencies are required.

### Revised Limits and Continuity and visual notebook

The four Limits lessons retain their assessment and exercise identifiers. The theory now introduces the purpose, conditions, examples and limitations of each technique before its investigation. The graphical lab format has since been replaced by the analytical course described below.

The shared notebook for Quadratic Functions and Limits now uses the existing Axion structural math editor directly in each active row. Fractions, powers and roots are editable structures, with ordinary keyboard navigation, a text-mode fallback for other notation and a rendered inactive row. The algebraic limit notebooks use the same saved rows and server-side checks. Existing saved work is migrated when it is opened; answer IDs and database structure are unchanged. The editor is not a complete CAS or a full Desmos-equivalent editor. MathLive and JSXGraph were evaluated as relevant alternatives, but no new packages are required in this release.

## Limits and continuity — analytical edition

The four lessons have Study and Practice, not Labs. Old `?mode=labs` lesson links open Practice. The revised material develops limit notation and evidence, epsilon–delta arguments, one-sided limits, continuity and the intermediate value theorem, limit laws, rational cancellation, conjugates, the squeeze theorem, trigonometric limits and asymptotic analysis. Static mathematical diagrams support the examples; optional sampled graphs in the notebook are not proofs.

The course contains 32 graded practice exercises, 16 lesson assessment questions and 11 final assessment questions. The previous 40 question IDs are retained; 16 new practice IDs increase the practice completion requirement; three new final assessment problems combine multiple skills. Previous final passes remain recorded, so an already-completed lesson may show additional work. The previous precision task now accepts any positive valid radius, rather than imposing an artificial minimum. Original counterexample and rational-curve problems are solved algebraically, not by dragging controls. Free-text proofs and explanations are saved in the scratch notebook and have self-check model arguments, but are not automatically graded. The checked notebook supports rational identities and, for one conjugate exercise, algebraic identities involving a single specified positive linear radicand, not arbitrary symbolic proof or general radicals. Comparisons of polynomial coefficients have numerical tolerances.

References consulted for the topic sequence and problem types (Axion explanations and problem values are original):

- Hass, Heil and Weir, Thomas’ Calculus, 15th ed., Chapter 2, Pearson. [Publisher contents](https://www.pearson.com/en-us/subject-catalog/p/thomas-calculus/P200000007103); [chapter problem listings](https://www.pearson.com/channels/calculus/textbook-solutions/hass-thomas-calculus-15th-edition-9780137616077/ch-2-limits-and-continuity?page=2).
- Strang and Herman, OpenStax Calculus Volume 1: [§2.2](https://openstax.org/books/calculus-volume-1/pages/2-2-the-limit-of-a-function), [§2.3](https://openstax.org/books/calculus-volume-1/pages/2-3-the-limit-laws), [§2.4](https://openstax.org/books/calculus-volume-1/pages/2-4-continuity), [§2.5](https://openstax.org/books/calculus-volume-1/pages/2-5-the-precise-definition-of-a-limit), [§4.6](https://openstax.org/books/calculus-volume-1/pages/4-6-limits-at-infinity-and-asymptotes).

### Limits — analytical edition, usability revision

The Limits course has Study and Practice only. Practice opens with an index of the eight exercises in the current lesson and their saved status; each exercise links back to the relevant theory. Study has a collapsible problem index. In lesson 4, **Complete a rational-function analysis** includes the actual graph, open hole and asymptotes. Lesson 1 and the final assessment include graph-reading questions; additional graphs in Practice can be opened to compare with an algebraic solution. These static graphs are illustrative, not graded construction tools. Conditions, piecewise rules and limit expressions use native MathML. The existing structured editor and server checks are unchanged.

### Differential Calculus — analytical edition

The four lessons use Study and Practice, with a problem index, formatted equations, original worked examples, visual notebooks, graph-reading tasks and a nine-problem final assessment. The former mandatory investigations are no longer required. The original Missing Velocity activity is available after Lesson 1 as an optional, locally checked illustration; it cannot count toward graded course completion. Legacy Practice and Labs URLs lead to the updated practice pages. Existing course exercise IDs and results are retained; additional questions increase the course requirements.

The rational-expression grader checks polynomial cross-products algebraically; it does not infer every domain restriction or verify arbitrary proofs. The original domain must be respected, and exercises that ask for excluded points check them separately. Non-polynomial derivatives are assessed at specified points.

Reading references (exercises and wording composed for Axion):
- OpenStax, Calculus Volume 1, [3.1 Defining the Derivative](https://openstax.org/books/calculus-volume-1/pages/3-1-defining-the-derivative), [3.2 The Derivative as a Function](https://openstax.org/books/calculus-volume-1/pages/3-2-the-derivative-as-a-function), [3.3 Differentiation Rules](https://openstax.org/books/calculus-volume-1/pages/3-3-differentiation-rules), [4.5 Derivatives and the Shape of a Graph](https://openstax.org/books/calculus-volume-1/pages/4-5-derivatives-and-the-shape-of-a-graph).
- Pearson, [Thomas’ Calculus: Early Transcendentals, 15th edition, table of contents](https://www.pearson.com/en-us/pearsonplus/p/9780137559824), chapters 3–4.

### Integral Calculus — analytical edition

The four integral lessons now use Study and Practice rather than compulsory labs. The previous rectangle and signed-motion exercises retain their grading IDs, but use mathematical diagrams and numerical reasoning. Each lesson has eight practice problems, four assessment problems, and an ungraded reasoning prompt with a worked explanation. The final assessment has nine problems. New required problems extend the completion criteria; previous successful attempts remain stored. Old `?mode=labs` links open Practice.

Topics include families of antiderivatives, negative powers, two initial conditions, nonuniform Riemann sums, guaranteed monotone bounds, signed area, both parts of the Fundamental Theorem, moving bounds, average value, substitution, changing limits of integration, areas between crossing curves and volumes by cross-sectional area. The existing visual notebook is available for every problem; the specialized primitive notebook checks the derivative and the initial condition separately. Algebraic checking supports bounded polynomial and rational expressions, not unrestricted symbolic integration or proof grading.

Reference for mathematical scope and problem types: OpenStax, *Calculus Volume 1*, sections [5.1](https://openstax.org/books/calculus-volume-1/pages/5-1-approximating-areas), [5.2](https://openstax.org/books/calculus-volume-1/pages/5-2-the-definite-integral), [5.3](https://openstax.org/books/calculus-volume-1/pages/5-3-the-fundamental-theorem-of-calculus), [5.5](https://openstax.org/books/calculus-volume-1/pages/5-5-substitution), [6.1](https://openstax.org/books/calculus-volume-1/pages/6-1-areas-between-curves). Explanations and problem conditions are independently authored for Axion.

### Vectors and coordinate geometry

This six-lesson course replaces Applied Calculus in the active course catalogue. The legacy Applied Calculus pages and results remain accessible by their original URLs; no migration deletes user records. Plane Geometry is not yet included.

- Start with points and displacements; progress to vector arithmetic, the dot product, projections, spatial coordinates, parametric lines, cross products and planes, and the scalar triple product.
- In lesson 2, calculate a two-leg route and place its waypoint on a 2D coordinate grid. The grid validates each direction without filling the scalar multipliers for the student.
- In lesson 6, design two distinct parallelepipeds with signed volume +12. The shared Three.js scene displays both solids, their base, normal and perpendicular height, and a cube of the same volume. Top-edge endpoints can also be entered by clicking on XY/XZ projections. The server checks the full geometric constraints and calculated area and height, including alternative solutions.
- Study and Practice use the common course navigation, mathematical notebook, account drafts, and results. Only the two construction tasks are shown under Labs. New mathematical exercises are original; the scope and sequence were checked against OpenStax Calculus Volume 3, chapter 2 (https://openstax.org/books/calculus-volume-3/pages/2-introduction).
- Run `npm test` for vector model, grading, and course integration tests. WebGL is used when available, with Three.js SVGRenderer as a fallback. Neither renderer requires an additional package.

#### Vectors — construction and notebook revision

Six additional parameter-based exercises extend the existing course without renaming earlier exercise IDs. The new graded answers are checked algebraically, not by sampling a few parameter values. A polynomial answer with a variable denominator is not accepted for a question requiring all real parameter values.

The vector notebook accepts 2D and 3D tuples, named vectors defined on earlier rows, exact rational coefficients and bounded multivariate polynomials and rational expressions. Choose operands from the named-vector list, insert an operation, and calculate or compare the result. Supported operations include addition, subtraction, scalar multiplication, dot and cross products, determinants, projections, perpendicular remainders, squared magnitudes and triple products. Magnitudes and unit directions retain exact square-root notation. Nonrational square roots can be written but are not simplified by the symbolic engine; it is not a general computer algebra system. Vector drawings require numeric components. A linear-equation tool solves one equation or a two-equation system with rational coefficients and a unique solution; write the equations on consecutive math rows and select the final equation. Equivalence checks of rational expressions hold where both expressions are defined, not necessarily over identical domains.

The route lab now separates the predicted endpoint from the target, supports constructing from calculated multipliers, and copies the vectors into the notebook. The volume lab compares two constructions, overlays them, isolates the base, toggles the height and unit normal, records measurements and opens an equal-volume cube. Existing answer constraints and IDs remain intact. The new exercises increase the practice completion requirement. The previous notebook in the differential and integral courses also offers exact polynomial differentiation and antiderivatives (with a free constant for antiderivatives).

### Geometry of Curved Solids

This five-lesson course replaces Solids of Revolution in the active catalogue. The legacy integration course remains accessible through its original URLs, and previous results are retained. Study, Practice and assessment use the common course components. Lessons cover cylinders, cones and frustums, spheres and sections, composite and hollow bodies, and the connection to definite integrals. There are 30 practice problems (including three construction labs) and 23 assessment problems.

The three construction labs have different mathematical objectives: design a cone from a sector and inspect its unfolded surface, select two parallel sections of a sphere and examine the resulting pieces, and assemble a hollow tank from compatible coaxial components. The tank task validates capacity, material, length and assembly constraints and the student's calculations. The 3D scenes use Three.js meshes, OrbitControls, selection, cutaway and measurement displays; SVGRenderer is a fallback when WebGL is unavailable. Section types and component catalogues are intentionally restricted, not a general CAD or arbitrary-plane intersection engine. The stereometry viewer also uses SVGRenderer when WebGL is unavailable; its existing lessons and tasks remain intact.

The shared notebook now supports exact rational arithmetic with pi and simplified square roots of rational constants, case-sensitive named quantities, substitution through preceding definitions, and bounded quadratic solving. It retains symbolic vector operations. This is a limited algebra system, not a general CAS or proof checker.

Run `npm test` for the mathematical, grading and HTTP integration checks. The curved-solids lab workflows were checked in Chromium using the SVG fallback and a test bridge to Express; hardware WebGL still requires testing on the target computer.

#### Curved solids — construction workspace revision

In supported 3D problems, select labelled model-space points to construct segments, midpoints, angles, triangles and three-point sections. Use the point list when projected labels overlap. Measurements can be recorded in the notebook, and the true-shape view shows a section or triangle in its own plane. Construction drafts are saved per exercise. Surface picking uses the rendered mesh and is approximate. Three-point sections are available for cylinders, cones, frustums and whole spheres; curved cylinder/cone/frustum outlines are polygonal approximations, while sphere section areas are calculated analytically. The construction overlay is supplementary; exercise grades still use the submitted mathematical answers.

The cone lab begins with an inspectable target cone. Draw a sector by placing the radius and second ray, or enter exact values, then fold it and compare dimensions with the target. The sphere lab also allows placing the two cuts on an axial diagram. Existing tank assembly and grading remain available. The revised browser workflows were tested with SVGRenderer and the Express test bridge; hardware WebGL remains unverified.

### Curved solids drawing workspace

Geometry problems now open in a low-fill drawing view with outlined rims and small selectable landmarks. Use Drawing view, Cutaway, or Transparent to change the representation without modifying the construction. The camera fits the actual model when reset; +/- changes magnification without changing dimensions. Given dimension labels are separate from quantities to be calculated. Select points in either the spatial view or the axial/meridian reference drawing, then create segments, midpoints, angles, triangles, or available three-point sections. True shape switches the planar workspace to the selected section and projects its coplanar constructions; Back to reference returns to the initial drawing. Undo restores the previous construction state in the current session. Saved construction drafts retain objects and added points; the undo history is session-local. Non-axial curved sections remain approximate; the planar reference is not an unrestricted CAD system.

### Plane geometry

Plane Geometry precedes the spatial geometry courses in the catalogue. The six lessons cover points and angles, triangles and congruence, similarity and right triangles, quadrilaterals and polygons, circles and tangents, and coordinate geometry. The course contains 36 practice tasks and 26 assessment questions (including the final assessment). Exact expressions with pi and square roots are supported through the shared mathematical notebook and existing answer engine.

The two construction laboratories use a shared SVG editor. Choose a tool and select points or curves directly on the drawing, or use the object list. The construction is saved in the account's lesson draft. Undo and redo operate on construction steps, so dependent objects are restored together. The server replays the submitted construction and checks both its geometric dependencies and numerical answers. The circumcircle lab accepts perpendicular bisectors of any two different triangle sides. The tangent lab checks the diameter-circle method and both tangent segments. These tasks teach particular constructions rather than providing a general-purpose geometry proving system. Measurements are numerical; geometry answer fields accept exact fractions and supported exact expressions. Static schematics marked not to scale should be read using the task's given dimensions.

### Plane Geometry — interactive problem drawings

The six Plane Geometry lessons now share the existing construction engine across 29 ordinary practice problems in addition to the two graded construction labs. Each problem has its own given geometry, annotations and suggested tools. Select the appropriate tool and then the required objects. Inspect a single object or two points to check a measurement; use **To notebook** to keep it with the solution. **More tools** contains perpendicular feet, angle bisectors, reflection in a point and **Point on object** (select a side, line or circle and then click to place a constrained point). The Intersection tool uses supporting lines for segments. Undo/Redo and removal of a selected constructed object preserve or remove dependencies consistently. The construction trace is saved with the exercise draft.

Schematic figures are explicitly not to scale, so numerical measurements are disabled. Angle-only diagrams preserve the specified angles but do not imply unspecified lengths. The ordinary drawings are optional aids; the two original labs still require server-verified construction traces. Free points are not dynamically draggable, and the engine is not a general-purpose constraint solver. Measurements use floating-point arithmetic; exact answers and explanations remain in the mathematical notebook and answer fields.

### Plane Geometry: reasoning drawings

Ordinary practice drawings expose given values and symbolic construction marks, not computed numerical answers. Students can optionally verify measurements on scale drawings after a correct submission in the current session. Schematic drawings never expose numeric measurements. The circumcircle and tangents construction labs retain inspection and measurement tools. This is a learning-interface restriction, not an anti-cheating mechanism.

### Learning workspace interface

The library has subject filters and a local course search. Standard course pages retain the course outline, with a separate section index on wide analytical Study pages. Focus mode hides the course and section rails to give diagrams more space. In Practice, the navigator displays one exercise by default; choose another exercise or Show all to return to the complete list. Existing forms stay mounted, so switching exercises does not reset their content or constructions. The original mathematical engines, saved draft identifiers, and grading criteria are unchanged. No new dependencies are required.

## Exam center — preparation and printable worksheets

Open `exam-center.html` from the course navigation or the library sidebar. Select any of the eight active topics, Foundation / Standard / Mixed difficulty, and 10, 15 or 25 questions. A timed exam uses three minutes per question; an untimed exam and worksheet have no deadline. A variant is generated on the server from 32 parameterized mathematical templates, four per topic. Questions are distributed over the selected topics without exact duplicate prompts within a variant. This is a focused supplementary question bank, not exhaustive coverage of every lesson or a secure proctoring system.

- Each question has independent answer fields and a persistent mathematical notebook. Exam mode keeps writing tools but hides automatic solver controls. In worksheet and targeted-review modes, the normal notebook tools are available.
- Answers and marked questions are saved to the authenticated account. Resume a variant from **My variants**. Time continues while the page is closed. The server finalizes a timed variant on the next request after its deadline using the last saved answers; late submissions do not change the result.
- Submission grades each complete problem as one point only when all required fields are correct. The report includes scores by topic, individual field results, expected answers, a method explanation, and links to lessons. It identifies missed skills based on that attempt, not mastery. **Practise missed skills** generates an untimed variant covering every missed skill, excluding the original prompts.
- **Printable worksheets** use the browser print dialog (including Save as PDF where available), with a stable variant identifier, mathematical notation, diagrams where useful, and writing space. The same variant can be checked online; an answer key can be printed after submission. This is not a server PDF-rendering service.
- **Mathematical handbook** has 32 searchable entries with rules, generated worked examples and lesson links. It can be opened from supported course notebooks and non-exam preparation sessions.

Implementation: `exam-bank.js` contains template definitions and mathematical validation using the existing expression and symbolic vector engines; `exam-store.js` owns the generated variants, grading, deadlines, persistence and authorization scope. `public/assets/exam-center.js` manages the interface and `exam-diagrams.js` draws the optional SVG problem sketches. The authenticated routes are `GET/POST /api/exams`, `GET/PUT/DELETE /api/exams/:id`, `POST /api/exams/:id/submit`, and `GET /api/exams/handbook`. The additive `exam_sessions` SQLite table is created on first use, references the existing profile table, and does not modify course results or existing database migrations. Notebook working remains in the existing account draft storage. Only the authenticated owner may read, edit or delete a variant. A variant's working notebook remains a separate draft after deleting its exam history entry. Use one editing tab per variant; the feature is not a collaborative editor. The database is local to the Axion server instance as before.

`node --test tests/exam.test.js` checks template coverage, exact and numerical answers, account isolation, deadlines, review generation, and the HTTP API. No new npm dependencies are required.

## Visual explanations (six optional animations)

Study contains short animations with mathematical narration as on-screen text, chapter navigation, native playback controls, a poster, and a readable transcript. They are not graded and do not appear in Practice or Labs. The original three Manim videos remain available in the archived material.

| Lesson | Section | Animation |
| --- | --- | --- |
| Completing the square | Adding without changing the expression | Area model and the compensating constant |
| Understanding limits | The limit is not the point value | Nearby inputs, point values, holes and jumps |
| Rates and the derivative | The derivative as a limit | Secant slopes from both directions and the tangent |
| Riemann sums and definite integrals | Approximation and guaranteed bounds | Lower/upper sums for x² and a rigorous error bound |
| Triple product and volumes | Base area times perpendicular height | Cross product, height, triple product and shear |
| From geometry to calculus | Add cross-sectional areas | Derivation of the sphere volume from circular disks |

The six shipped `public/videos/visual-*.mp4` files are H.264 720p, with no audio; they work without Python, internet access, or new Node dependencies. In this build, the Manim Community package could not be installed in the rendering environment. The shipped files were therefore rendered by `manim/render_visual_fallback.py` (Pillow, Matplotlib mathtext, FFmpeg), **not by Manim**. The native Manim scenes in `manim/visual_scenes.py` use the same six storyboards in `manim/visual_storyboards.py` and create vector shapes and typeset expressions. They are supplied as source, but could not be rendered/tested in this environment.

Developers who have Manim Community and a working LaTeX/dvisvgm installation can render the new series with `python manim/render.py` or just one with `python manim/render.py --lesson derivative`. The script uses Manim and replaces the target MP4s only after successful rendering. `--legacy` re-renders the original three scenes; `--intro` retains its original behavior. See <https://docs.manim.community/en/stable/installation.html> for developer-side setup. The fallback command is `python manim/render_visual_fallback.py` (requires Pillow, Matplotlib and FFmpeg on PATH); it is optional, not part of the Axion startup procedure. No generated media caches or installed Python libraries are distributed.


## Solution Player

After submitting a newly generated Exam, Worksheet or Targeted review, open **Solution Player** from Variant results or choose **Step-by-step solution** in Question review. The player uses the exact question parameters stored with the variant, supports progressive steps or the full solution, compares each answer with the submitted attempt, and links to the relevant lesson. All 32 existing question templates provide detailed steps. The server excludes these steps from active exam responses. Previously saved variants retain their original method and answer key; they do not acquire new detailed steps retroactively. No new dependency or database migration is required.

### Assignments — shared exam variants

- Open **Exam Center → My variants → Send / share variant** (also available on an original variant's results page). Name the assignment, search for registered Axion usernames (at least three characters), select up to 20 accounts and send it directly. Alternatively, create a share link and distribute its code or URL.
- In **Exam Center → Assignments → Received**, open the assignment sent to your account. The header displays the number of received assignments that have not been started, refreshed on focus and every 30 seconds while the page is visible. For link-based sharing, expand **Join using a code or link** and paste the code or URL. Starting creates an independent attempt with the original question order, diagrams, difficulty and time limit. The countdown begins at Start, not when the link is created.
- Answers and reports remain private to each account. The Solution Player is available after submission. The original variant can be deleted without affecting the shared snapshot.
- **Sent and shared → Close access** prevents new attempts without deleting existing ones. Reopening the same code resumes the existing attempt. A learner can delete their own attempt and start again only while access remains open. This is a self-study sharing feature, not a proctored examination or classroom grading system.
- The link is valid only on the Axion server/database where it was created. The default localhost binding is not reachable from other computers; a shared deployment is required for remote use. No new external services or dependencies are required.
- Direct assignments are restricted to selected accounts and their sender; a leaked code does not grant access to other accounts. The sender sees only whether recipients have started or completed, not their answers or scores. SQLite creates `exam_assignments`, `exam_assignment_attempts` and `exam_assignment_recipients` automatically; existing accounts, link-based assignments and variants are preserved.

### Personal revision and Saved problems

Open **Personal revision** in Exam Center or the course catalog. The three collections are Needs review (last exact attempt was wrong or unanswered), Saved problems (manual bookmarks), and Resolved mistakes (previously missed problems solved correctly later). Bookmarks are available in the completed report and Solution Player; they do not disappear when a problem is solved. You can filter the collections by course, retry one problem or select up to ten. Retrying creates an untimed, independent variant with the original condition, fields and diagram, and uses the existing grading and Solution Player. The answer key remains server-side until submission.

The recommended practice uses up to five most recent graded questions per skill from finished variants still present in your exam history. It prioritizes up to three skills with the lowest recent accuracy and generates six distinct practice questions, excluding up to five recent prompts per selected skill. Skill practice also permits choosing an individual skill. This is an accuracy-based recommendation, not a mastery assessment; a similar question does not automatically resolve an exact missed problem.

The account-scoped `exam_revision_problems` table keeps problem snapshots, bookmarks and exact-attempt counts. `exam_revision_profiles` tracks the one-time backfill of previously submitted variants. New submissions and timed expirations update the table atomically with the result. Removing an original variant does not delete its saved or missed snapshots, but does remove its results from the recent skill calculation. Personal revision sessions are private and cannot be shared as assignments. Existing course progress is separate. No dependencies or manual migrations are required.

Routes: `GET /api/exams/revision`, `POST /api/exams/revision/start`, `PUT /api/exams/revision/bookmarks/:id/:question`, and `DELETE /api/exams/revision/bookmarks/:id`. Run `node --test tests/revision.test.js` for migration, grading, bookmarks, retry sessions, account isolation and recommendation tests.
