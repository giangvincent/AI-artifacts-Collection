---
name: youtube-lessons
description: Turn a YouTube video into a full course of lessons on a local teach-site — extract the complete transcript (web fetch first, then youtube-transcript-api / yt-dlp), derive a syllabus, scaffold the course and write every lesson in the house format with a dark theme. Use when the user shares a YouTube URL and asks for lessons, a course, or a learning site built from it.
argument-hint: "<youtube-url-or-id> [course-slug]"
---

# youtube-lessons — course of lessons from a YouTube transcript

Build a complete, self-contained teach-site course from one video. The user reads the
lessons in the browser; the site's own buttons handle corrections and the next lesson.
Every lesson must be faithful to the transcript — teach the video's content, in the
video's order, with the video's numbers.

## 1. Get the transcript

1. The user may say "view the video": `web_fetch` the watch URL once to honor that.
   A YouTube watch page returns only footer boilerplate — that is normal, never a
   failure. Do not retry it; go straight to extraction.
2. Run the bundled extractor:

   ```
   python3 "<skill-dir>/scripts/fetch_transcript.py" "<url-or-id>" "$COMMANDCODE_SCRATCHPAD/<slug>/transcript"
   ```

   It writes `transcript.txt` (raw segments) and `transcript_para.txt` (readable
   paragraph lines). It tries youtube-transcript-api, then yt-dlp captions.
3. If both fail, report that the transcript is unavailable. Do NOT write lessons from
   your own knowledge of the topic — the course must come from the video.

Read `transcript_para.txt` end to end (use offset/limit windows). If a rounded number in
the paragraphized text looks suspicious, grep the raw `transcript.txt` for the exact
phrase before teaching it.

## 2. Derive the syllabus from the transcript

- Identify the video's own structure: usually an intro/framework block, then one or more
  case studies. Keep that order.
- One lesson per coherent topic (5–6 questions + 1 writing task each). Long case studies
  split into 3–4 lessons each. Typical course: 10–16 lessons.
- Write `syllabus.md`: `# Syllabus — <Title>`, a `Source video:` line with title/URL,
  a `## Done` list numbered `1.`–`N.` with ✅ on every entry (the course is built in one
  run), and `## Planned: _None — every topic from the source video is covered…_`.
- Confirm the plan (topic list) with the user before writing lessons if the video is very
  long; otherwise proceed.

## 3. Scaffold the course

Create the course directory named by the user (or from the topic) at the project root:

1. Copy the teach-site templates (server, prompts, assets, tests):

   ```
   SKILL_TPL="$HOME/.commandcode/skills/teach-site/templates"
   mkdir -p <slug>/lessons <slug>/practice-data <slug>/prompts <slug>/assets
   cp "$SKILL_TPL/server.py" "$SKILL_TPL/start.sh" <slug>/
   cp "$SKILL_TPL/prompts/check.md" "$SKILL_TPL/prompts/create.md" <slug>/prompts/
   cp "$SKILL_TPL/assets/site.css" "$SKILL_TPL/assets/site.js" <slug>/assets/
   cp "$SKILL_TPL/tests/"*.js <slug>/
   ```

2. Dark theme is the default requirement. Copy the dark tokens stylesheet into
   `assets/style.css`: use an existing dark sibling course's `assets/style.css` when one
   exists in the project; otherwise copy
   `<skill-dir>/references/dark-style.css`. Light themes are only for an explicit request.
3. Write `course.json`: `{"language": "English", "lang": "en"}` — adjust to the language
   the user asked for (it drives TTS and speech recognition).
4. If the project already has a same-domain course, you may copy ITS working scaffold
   (server.py, prompts, assets, tests) instead of the templates — proven files beat
   generic ones.

## 4. Write the lessons

Follow `<skill-dir>/references/lesson-skeleton.html` for the exact house format. The
non-negotiables:

- `<html lang="…">` matching course.json; both stylesheet links (`assets/style.css`,
  `assets/site.css`); `site.js` before `</body>`.
