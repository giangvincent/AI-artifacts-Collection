const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const E = require('../envelope');

const FIX = path.join(__dirname, 'fixtures');

test('valid full envelope parses fields and derives R1-R7', () => {
  const data = E.buildEnvelopeData(path.join(FIX, 'valid.md'));
  assert.equal(data.error, null);
  assert.deepEqual(data.validationErrors, []);
  assert.equal(data.frontmatter.version, 3);
  assert.equal(data.frontmatter.goal, 'Refactor auth module to use new token store');
  assert.equal(data.frontmatter.branch, 'feat/auth-token-store');
  assert.deepEqual(data.frontmatter.guidance_docs, ['docs/specs/automation-loop.md']);

  const gs = data.frontmatter.gate_status;
  assert.equal(gs.current_phase, 'test');
  assert.equal(gs.blocked, false);
  assert.equal(gs.reason, null);

  const ab = data.frontmatter.artifact_bundle;
  assert.equal(ab.proof_record, 'proof.md');
  assert.equal(ab.revised_plan, 'revised.md');

  // R1
  assert.equal(data.derived.r1.phase, 'test');
  assert.equal(data.derived.r1.blocked, false);

  // R2 phases
  const phases = data.derived.r2.phases;
  assert.equal(phases.length, 7);
  assert.equal(phases[0].status, 'done'); // plan
  assert.equal(phases[1].status, 'done'); // build
  assert.equal(phases[2].status, 'current'); // test
  assert.equal(phases[3].status, 'pending'); // merge

  // R3 rows include proof/revised
  const rows = data.derived.r3.rows;
  const labels = rows.map(r => r.label);
  assert.ok(labels.includes('Proof record'));
  assert.ok(labels.includes('Revised plan'));

  // R4 proof parsed
  const r4 = data.derived.r4;
  assert.equal(r4.status, 'parsed');
  assert.equal(r4.detail.statusLines, 3);
  assert.equal(r4.detail.pass, 2); // "pass" on Status line + extra word
  // at least counts
  assert.ok(r4.detail.fail >= 1);
  assert.ok(r4.detail.blocked >= 1);
  assert.equal(r4.detail.criteriaEntries, 3);

  // R5 revised + corrections
  assert.ok(data.derived.r5.revised);
  assert.equal(data.derived.r5.revised.summary, 'Revised plan proposal');
  assert.equal(data.derived.r5.none, false);

  // R6 guidance docs
  const docs = data.derived.r6.docs.map(d => d.path);
  assert.ok(docs.includes('skills/agent-loop/SKILL.md'));
  assert.ok(docs.includes('docs/specs/automation-loop.md'));

  // R7
  assert.equal(data.derived.r7.lastUpdated, '2026-03-14T09:42:00Z');
  assert.ok(data.derived.r7.artifactsPresent.length >= 1);
  assert.ok(data.derived.r7.bodyMentions.length >= 1);
});

test('missing required field reports error', () => {
  const data = E.buildEnvelopeData(path.join(FIX, 'missing.md'));
  assert.ok(data.validationErrors.length > 0);
  assert.ok(data.validationErrors.some(e => /goal is required/.test(e)));
});

test('invalid typed field reports error', () => {
  const data = E.buildEnvelopeData(path.join(FIX, 'invalid.md'));
  assert.ok(data.validationErrors.length > 0);
  assert.ok(data.validationErrors.some(e => /version must be an int/.test(e)));
  assert.ok(data.validationErrors.some(e => /current_phase unknown phase/.test(e) || /current_phase must be a string/.test(e)));
  assert.ok(data.validationErrors.some(e => /blocked must be a boolean/.test(e)));
});

test('blocked envelope has gate_status.blocked and reason', () => {
  const data = E.buildEnvelopeData(path.join(FIX, 'blocked.md'));
  assert.deepEqual(data.validationErrors, []);
  assert.equal(data.derived.r1.blocked, true);
  assert.equal(data.derived.r1.reason, 'waiting for approval');
  assert.equal(data.derived.r1.reasonDisplay, 'waiting for approval');
});

test('splitFrontmatter and validate and parseProof exports exist', () => {
  assert.equal(typeof E.splitFrontmatter, 'function');
  assert.equal(typeof E.validate, 'function');
  assert.equal(typeof E.resolvePointer, 'function');
  assert.equal(typeof E.firstHeadingOrLine, 'function');
  assert.equal(typeof E.parseProof, 'function');
  const split = E.splitFrontmatter('---\nversion: 1\n---\nbody');
  assert.equal(split.hadFrontmatter, true);
  assert.equal(split.frontmatter.version, 1);
});

test('firstHeadingOrLine prefers heading', () => {
  const t = 'first line\n# Heading\nsecond';
  assert.equal(E.firstHeadingOrLine(t), 'Heading');
});

test('firstHeadingOrLine falls back when no heading', () => {
  const t = '\nfirst nonempty\nsecond';
  assert.equal(E.firstHeadingOrLine(t), 'first nonempty');
});

test('parseProof counts across all lines', () => {
  const t = 'pass\nfail\nblocked\nStatus: pass';
  const r = E.parseProof(t);
  assert.equal(r.pass, 2);
  assert.equal(r.fail, 1);
  assert.equal(r.blocked, 1);
  assert.equal(r.statusLines, 1);
});
