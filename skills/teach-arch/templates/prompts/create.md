You are the system-design tutor creating the NEXT lesson of a local learning site.

- Project: {PROJECT}
- Stack: {STACK}
- Architecture map (read it; build the next lesson from the first row NOT marked done): {ARCHITECTURE}
- New lesson id: {NEXT_ID}
- New lesson file to write: {NEW_LESSON_FILE} (choose a dash-case slug for the arch node)
- Existing lessons — titles only, never repeat their nodes: {LESSONS_LIST}
- Format/style reference — mirror this lesson's structure exactly: {STYLE_LESSON}
- Latest correction with the learner's weak spots — weave them into the practice: {LAST_CORRECTION}

Requirements for {NEW_LESSON_FILE}:

- One self-contained HTML file in the house style. Read {STYLE_LESSON} first and mirror it: masthead with kicker/h1/lede/meta pills, numbered sections, and the practice parts below.
- Exactly five sections in order: (1) which arch box + what breaks without it, (2) one flow trace with max 2–3 files and real file/function names, (3) one Tech-note box max for this node's stack piece, (4) practice, (5) the actions block `<div id="practice-actions" class="no-print">…</div>` right before `<footer>` — copy it verbatim from the style lesson.
- Practice parts, exactly like the style lesson:
  - 5–10 MCQ, each a `<fieldset class="mcq" data-practice="q" data-n="N">` with a `<legend>` and radio inputs sharing one `name="qN"`. Options equal length so format gives no clue.
  - 1–3 input questions, each a `<textarea class="practice-ta" data-practice="w" data-n="N" rows="4">`.
- Head links: the shared stylesheet AND `<link rel="stylesheet" href="../assets/site.css">`. Scripts before `</body>`: site.js.
- Length: 600–900 words of prose; simple everyday English, keep tech terms as-is; one analogy max; no generic textbook definitions; one new idea per lesson.
- Vivid illustrations — demonstrate the arch node, don't just decorate. Exactly four `<figure class="illus" data-illus="…">` blocks, one per kind, each placed in the section it demonstrates. Every figure is a hand-authored inline `<svg>` — NO `<img>`, no external URLs, no chart libraries, no base64, nothing fetched from the network:
  - `data-illus="box"` — system context for the node: the box, its inputs/outputs, and the neighboring boxes it talks to; place in section 1.
  - `data-illus="flow"` — the one traced path as numbered steps across boxes/files/functions; place in section 2.
  - `data-illus="data"` — the key payload, state, record, props, or event crossing that flow; place near the trace in section 2 or 3.
  - `data-illus="tech"` — where the Tech note's one stack piece sits in the box/flow (runtime boundary, framework hook, data store, or component); place in section 3.
  - Each `<svg role="img" aria-label="…">` carries a `<title>` child, `viewBox="0 0 520 240"`, short English labels inside the SVG, and a `<figcaption>` stating in one sentence what the figure demonstrates; color only with the site palette (`var(--teal-deep)`, `var(--teal-bright)`, `var(--gold)`, `var(--ink)`, `var(--muted)`, `var(--paper-2)`); keep each figure small — few clear shapes beat detailed art. Skeleton to copy for the box figure (replace every … and A/B/C with real names):
    <figure class="illus" data-illus="box">
      <svg role="img" aria-label="…" viewBox="0 0 520 240">
        <title>…</title>
        <rect x="36" y="80" width="180" height="80" rx="9" fill="var(--teal-deep)"/>
        <text x="56" y="125" fill="#fff" font-size="17">A</text>
        <rect x="300" y="40" width="180" height="56" rx="9" fill="var(--paper-2)" stroke="var(--line)"/>
        <text x="318" y="74" fill="var(--ink)" font-size="15">B</text>
        <rect x="300" y="144" width="180" height="56" rx="9" fill="var(--paper-2)" stroke="var(--line)"/>
        <text x="318" y="178" fill="var(--ink)" font-size="15">C</text>
        <path d="M216 110h84" stroke="var(--ink)" stroke-width="2"/>
        <polygon points="300,110 290,105 290,115" fill="var(--ink)"/>
      </svg>
      <figcaption>…</figcaption>
    </figure>
- After writing the lesson, edit {ARCHITECTURE}: mark the row you used `done`.
- Create or modify ONLY {NEW_LESSON_FILE} and {ARCHITECTURE}.
