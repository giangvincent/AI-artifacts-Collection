#!/usr/bin/env node
/* Audit the real lessons of a teach-site course. Run from the course root
   (the directory that contains lessons/). Checks the illustration contract
   (exactly four .illus figures, one per kind, a11y markup), unclosed <li>
   tags, the practice contract, stylesheet/script links and self-containment.
   Exits non-zero on any problem. */
const fs = require('fs');
const REQUIRED = ['concept', 'chart', 'vocab', 'sound'];
let failed = 0;

for (const f of fs.readdirSync('lessons').filter(f => f.endsWith('.html')).sort()) {
  const html = fs.readFileSync('lessons/' + f, 'utf8');
  const problems = [];

  const figures = [...html.matchAll(/<figure\b[^>]*>([\s\S]*?)<\/figure>/g)]
    .map(m => {
      const open = m[0].slice(0, m[0].indexOf('>'));
      return {
        kind: (open.match(/data-illus="([a-z]+)"/) || [])[1],
        isIllus: /\bclass="[^"]*\billus\b/.test(open),
        body: m[1]
      };
    })
    .filter(fig => fig.isIllus);

  const kinds = [];
  for (const fig of figures) {
    if (!fig.kind) { problems.push('figure without data-illus kind'); continue; }
    kinds.push(fig.kind);
    const svg = fig.body.match(/<svg\b[\s\S]*?<\/svg>/);
    if (!svg) { problems.push(`figure ${fig.kind}: no inline <svg>`); continue; }
    const tag = svg[0].slice(0, svg[0].indexOf('>'));
    if (!/\brole="img"/.test(tag)) problems.push(`figure ${fig.kind}: svg missing role="img"`);
    const label = (tag.match(/aria-label="([^"]*)"/) || [])[1];
    if (!label || label === '…') problems.push(`figure ${fig.kind}: svg missing real aria-label`);
    const title = (svg[0].match(/<title>([^<]*)<\/title>/) || [])[1];
    if (!title || title === '…') problems.push(`figure ${fig.kind}: svg missing real <title>`);
    if (!/<figcaption>[\s\S]*?<\/figcaption>/.test(fig.body)) problems.push(`figure ${fig.kind}: no <figcaption>`);
  }
  for (const kind of REQUIRED) {
    if (!kinds.includes(kind)) problems.push(`missing required illustration kind: ${kind}`);
  }
  if (kinds.length > REQUIRED.length) {
    problems.push(`more .illus figures than the four kinds: ${kinds.join(', ')}`);
  }

  /* unclosed single-line <li> items (house format puts each item on one line) */
  for (const [i, line] of html.split('\n').entries()) {
    if (!/<li\b/.test(line)) continue;
    const after = line.replace(/^.*?<li\b[^>]*>/, '');
    if (!after.includes('</li>')) {
      problems.push(`unclosed <li> at lessons/${f}:${i + 1}`);
    }
  }

  if (!/data-practice="q"/.test(html)) problems.push('no question textareas (data-practice="q")');
  if (!/data-practice="w"/.test(html)) problems.push('no writing textarea (data-practice="w")');
  if (!/id="practice-actions"/.test(html)) problems.push('missing #practice-actions block');
  if (!/id="correction-extra"/.test(html)) problems.push('missing #correction-extra div');
  if (!/href="[^"]*assets\/site\.css"/.test(html)) problems.push('missing site.css link');
  if (!/src="[^"]*assets\/site\.js"/.test(html)) problems.push('missing site.js script');
  if (/<img\b/i.test(html)) problems.push('not self-contained: <img> tag');
  if (/src="https?:\/\//i.test(html)) problems.push('not self-contained: network src URL');
  if (/<script\b[^>]*src=(?!"|'[^"]*assets\/)/i.test(html)) problems.push('external <script src>');

  if (problems.length) {
    failed++;
    console.log(`FAIL  lessons/${f}`);
    for (const p of problems) console.log(`      - ${p}`);
  } else {
    console.log(`PASS  lessons/${f}`);
  }
}

console.log(failed === 0 ? '\nALL LESSONS PASS' : `\n${failed} LESSON(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
