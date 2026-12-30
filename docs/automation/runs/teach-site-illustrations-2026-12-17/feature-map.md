# Feature map — teach-site illustrations

## User-facing surface

Language learners opening any **newly generated** lesson (the create-pipeline
output) now see four vivid inline-SVG illustrations that demonstrate the
lesson's content, framed and styled consistently with the rest of the site:

- `data-illus="concept"` — grammar/structure diagram (boxes + arrows), placed
  in the grammar-focus section.
- `data-illus="chart"` — bars/timeline with real topic numbers, in grammar or
  vocabulary.
- `data-illus="vocab"` — a labeled vocabulary scene, in the vocabulary
  section.
- `data-illus="sound"` — pronunciation diagram (mouth position, stress
  contour, minimal pair), in the speaking section.

Walkthrough evidence: `walkthrough.png` (this folder) — fixture lesson 0001
rendered in Chromium over localhost: all four figures framed, captions and
site palette applied, practice textareas and action buttons unaffected.

## Components and edges

| Component | Role after this run | Talks to |
|---|---|---|
| `templates/prompts/create.md` | Headless lesson-creation prompt (`cmd -p --yolo` via server button) — instructs the creating agent to author the four figures; carries one copy-paste skeleton | `server.py` placeholder substitution (no new placeholders — proven by `--check`) |
| `templates/assets/site.css` | `.illus` figure frame, svg sizing, caption, print rule; copied into every course repo by setup | Lesson HTML (`<figure class="illus">`), base `style.css` CSS variables |
| `templates/tests/test_illustrations.js` | Contract test, self-contained (runs anywhere) | Reads only its inline fixture |
| `SKILL.md` | Documents the illustration contract + verification command | Templates directory layout |

## Flows

1. Learner clicks "Auto create new lesson" → server fills `create.md`
   placeholders → headless agent run writes the lesson HTML with the four
   figures → lesson served with sidebar; figures render offline (inline SVG).
2. `test_illustrations.js` (course repo root) verifies every lesson carries
   the four kinds with accessibility markup and no external imagery.

## Coverage gaps

- Lessons created **before** this upgrade do not carry figures (explicit
  non-goal; they render unchanged).
- Figure aesthetics are agent-authored; the skeleton anchors consistency but
  art quality varies by model run.
