#!/usr/bin/env node
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const yaml = require('./vendor/js-yaml.cjs.js');

const PHASES = ['plan', 'build', 'test', 'merge', 'review', 'self-improvement', 'done'];
const DEFAULT_GUIDANCE = [
  'docs/specs/automation-loop.md',
  'docs/specs/verified-agent-loop.md',
  'skills/agent-loop/SKILL.md',
];
const SHA_RE = /^[0-9a-f]{7,40}(\.\.[0-9a-f]{7,40})?$/;

function parseArgs(argv) {
  const out = { envelope: null, port: 4173 };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--envelope' || a === '-e') { out.envelope = argv[++i]; }
    else if (a === '--port' || a === '-p') { out.port = parseInt(argv[++i], 10); }
    else if (a.startsWith('--envelope=')) { out.envelope = a.split('=').slice(1).join('='); }
    else if (a.startsWith('--port=')) { out.port = parseInt(a.split('=').slice(1).join('='), 10); }
  }
  return out;
}

function findRepoRoot(startDir) {
  let dir = startDir;
  while (true) {
    try {
      const st = fs.statSync(path.join(dir, '.git'));
      if (st) return dir;
    } catch (e) {}
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return startDir;
}

function normalizeLF(s) { return s.replace(/\r\n/g, '\n').replace(/\r/g, '\n'); }

function splitFrontmatter(raw) {
  const text = normalizeLF(raw);
  const lines = text.split('\n');
  if (lines.length === 0 || lines[0].trim() !== '---') {
    return { frontmatter: null, body: text, parseError: null, hadFrontmatter: false };
  }
  // find closing ---
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim() === '---') { end = i; break; }
  }
  if (end === -1) {
    return { frontmatter: null, body: text, parseError: 'Unclosed frontmatter: missing closing ---', hadFrontmatter: true };
  }
  const fmText = lines.slice(1, end).join('\n');
  const body = lines.slice(end + 1).join('\n');
  let parsed = null;
  let parseError = null;
  try {
    parsed = yaml.load(fmText, { schema: yaml.DEFAULT_SCHEMA });
  } catch (e) {
    parseError = String(e && e.message ? e.message : e);
  }
  return { frontmatter: parsed, body, parseError, hadFrontmatter: true, fmText };
}

function isStr(x) { return typeof x === 'string'; }
function isBool(x) { return typeof x === 'boolean'; }
function isInt(x) { return typeof x === 'number' && Number.isInteger(x) && !Number.isNaN(x); }
function isArr(x) { return Array.isArray(x); }
function isObj(x) { return x !== null && typeof x === 'object' && !Array.isArray(x); }
function isStrOrNull(x) { return x === null || typeof x === 'string'; }

