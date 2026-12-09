'use strict';

const POLL_MS = 2000;
const $ = (id) => document.getElementById(id);

function esc(s) {
  if (s === null || s === undefined) return '';
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function badgeForResolved(r) {
  if (!r) return '<span class="badge none">none</span>';
  if (r.kind === 'none') return '<span class="badge none">none</span>';
  if (r.kind === 'sha') return '<span class="badge sha">SHA</span>';
  if (r.kind === 'url') return '<span class="badge link">link</span>';
  if (r.kind === 'file-url' || r.kind === 'path') {
    if (r.exists === true) return '<span class="badge ok">exists</span>';
    if (r.exists === false) return '<span class="badge missing">missing</span>';
    return '<span class="badge link">link</span>';
  }
  return '<span class="badge none">?</span>';
}

function openLink(r, raw) {
  if (!r) return esc(raw);
  if (r.open) {
    return `<a href="${esc(r.open)}" target="_blank" rel="noopener">${esc(r.resolved)}</a>`;
  }
  if (r.kind === 'url') {
    return `<a href="${esc(r.resolved)}" target="_blank" rel="noopener">${esc(r.resolved)}</a>`;
  }
  return `<span class="mono">${esc(r.resolved !== null ? r.resolved : (raw === null ? '' : raw))}</span>`;
}

function renderErrors(data) {
  const el = $('errors');
  const errs = data.validationErrors || [];
  const topErr = data.error;
  const all = [];
  if (topErr) all.push(topErr);
  all.push(...errs);
  if (all.length === 0) { el.style.display = 'none'; el.innerHTML = ''; return; }
  el.style.display = '';
  el.innerHTML = '<h2>Errors</h2><ul class="clean">' + all.map(e => '<li>• ' + esc(e) + '</li>').join('') + '</ul>';
}

function renderWarnings(data) {
  const el = $('warnings');
  const ws = data.warnings || [];
  if (ws.length === 0) { el.style.display = 'none'; el.innerHTML = ''; return; }
  el.style.display = '';
  el.innerHTML = '<h2>Warnings</h2><ul class="clean">' + ws.map(w => '<li>• ' + esc(w) + '</li>').join('') + '</ul>';
}

function renderR1(d) {
  const r1 = d.derived.r1;
  const el = $('r1');
  let html = '';
  html += '<div class="phase-name">' + esc(r1.phase || '(unknown)') + '</div>';
  if (r1.blocked) {
    html += '<div class="blocked-banner">BLOCKED: ' + esc(r1.reasonDisplay || '(no reason provided)') + '</div>';
  } else {
    html += '<div class="muted">Not blocked</div>';
  }
  el.innerHTML = html;
}

function renderR2(d) {
  const phases = d.derived.r2.phases;
  const el = $('r2');
  el.innerHTML = phases.map(p => `<div class="phase ${esc(p.status)}">${esc(p.name)}<br><span class="muted">${esc(p.status)}</span></div>`).join('');
}

function renderR3(d) {
  const rows = d.derived.r3.rows;
  const el = $('r3');
  let html = '<div>';
  for (const row of rows) {
    const r = row.resolved;
    html += '<div class="row">';
    html += '<div class="label">' + esc(row.label) + (row.isArrayItem ? ' #' + (row.index !== undefined ? row.index + 1 : '') : '') + '</div>';
    html += '<div class="val">' + openLink(r, row.raw) + ' ' + badgeForResolved(r) + '</div>';
    html += '</div>';
  }
  html += '</div>';
  el.innerHTML = html;
}

function renderR4(d) {
  const r4 = d.derived.r4;
  const el = $('r4');
  if (r4.status === 'none') {
    el.innerHTML = '<div>' + esc(r4.detail) + '</div>';
    return;
  }
  if (r4.status === 'parsed') {
    const det = r4.detail;
    let html = '<div class="status-line">pass: ' + det.pass + ', fail: ' + det.fail + ', blocked: ' + det.blocked + ' (of ' + det.statusLines + ' status lines)</div>';
    html += '<div class="muted">criteria entries (###): ' + det.criteriaEntries + ' — ' + esc(det.note) + '</div>';
    if (det.samples && det.samples.length) {
      html += '<ul class="clean">' + det.samples.map(s => '<li class="status-line">' + esc(s) + '</li>').join('') + '</ul>';
    }
    if (det.excerpt) {
      html += '<details><summary>excerpt</summary><pre class="small">' + esc(det.excerpt) + '</pre></details>';
    }
    el.innerHTML = html;
    return;
  }
  // unreadable / missing / link-only
  let extra = '';
  if (r4.pointer) extra = ' ' + esc(r4.pointer);
  el.innerHTML = '<div>' + esc(r4.detail) + extra + '</div>';
}

function renderR5(d) {
  const r5 = d.derived.r5;
  const el = $('r5');
  if (r5.none) {
    el.innerHTML = '<div>No self-improvement artifacts.</div>';
    return;
  }
  let html = '';
  if (r5.revised) {
    const r = r5.revised.resolved;
    html += '<div class="row"><div class="label">Revised plan</div><div class="val">' + openLink(r, r5.revised.raw) + ' ' + badgeForResolved(r);
    if (r5.revised.summary) html += '<div class="muted">Summary: ' + esc(r5.revised.summary) + '</div>';
    html += '</div></div>';
  } else {
    html += '<div class="row"><div class="label">Revised plan</div><div class="val">none</div></div>';
  }
  if (r5.corrections && r5.corrections.length) {
    for (const c of r5.corrections) {
      const r = c.resolved;
      html += '<div class="row"><div class="label">Correction record</div><div class="val">' + openLink(r, c.raw) + ' ' + badgeForResolved(r);
      if (c.summary) html += '<div class="muted">Summary: ' + esc(c.summary) + '</div>';
      html += '</div></div>';
    }
  }
  el.innerHTML = html;
}

function renderR6(d) {
  const docs = d.derived.r6.docs;
  const el = $('r6');
  let html = '<ul class="clean">';
  for (const doc of docs) {
    const r = doc.resolved;
    html += '<li>' + openLink(r, doc.path) + ' ' + badgeForResolved(r) + '</li>';
  }
  html += '</ul>';
  el.innerHTML = html;
}

function renderR7(d) {
  const r7 = d.derived.r7;
  const el = $('r7');
  let html = '';
  html += '<div><strong>Last updated:</strong> ' + esc(r7.lastUpdated || '(not recorded)') + '</div>';
  html += '<div><strong>Artifacts present:</strong></div>';
  if (r7.artifactsPresent && r7.artifactsPresent.length) {
    html += '<ul class="clean">' + r7.artifactsPresent.map(a => '<li class="mono">' + esc(a) + '</li>').join('') + '</ul>';
  } else {
    html += '<div class="muted">(none)</div>';
  }
  if (r7.bodyMentions && r7.bodyMentions.length) {
    html += '<div><strong>Body mentions (dates):</strong></div>';
    html += '<ul class="clean">' + r7.bodyMentions.map(m => '<li>' + esc(m) + '</li>').join('') + '</ul>';
  }
  el.innerHTML = html;
}


function renderBody(d) {
  $('body').textContent = d.body || '';
  $('envelopePath').textContent = d.envelopePath;
}

function renderAll(data) {
  renderErrors(data);
  renderWarnings(data);
  if (data.derived) {
    renderR1(data);
    renderR2(data);
    renderR3(data);
    renderR4(data);
    renderR5(data);
    renderR6(data);
    renderR7(data);
  }
  renderBody(data);
  $('lastFetched').textContent = 'last fetched: ' + new Date().toLocaleTimeString();
}

async function fetchEnvelope() {
  try {
    const res = await fetch('/api/envelope', { cache: 'no-store' });
    const data = await res.json();
    renderAll(data);
  } catch (e) {
    $('errors').style.display = '';
    $('errors').innerHTML = '<h2>Errors</h2><ul class="clean"><li>Fetch failed: ' + esc(e && e.message ? e.message : e) + '</li></ul>';
  }
}

fetchEnvelope();
setInterval(fetchEnvelope, POLL_MS);
