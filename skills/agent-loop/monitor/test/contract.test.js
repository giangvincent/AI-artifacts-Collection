const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const REPO = path.resolve(__dirname, '..', '..', '..', '..');

function read(p) { return fs.readFileSync(path.join(REPO, p), 'utf8'); }

const TARGET_FILES = [
  'skills/agent-loop/SKILL.md',
  'README.md',
  'docs/WORKFLOWS.md',
  'docs/AUTOMATIONS.md',
  'GLOSSARY.md',
  'PORTABILITY.md',
];

function specFiles() {
  const dir = path.join(REPO, 'docs', 'specs');
  return fs.readdirSync(dir).filter(f => f.endsWith('.md')).map(f => path.join('docs/specs', f));
}

test('SKILL.md frontmatter has name: agent-loop', () => {
  const content = read('skills/agent-loop/SKILL.md');
  const m = content.match(/^---\n([\s\S]*?)\n---/);
  assert.ok(m, 'frontmatter missing');
  assert.match(m[1], /^name:\s*agent-loop\s*$/m);
});

test('no /verified-agent-loop invocation in target files (spec filenames allowed)', () => {
  const files = TARGET_FILES.concat(specFiles());
  for (const f of files) {
    let content = read(f);
    // Allow spec filenames and tsv references.
    content = content.replace(/verified-agent-loop\.(md|tsv|txt)/g, '');
    // Remove any remaining allowed historical path segments? Only filenames above.
    const matches = content.match(/\/verified-agent-loop/g);
    assert.equal(matches, null, `unexpected /verified-agent-loop in ${f}`);
  }
});

test('hard-gate markers present', () => {
  const combined = TARGET_FILES.concat(specFiles()).map(read).join('\n');
  assert.ok(combined.includes('Hard gate'), 'Hard gate missing');
  assert.ok(combined.includes('Approved by human:'), 'Approved by human: missing');
});

test('branch/no-merge markers present', () => {
  const combined = TARGET_FILES.concat(specFiles()).map(read).join('\n');
  assert.ok(combined.includes('agent-loop/<slug>-<YYYYMMDD-HHMM>'), 'branch pattern missing');
  assert.ok(combined.includes('never auto-merge'), 'never auto-merge missing');
  assert.ok(combined.includes('never push a merge'), 'never push a merge missing');
  assert.ok(combined.includes('ready to merge'), 'ready to merge missing');
});