- Masthead: kicker `Course Title · Lesson N of Total`, h1, lede, meta pills (~min, topic,
  source).
- Numbered sections teaching the transcript's content in order; `pre.diagram` for flows,
  endpoint lists and pseudo-SQL; tables for schemas and comparisons.
- **Exactly four** `<figure class="illus" data-illus="…">` per lesson, one per kind —
  `concept` (structure diagram), `chart` (real numbers from the transcript), `vocab`
  (labeled tiles of the lesson's key terms), `sound` (a quoted sentence to practice
  saying aloud + delivery hints). Each svg: `role="img"`, real `aria-label`, real
  `<title>`, `viewBox="0 0 520 240"`, plus a `<figcaption>`. Colors only via site palette
  vars. Never more or fewer than four; never two of the same kind.
- Practice section: 5–6 `<textarea class="practice-ta" data-practice="q" data-n="N">`
  numbered 1..N with no gaps, one `data-practice="w"` writing task with a checklist,
  `<div id="correction-extra"></div>`, then the `#practice-actions` block copied verbatim
  from the skeleton, before the footer.
- Footer cites the video title and watch URL; disclaims affiliation.
- Every question must be answerable from the lesson's own text. Writing tasks ask the
  learner to apply the lesson to a slightly different system.
- If the speaker rounded a number (e.g. says "90 TB" where the math gives 120 TB), teach
  the exact math and note the speaker's rounding. Never silently "fix" or repeat a
  transcript error without flagging it.

## 5. Self-audit before declaring done

The three classic failures, all caught by the audit script — run it:

```
node "<skill-dir>/scripts/audit_lessons.js"    # from the course root
```

It checks the four-figure contract, a11y markup, unclosed `<li>` tags, the practice
contract, stylesheet/script links and self-containment, and exits non-zero on problems.
Fix everything it reports, then run the course's own verification:

```
python3 server.py --check          # structural check
node test_correction_contract.js   # anchor parsing
node test_history_render.js        # korrektur mapping (no korrektur files yet = trivially passes)
node test_illustrations.js         # fixture-based contract test
```

(`test_illustrations.js` flags the house format's required `site.js` as "external" — that
single finding is expected; everything else must be clean.)

## 6. Smoke-test, then hand over

1. Start the server on a high, likely-free port, curl it, and stop it:

   ```
   (python3 server.py --no-open --port 8912 >/dev/null 2>&1 &)
   sleep 1 && curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8912/
   curl -s http://127.0.0.1:8912/lessons/<first-lesson>.html | grep -c 'lesson-nav'
   pkill -f "server.py --no-open --port 8912"
   ```

   A 302 from `/` is the redirect to the first lesson — success. If the port is busy,
   pick another; never kill an unfamiliar listener.
2. Report to the user: course location, lesson list, and `./start.sh` →
   http://127.0.0.1:8000/. Corrections and the next-lesson button are driven by the site,
   not by chat.

## Pitfalls (each one actually happened once)

- Watch-page fetch is a stub → transcript tooling is the real source.
- Transcript rounding ≠ exact math → flag, don't copy.
- One unclosed `<li>` per lesson creeps in when writing fast → the audit catches them;
  fix all occurrences, not just the first.
- Five figures instead of four when a section earns an extra diagram → cut the weakest
  same-kind figure; the contract is exactly four.
- Port already in use during the smoke test → the error is from someone else's server;
  retry on another port.
- Always stop the server you started.

## Worked example

`soTfFFIQQ8U` (a freeCodeCamp system design course, ~176k words of transcript) → course
`freecodecamp-design-software-system` with 14 lessons: 4 on the interview framework, 4 on
a Spotify-like design, 3 on a Booking.com-like design, 3 on a WhatsApp-like design. Dark
theme from the sibling course's `assets/style.css`; all checks green after fixing two
unclosed `<li>`s, three missing figure kinds and three duplicate-kind figures.