function validate(fm) {
  const errors = [];
  const warnings = [];
  if (fm === null || fm === undefined) {
    errors.push('frontmatter is missing or empty');
    return { errors, warnings };
  }
  if (!isObj(fm)) {
    errors.push('frontmatter must be a YAML mapping/object');
    return { errors, warnings };
  }
  // version
  if (fm.version === undefined) errors.push('frontmatter.version is required');
  else if (!isInt(fm.version) || fm.version < 1) errors.push('frontmatter.version must be an int >= 1 (got ' + JSON.stringify(fm.version) + ')');
  // goal
  if (fm.goal === undefined) errors.push('frontmatter.goal is required');
  else if (!isStr(fm.goal)) errors.push('frontmatter.goal must be a string (got ' + typeof fm.goal + ')');
  // acceptance_criteria
  if (fm.acceptance_criteria === undefined) errors.push('frontmatter.acceptance_criteria is required');
  else if (!isArr(fm.acceptance_criteria)) errors.push('frontmatter.acceptance_criteria must be a list (got ' + typeof fm.acceptance_criteria + ')');
  else if (!fm.acceptance_criteria.every(isStr)) errors.push('frontmatter.acceptance_criteria must be a list of strings');
  // scope
  if (fm.scope === undefined) errors.push('frontmatter.scope is required');
  else if (!isObj(fm.scope)) errors.push('frontmatter.scope must be an object (got ' + typeof fm.scope + ')');
  else {
    if (fm.scope.in === undefined) errors.push('frontmatter.scope.in is required');
    else if (!isArr(fm.scope.in)) errors.push('frontmatter.scope.in must be a list (got ' + typeof fm.scope.in + ')');
    else if (!fm.scope.in.every(isStr)) errors.push('frontmatter.scope.in must be a list of strings');
    if (fm.scope.non_goals === undefined) errors.push('frontmatter.scope.non_goals is required');
    else if (!isArr(fm.scope.non_goals)) errors.push('frontmatter.scope.non_goals must be a list (got ' + typeof fm.scope.non_goals + ')');
    else if (!fm.scope.non_goals.every(isStr)) errors.push('frontmatter.scope.non_goals must be a list of strings');
  }
  // changed_surface
  if (fm.changed_surface === undefined) errors.push('frontmatter.changed_surface is required');
  else if (!isArr(fm.changed_surface)) errors.push('frontmatter.changed_surface must be a list (got ' + typeof fm.changed_surface + ')');
  else if (!fm.changed_surface.every(isStr)) errors.push('frontmatter.changed_surface must be a list of strings');
  // constraints_risks
  if (fm.constraints_risks === undefined) errors.push('frontmatter.constraints_risks is required');
  else if (!isArr(fm.constraints_risks)) errors.push('frontmatter.constraints_risks must be a list (got ' + typeof fm.constraints_risks + ')');
  else if (!fm.constraints_risks.every(isStr)) errors.push('frontmatter.constraints_risks must be a list of strings');
  // artifact_bundle
  const ab = fm.artifact_bundle;
  if (ab === undefined) errors.push('frontmatter.artifact_bundle is required');
  else if (!isObj(ab)) errors.push('frontmatter.artifact_bundle must be an object (got ' + typeof ab + ')');
  else {
    const keys = ['diff','proof_record','feature_map','judge_verdict','gate_cards','correction_records','revised_plan'];
    for (const k of keys) {
      if (ab[k] === undefined) errors.push('frontmatter.artifact_bundle.' + k + ' is required (key must be present)');
    }
    if (ab.diff !== undefined && !isStrOrNull(ab.diff)) errors.push('frontmatter.artifact_bundle.diff must be string or null');
    if (ab.proof_record !== undefined && !isStrOrNull(ab.proof_record)) errors.push('frontmatter.artifact_bundle.proof_record must be string or null');
    if (ab.feature_map !== undefined && !isStrOrNull(ab.feature_map)) errors.push('frontmatter.artifact_bundle.feature_map must be string or null');
    if (ab.judge_verdict !== undefined && !isStrOrNull(ab.judge_verdict)) errors.push('frontmatter.artifact_bundle.judge_verdict must be string or null');
    if (ab.gate_cards !== undefined && (!isArr(ab.gate_cards) || !ab.gate_cards.every(isStr))) errors.push('frontmatter.artifact_bundle.gate_cards must be a list of strings');
    if (ab.correction_records !== undefined && (!isArr(ab.correction_records) || !ab.correction_records.every(isStr))) errors.push('frontmatter.artifact_bundle.correction_records must be a list of strings');
    if (ab.revised_plan !== undefined && !isStrOrNull(ab.revised_plan)) errors.push('frontmatter.artifact_bundle.revised_plan must be string or null');
  }
  // gate_status
  const gs = fm.gate_status;
  if (gs === undefined) errors.push('frontmatter.gate_status is required');
  else if (!isObj(gs)) errors.push('frontmatter.gate_status must be an object (got ' + typeof gs + ')');
  else {
    if (gs.current_phase === undefined) errors.push('frontmatter.gate_status.current_phase is required');
    else if (!isStr(gs.current_phase)) errors.push('frontmatter.gate_status.current_phase must be a string (got ' + typeof gs.current_phase + ')');
    if (gs.blocked === undefined) errors.push('frontmatter.gate_status.blocked is required');
    else if (!isBool(gs.blocked)) errors.push('frontmatter.gate_status.blocked must be a boolean (got ' + typeof gs.blocked + ')');
    if (gs.reason === undefined) errors.push('frontmatter.gate_status.reason is required (key must be present)');
    else if (!isStrOrNull(gs.reason)) errors.push('frontmatter.gate_status.reason must be string or null (got ' + typeof gs.reason + ')');
    if (gs.blocked === true && (gs.reason === null || (isStr(gs.reason) && gs.reason.trim() === ''))) {
      warnings.push('gate_status.blocked is true but reason is null/empty (R1 renders placeholder)');
    }
  }
  // branch (monitor v1 addition, required)
  if (fm.branch === undefined) errors.push('frontmatter.branch is required');
  else if (!isStr(fm.branch)) errors.push('frontmatter.branch must be a string (got ' + typeof fm.branch + ')');
  // updated_at optional
  if (fm.updated_at !== undefined && !isStr(fm.updated_at)) errors.push('frontmatter.updated_at must be a string (got ' + typeof fm.updated_at + ')');
  // guidance_docs optional
  if (fm.guidance_docs !== undefined) {
    if (!isArr(fm.guidance_docs) || !fm.guidance_docs.every(isStr)) {
      errors.push('frontmatter.guidance_docs must be a list of strings (got ' + (isArr(fm.guidance_docs) ? 'list with non-string' : typeof fm.guidance_docs) + ')');
    }
  }
  // current_phase known?
  if (isObj(gs) && isStr(gs.current_phase) && !PHASES.includes(gs.current_phase)) {
    errors.push('frontmatter.gate_status.current_phase unknown phase: ' + JSON.stringify(gs.current_phase));
  }
  return { errors, warnings };
}

