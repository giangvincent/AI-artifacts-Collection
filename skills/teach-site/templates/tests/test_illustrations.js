/* Verifies the illustration contract: every lesson demonstrates its topic with
   four inline-SVG figures (concept, chart, vocab, sound), each accessible and
   self-contained — no <img>, no network sources, no chart libraries.
   Self-contained (fixture inline, no assets needed): runs anywhere the file is.
   Run: node test_illustrations.js */
const REQUIRED = ['concept', 'chart', 'vocab', 'sound'];

function audit(html) {
  const problems = [];
  const kinds = [];

  const figures = [...html.matchAll(/<figure\b[^>]*>([\s\S]*?)<\/figure>/g)]
    .map(m => {
      const open = m[0].slice(0, m[0].indexOf('>'));
      return {
        open,
        kind: (open.match(/data-illus="([a-z]+)"/) || [])[1],
        isIllus: /\bclass="[^"]*\billus\b/.test(open),
        body: m[1]
      };
    })
    .filter(f => f.isIllus);

  for (const f of figures) {
    if (!f.kind) { problems.push(`figure without data-illus kind: ${f.open.slice(0, 60)}`); continue; }
    kinds.push(f.kind);
    const svg = f.body.match(/<svg\b[\s\S]*?<\/svg>/);
    if (!svg) { problems.push(`figure ${f.kind}: no inline <svg>`); continue; }
    const tag = svg[0].slice(0, svg[0].indexOf('>'));
    if (!/\brole="img"/.test(tag)) problems.push(`figure ${f.kind}: svg missing role="img"`);
    const label = (tag.match(/aria-label="([^"]*)"/) || [])[1];
    if (!label || label === '…') problems.push(`figure ${f.kind}: svg missing real aria-label`);
    const title = (svg[0].match(/<title>([^<]*)<\/title>/) || [])[1];
    if (!title || title === '…') problems.push(`figure ${f.kind}: svg missing real <title>`);
    if (!/<figcaption>[\s\S]*?<\/figcaption>/.test(f.body)) problems.push(`figure ${f.kind}: no <figcaption>`);
  }

  for (const kind of REQUIRED) {
    if (!kinds.includes(kind)) problems.push(`lesson missing required illustration kind: ${kind}`);
  }
  if (kinds.length > REQUIRED.length) {
    problems.push(`more .illus figures than the four kinds: ${kinds.join(', ')}`);
  }

  const external = [];
  if (/<img\b/i.test(html)) external.push('raster <img> tag');
  if (/src="https?:\/\//i.test(html)) external.push('network src URL');
  if (/src="data:image/i.test(html)) external.push('data:image source');
  if (/<script\b[^>]*src=/i.test(html)) external.push('external <script src>');
  for (const e of external) problems.push(`lesson is not self-contained: ${e}`);

  return problems;
}

let failed = 0;
function check(name, cond) {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}`);
  if (!cond) failed++;
}

/* Good lesson: four kinds, all marked up, nothing external. */
const good = `
<figure class="illus" data-illus="concept">
  <svg role="img" aria-label="Wortstellung" viewBox="0 0 520 240">
    <title>Wortstellung</title>
    <rect x="36" y="24" width="210" height="46" rx="9" fill="var(--accent)"/>
    <text x="56" y="53" fill="#fff" font-size="17">Subjekt</text>
  </svg>
  <figcaption>Das Verb steht an zweiter Stelle.</figcaption>
</figure>
<figure class="illus" data-illus="chart">
  <svg role="img" aria-label="Häufigkeit" viewBox="0 0 520 240">
    <title>Häufigkeit</title>
    <rect x="40" y="60" width="120" height="40" fill="var(--gold)"/>
  </svg>
  <figcaption>Die häufigsten Wörter.</figcaption>
</figure>
<figure data-illus="vocab" class="illus">
  <svg role="img" aria-label="Küche" viewBox="0 0 520 240">
    <title>Küche</title>
    <rect x="40" y="120" width="90" height="70" fill="var(--accent-soft)"/>
    <text x="48" y="150" font-size="14" fill="var(--ink)">der Kühlschrank</text>
  </svg>
  <figcaption>In der Küche.</figcaption>
</figure>
<figure class="illus" data-illus="sound">
  <svg role="img" aria-label="Aussprache" viewBox="0 0 520 240">
    <title>Aussprache</title>
    <path d="M120 180 q60 -90 120 0" fill="none" stroke="var(--accent)" stroke-width="3"/>
    <text x="140" y="210" font-size="14" fill="var(--ink)">lang i: biegen</text>
  </svg>
  <figcaption>Langes i — das Stirnrunzeln der Zunge.</figcaption>
</figure>
`;

check('good lesson audits clean', audit(good).length === 0);
check('attribute order (data-illus before class) still parses', audit(good).length === 0);

check('missing sound kind is caught',
  audit(good.replace(/<figure class="illus" data-illus="sound">[\s\S]*?<\/figure>\n/, '')).some(p => p.includes('sound')));

check('external <img> is caught',
  audit(good + '<img src="https://example.com/pic.png">').some(p => p.includes('not self-contained')));

check('data:image source is caught',
  audit(good.replace('fill="var(--accent)"', 'src="data:image/png;base64,AAAA"')).some(p => p.includes('data:image')));

check('network src URL is caught',
  audit(good.replace('fill="var(--gold)"', 'src="https://cdn.example.com/chart.svg"')).some(p => p.includes('network src')));

check('external script is caught',
  audit(good + '<script src="https://cdn.example.com/chart.js"></script>').some(p => p.includes('script')));

check('placeholder aria-label (…) is caught',
  audit(good.replace('aria-label="Küche"', 'aria-label="…"')).some(p => p.includes('aria-label')));

check('placeholder <title> (…) is caught',
  audit(good.replace('<title>Häufigkeit</title>', '<title>…</title>')).some(p => p.includes('<title>')));

check('missing figcaption is caught',
  audit(good.replace(/<figcaption>In der Küche\.<\/figcaption>/, '')).some(p => p.includes('figcaption')));

check('fifth .illus figure is caught',
  audit(good + '<figure class="illus" data-illus="extra"><svg role="img" aria-label="x" viewBox="0 0 1 1"><title>x</title></svg><figcaption>x</figcaption></figure>').some(p => p.includes('more .illus figures')));

console.log(failed === 0 ? '\nALL PASS' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
