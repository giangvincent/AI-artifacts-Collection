/* Verifies the illustration contract: every arch lesson demonstrates its node
   with four inline-SVG figures (box, flow, data, tech), each accessible and
   self-contained — no <img>, no network sources, no chart libraries.
   Self-contained (fixture inline, no assets needed): runs anywhere the file is.
   Run: node test_illustrations.js */
const REQUIRED = ['box', 'flow', 'data', 'tech'];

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

/* Good lesson: four arch figures, all marked up, nothing external. */
const good = `
<figure class="illus" data-illus="box">
  <svg role="img" aria-label="Invite flow box context" viewBox="0 0 520 240">
    <title>Invite flow box context</title>
    <rect x="36" y="80" width="180" height="80" rx="9" fill="var(--teal-deep)"/>
    <text x="56" y="125" fill="#fff" font-size="17">Invite flow</text>
    <rect x="300" y="40" width="180" height="56" rx="9" fill="var(--paper-2)" stroke="var(--line)"/>
    <text x="318" y="74" fill="var(--ink)" font-size="15">Inviter</text>
    <rect x="300" y="144" width="180" height="56" rx="9" fill="var(--paper-2)" stroke="var(--line)"/>
    <text x="318" y="178" fill="var(--ink)" font-size="15">Database</text>
    <path d="M216 110h84" stroke="var(--ink)" stroke-width="2"/>
    <polygon points="300,110 290,105 290,115" fill="var(--ink)"/>
  </svg>
  <figcaption>The invite flow box sits between the inviter and the database.</figcaption>
</figure>
<figure class="illus" data-illus="flow">
  <svg role="img" aria-label="Invite creation sequence" viewBox="0 0 520 240">
    <title>Invite creation sequence</title>
    <rect x="40" y="40" width="120" height="44" rx="8" fill="var(--teal-bright)"/>
    <text x="58" y="68" fill="#04211d" font-size="15">1 Route</text>
    <rect x="200" y="98" width="120" height="44" rx="8" fill="var(--gold)"/>
    <text x="218" y="126" fill="#3a3000" font-size="15">2 Service</text>
    <rect x="360" y="156" width="120" height="44" rx="8" fill="var(--teal-deep)"/>
    <text x="378" y="184" fill="#fff" font-size="15">3 Store</text>
    <path d="M160 62 L200 120" stroke="var(--ink)" stroke-width="2"/>
    <path d="M320 120 L360 178" stroke="var(--ink)" stroke-width="2"/>
  </svg>
  <figcaption>The request crosses the route, service, and store in that order.</figcaption>
</figure>
<figure data-illus="data" class="illus">
  <svg role="img" aria-label="Invite row fields" viewBox="0 0 520 240">
    <title>Invite row fields</title>
    <rect x="70" y="34" width="380" height="172" rx="10" fill="var(--paper-2)" stroke="var(--line)"/>
    <text x="92" y="70" fill="var(--ink)" font-size="15">id · email · token · invited_by · expires_at</text>
    <line x1="92" y1="92" x2="428" y2="92" stroke="var(--line)"/>
    <text x="92" y="124" fill="var(--muted)" font-size="14">token is hashed; expires_at defaults to 7 days</text>
  </svg>
  <figcaption>The invite row is the payload that crosses the flow.</figcaption>
</figure>
<figure class="illus" data-illus="tech">
  <svg role="img" aria-label="Express router and service boundary" viewBox="0 0 520 240">
    <title>Express router and service boundary</title>
    <rect x="50" y="56" width="180" height="120" rx="9" fill="var(--teal-deep)"/>
    <text x="72" y="104" fill="#fff" font-size="16">Express router</text>
    <text x="72" y="132" fill="#fff" font-size="13">HTTP boundary</text>
    <rect x="290" y="56" width="180" height="120" rx="9" fill="var(--paper-2)" stroke="var(--line)"/>
    <text x="312" y="104" fill="var(--ink)" font-size="16">Invite service</text>
    <text x="312" y="132" fill="var(--muted)" font-size="13">business logic</text>
    <path d="M230 116h60" stroke="var(--ink)" stroke-width="2"/>
    <polygon points="290,116 280,111 280,121" fill="var(--ink)"/>
  </svg>
  <figcaption>The tech note maps the box to the Express/router boundary.</figcaption>
</figure>
`;

check('good lesson audits clean', audit(good).length === 0);
check('attribute order (data-illus before class) still parses', audit(good).length === 0);

check('missing tech kind is caught',
  audit(good.replace(/<figure class="illus" data-illus="tech">[\s\S]*?<\/figure>\n/, '')).some(p => p.includes('tech')));

check('external <img> is caught',
  audit(good + '<img src="https://example.com/pic.png">').some(p => p.includes('not self-contained')));

check('data:image source is caught',
  audit(good.replace('fill="var(--teal-deep)"', 'src="data:image/png;base64,AAAA"')).some(p => p.includes('data:image')));

check('network src URL is caught',
  audit(good.replace('fill="var(--gold)"', 'src="https://cdn.example.com/chart.svg"')).some(p => p.includes('network src')));

check('external script is caught',
  audit(good + '<script src="https://cdn.example.com/chart.js"></script>').some(p => p.includes('script')));

check('placeholder aria-label (…) is caught',
  audit(good.replace('aria-label="Invite row fields"', 'aria-label="…"')).some(p => p.includes('aria-label')));

check('placeholder <title> (…) is caught',
  audit(good.replace('<title>Invite creation sequence</title>', '<title>…</title>')).some(p => p.includes('<title>')));

check('missing figcaption is caught',
  audit(good.replace(/<figcaption>The invite row is the payload that crosses the flow\.<\/figcaption>/, '')).some(p => p.includes('figcaption')));

check('fifth .illus figure is caught',
  audit(good + '<figure class="illus" data-illus="extra"><svg role="img" aria-label="x" viewBox="0 0 1 1"><title>x</title></svg><figcaption>x</figcaption></figure>').some(p => p.includes('more .illus figures')));

console.log(failed === 0 ? '\nALL PASS' : `\n${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