function resolvePointer(ptr, repoRoot) {
  const raw = (ptr === null || ptr === undefined) ? null : String(ptr).trim();
  if (raw === null || raw === '') {
    return { raw: ptr, kind: 'none', resolved: null, exists: false, open: null, isFile: false };
  }
  // URL
  if (/^https?:\/\//i.test(raw) || /^file:\/\//i.test(raw)) {
    if (/^file:\/\//i.test(raw)) {
      let p = raw.replace(/^file:\/\//i, '');
      // handle file:/// 
      try { p = decodeURIComponent(p); } catch (e) {}
      if (process.platform === 'win32' && /^\/[a-zA-Z]:/.test(p)) p = p.slice(1);
      let exists = false;
      try { exists = fs.statSync(p).isFile(); } catch (e) { exists = false; }
      return { raw: ptr, kind: 'file-url', resolved: p, exists, open: exists ? raw : null, isFile: true };
    }
    return { raw: ptr, kind: 'url', resolved: raw, exists: null, open: raw, isFile: false };
  }
  // SHA / commit range
  if (SHA_RE.test(raw) && !raw.includes('/')) {
    return { raw: ptr, kind: 'sha', resolved: raw, exists: null, open: null, isFile: false };
  }
  // absolute path
  let resolved = raw;
  if (!path.isAbsolute(raw)) {
    resolved = path.join(repoRoot, raw);
  }
  let exists = false;
  let isFile = false;
  try {
    const st = fs.statSync(resolved);
    exists = true;
    isFile = st.isFile();
  } catch (e) { exists = false; }
  const open = (exists && isFile) ? ('file://' + resolved) : null;
  return { raw: ptr, kind: 'path', resolved, exists, open, isFile };
}

function readTextSafe(p, maxBytes) {
  try {
    const st = fs.statSync(p);
    if (!st.isFile()) return null;
    if (st.size > (maxBytes || 1024 * 1024)) {
      // read first maxBytes
      const fd = fs.openSync(p, 'r');
      const buf = Buffer.alloc(maxBytes || (200 * 1024));
      const n = fs.readSync(fd, buf, 0, buf.length, 0);
      fs.closeSync(fd);
      return buf.slice(0, n).toString('utf8');
    }
    return fs.readFileSync(p, 'utf8');
  } catch (e) {
    return null;
  }
}

function firstHeadingOrLine(text) {
  if (!text) return null;
  const lines = text.split(/\n/);
  for (const l of lines) {
    const t = l.trim();
    if (!t) continue;
    if (t.startsWith('#')) return t.replace(/^#+\s*/, '').trim();
    return t.slice(0, 120);
  }
  return null;
}

function parseProof(text) {
  if (!text) return { readable: false };
  const lines = text.split(/\n/);
  let statusLines = 0;
  let pass = 0, fail = 0, blocked = 0;
  let criteria = 0;
  const statusSamples = [];
  for (const l of lines) {
    const m = l.match(/Status\s*:\s*(.*)/i);
    if (m) {
      statusLines++;
      const val = m[1].toLowerCase();
      if (/\bpass\b/.test(val)) pass++;
      if (/\bfail\b/.test(val)) fail++;
      if (/\bblocked\b/.test(val)) blocked++;
      if (statusSamples.length < 20) statusSamples.push(l.trim().slice(0, 200));
    }
    if (/^###\s/.test(l.trim())) criteria++;
  }
  // also count word occurrences if no status lines? spec says count pass/fail/blocked words (case-insensitive, word boundary) possibly across file. But spec ties to status lines? "Count occurrences of pass, fail, blocked". I'll count in status line values primarily; if zero status lines, also scan whole text for words? Spec: "Scan lines for pattern Status: ... Count occurrences of pass, fail, blocked". Ambiguous. I'll count words in status-line values only, which is sensible. If no status lines, report 0.
  return {
    readable: true,
    statusLines,
    pass, fail, blocked,
    criteriaEntries: criteria,
    samples: statusSamples,
    note: statusLines === 0 ? "(no 'Status:' lines found; link only)" : 'best-effort parse',
  };
}

function buildEnvelopeData(envelopePath) {
  const result = {
    envelopePath,
    exists: false,
    repoRoot: null,
    error: null,
    warnings: [],
    validationErrors: [],
    frontmatter: null,
    body: '',
    hadFrontmatter: false,
    parseError: null,
    derived: null,
  };
  let raw = '';
  try {
    raw = fs.readFileSync(envelopePath, 'utf8');
    result.exists = true;
  } catch (e) {
    result.error = 'Cannot read envelope file: ' + (e && e.message ? e.message : e);
    return result;
  }
  const repoRoot = findRepoRoot(path.dirname(path.resolve(envelopePath)));
  result.repoRoot = repoRoot;

  const split = splitFrontmatter(raw);
  result.hadFrontmatter = split.hadFrontmatter;
  result.parseError = split.parseError;
  result.body = split.body || '';
  if (split.parseError) {
    result.validationErrors.push(split.parseError);
  }
  let fm = split.frontmatter;
  result.frontmatter = fm;

  // validate only if parsed
  let validation = { errors: [], warnings: [] };
  if (fm !== null && !split.parseError) {
    validation = validate(fm);
  } else if (fm === null && !split.parseError && split.hadFrontmatter) {
    validation.errors.push('frontmatter is empty');
  }
  // If no frontmatter at all
  if (!split.hadFrontmatter) {
    validation.errors.push('frontmatter block missing (expected --- delimiters at top)');
  }
  result.validationErrors = result.validationErrors.concat(validation.errors);
  result.warnings = result.warnings.concat(validation.warnings);

  // If fm null due to parse error, still try body. derived partially.
  const hasFm = isObj(fm) && !split.parseError;

  // R1
  let r1 = { phase: null, blocked: false, reason: null, reasonDisplay: null };
  if (hasFm) {
    const gs = fm.gate_status || {};
    r1.phase = (typeof gs.current_phase === 'string') ? gs.current_phase : null;
    r1.blocked = gs.blocked === true;
    r1.reason = (gs.reason === null || gs.reason === undefined) ? null : String(gs.reason);
    if (r1.blocked && (r1.reason === null || r1.reason.trim() === '')) {
      r1.reasonDisplay = '(no reason provided)';
    } else {
      r1.reasonDisplay = r1.reason;
    }
  }

  // R2
  let r2phases = PHASES.map((p) => ({ name: p, status: 'unknown' }));
  if (hasFm) {
    const cp = r1.phase;
    if (cp === 'done') {
      r2phases = PHASES.map((p) => ({ name: p, status: 'done' }));
    } else if (PHASES.includes(cp)) {
      const idx = PHASES.indexOf(cp);
      r2phases = PHASES.map((p, i) => {
        if (i < idx) return { name: p, status: 'done' };
        if (i === idx) return { name: p, status: r1.blocked ? 'blocked' : 'current' };
        return { name: p, status: 'pending' };
      });
    } else {
      r2phases = PHASES.map((p) => ({ name: p, status: 'unknown' }));
    }
  }

  // R3 artifact bundle
  const ab = (hasFm && isObj(fm.artifact_bundle)) ? fm.artifact_bundle : {};
  const pointerEntries = [];
  const addPointer = (key, label, val) => {
    if (Array.isArray(val)) return; // handled separately
    const r = resolvePointer(val, repoRoot);
    pointerEntries.push({ key, label, raw: val, resolved: r });
  };
  // ordered
  addPointer('diff', 'Diff / commit range', ab.diff);
  addPointer('proof_record', 'Proof record', ab.proof_record);
  addPointer('feature_map', 'Feature map', ab.feature_map);
  addPointer('judge_verdict', 'Judge verdict', ab.judge_verdict);
  // gate_cards array
  const gateCards = Array.isArray(ab.gate_cards) ? ab.gate_cards : [];
  const gateCardRows = gateCards.map((v, i) => ({ key: 'gate_cards', label: 'Gate cards', index: i, raw: v, resolved: resolvePointer(v, repoRoot) }));
  const correctionRecords = Array.isArray(ab.correction_records) ? ab.correction_records : [];
  const correctionRows = correctionRecords.map((v, i) => ({ key: 'correction_records', label: 'Correction records', index: i, raw: v, resolved: resolvePointer(v, repoRoot) }));
  addPointer('revised_plan', 'Revised plan', ab.revised_plan);

  // Build R3 list in order with arrays expanded
  const r3rows = [];
  r3rows.push(pointerEntries[0]); // diff
  r3rows.push(pointerEntries[1]); // proof
  r3rows.push(pointerEntries[2]); // feature_map
  r3rows.push(pointerEntries[3]); // judge
  if (gateCardRows.length === 0) {
    r3rows.push({ key: 'gate_cards', label: 'Gate cards', raw: null, resolved: resolvePointer(null, repoRoot), isArrayItem: false });
  } else {
    for (const gc of gateCardRows) r3rows.push({ key: gc.key, label: gc.label, raw: gc.raw, resolved: gc.resolved, isArrayItem: true, index: gc.index });
  }
  if (correctionRows.length === 0) {
    r3rows.push({ key: 'correction_records', label: 'Correction records', raw: null, resolved: resolvePointer(null, repoRoot), isArrayItem: false });
  } else {
    for (const cr of correctionRows) r3rows.push({ key: cr.key, label: cr.label, raw: cr.raw, resolved: cr.resolved, isArrayItem: true, index: cr.index });
  }
  r3rows.push(pointerEntries[4]); // revised_plan

  // R4 proof-of-work
  let r4 = { pointer: ab.proof_record, status: 'none', detail: null };
  if (ab.proof_record === null || ab.proof_record === undefined || String(ab.proof_record).trim() === '') {
    r4.status = 'none';
    r4.detail = 'No proof record pointer.';
  } else {
    const pr = resolvePointer(ab.proof_record, repoRoot);
    if (pr.kind === 'path' || pr.kind === 'file-url') {
      if (pr.exists && pr.isFile) {
        const text = readTextSafe(pr.resolved, 500 * 1024);
        if (text === null) {
          r4.status = 'unreadable';
          r4.detail = '(link only / not parsed)';
        } else {
          r4.status = 'parsed';
          r4.detail = parseProof(text);
          r4.detail.excerpt = text.slice(0, 1200);
        }
      } else if (pr.exists === false) {
        r4.status = 'missing';
        r4.detail = '(link only / not parsed)';
      } else {
        r4.status = 'link-only';
        r4.detail = '(link only / not parsed)';
      }
    } else {
      r4.status = 'link-only';
      r4.detail = '(link only / not parsed)';
    }
  }

  // R5 self-improvement
  const revisedPtr = ab.revised_plan;
  let revisedInfo = null;
  if (revisedPtr !== null && revisedPtr !== undefined && String(revisedPtr).trim() !== '') {
    const r = resolvePointer(revisedPtr, repoRoot);
    let summary = null;
    if ((r.kind === 'path' || r.kind === 'file-url') && r.exists && r.isFile) {
      const text = readTextSafe(r.resolved, 200 * 1024);
      summary = firstHeadingOrLine(text);
    }
    revisedInfo = { raw: revisedPtr, resolved: r, summary };
  }
  const correctionInfos = correctionRecords.map((v) => {
    const r = resolvePointer(v, repoRoot);
    let summary = null;
    if ((r.kind === 'path' || r.kind === 'file-url') && r.exists && r.isFile) {
      const text = readTextSafe(r.resolved, 200 * 1024);
      summary = firstHeadingOrLine(text);
    }
    return { raw: v, resolved: r, summary };
  });
  const r5none = !revisedInfo && correctionInfos.length === 0;

  // R6 guidance
  const extras = (hasFm && Array.isArray(fm.guidance_docs)) ? fm.guidance_docs : [];
  const guidanceList = [];
  const seen = new Set();
  for (const d of DEFAULT_GUIDANCE) {
    if (!seen.has(d)) { seen.add(d); guidanceList.push(d); }
  }
  for (const d of extras) {
    if (!seen.has(d)) { seen.add(d); guidanceList.push(d); }
  }
  const r6docs = guidanceList.map((d) => ({ path: d, resolved: resolvePointer(d, repoRoot) }));

  // R7
  const lastUpdated = (hasFm && fm.updated_at) ? fm.updated_at : null;
  const artifactsPresent = r3rows
    .map((row) => row.resolved)
    .filter((r) => r && r.exists === true && r.isFile)
    .map((r) => r.resolved);
  // body mentions (lines with ISO dates)
  const bodyMentions = [];
  const bodyLines = (result.body || '').split(/\n/);
  for (const l of bodyLines) {
    if (/\d{4}-\d{2}-\d{2}/.test(l)) {
      const t = l.trim();
      if (t && bodyMentions.length < 15 && !bodyMentions.includes(t)) bodyMentions.push(t);
    }
  }

  result.derived = {
    r1,
    r2: { phases: r2phases },
    r3: { rows: r3rows },
    r4,
    r5: { revised: revisedInfo, corrections: correctionInfos, none: r5none },
    r6: { docs: r6docs },
    r7: { lastUpdated, artifactsPresent, bodyMentions },
  };

  // version for display
  return result;
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  const map = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.md': 'text/markdown; charset=utf-8',
    '.txt': 'text/plain; charset=utf-8',
  };
  return map[ext] || 'application/octet-stream';
}

const args = parseArgs(process.argv.slice(2));
if (!args.envelope) {
  console.error('Usage: node server.js --envelope <path> [--port 4173]');
  process.exit(1);
}
const envelopePath = path.resolve(args.envelope);
const port = args.port || 4173;
const publicDir = path.join(__dirname, 'public');

const server = http.createServer((req, res) => {
  const parsed = url.parse(req.url, true);
  const pathname = parsed.pathname || '/';
  if (pathname === '/api/envelope') {
    const data = buildEnvelopeData(envelopePath);
    const json = JSON.stringify(data);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(json);
    return;
  }
  // static
  let filePath = pathname === '/' ? path.join(publicDir, 'index.html') : path.join(publicDir, pathname.replace(/^\//, ''));
  // prevent traversal
  const resolved = path.resolve(filePath);
  if (!resolved.startsWith(path.resolve(publicDir))) {
    res.writeHead(403); res.end('Forbidden'); return;
  }
  fs.readFile(resolved, (err, buf) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentType(resolved) });
    res.end(buf);
  });
});

server.listen(port, () => {
  console.log('automation-monitor listening on http://localhost:' + port);
  console.log('envelope: ' + envelopePath);
});

server.on('error', (e) => {
  console.error('Server error:', e && e.message ? e.message : e);
  process.exit(1);
});
