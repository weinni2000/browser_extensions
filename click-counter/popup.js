const $ = (id) => document.getElementById(id);
let session = null;
let runs = [];
let currentSite = null; // host of the active tab, when we may see it

const send = (msg) => chrome.runtime.sendMessage(msg);

function fmt(sec) {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : `${m}`) + `:${String(s).padStart(2, '0')}`;
}

function elapsed() {
  if (!session?.startedAt) return 0;
  const end = session.running ? Date.now() : session.stoppedAt || Date.now();
  return Math.max(0, Math.round((end - session.startedAt) / 1000));
}

const siteText = (sites) => (sites || []).join(' + ');

function fmtDate(t) {
  if (!t) return '';
  const d = new Date(t);
  const opts = { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' };
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
  return d.toLocaleString(undefined, opts);
}

function render() {
  const s = session || {};
  $('clicks').textContent = s.clicks || 0;
  $('fields').textContent = (s.fields || []).length;
  $('time').textContent = fmt(elapsed());
  $('toggle').textContent = s.running ? 'Stop' : 'Start';
  $('toggle').classList.toggle('running', !!s.running);
  if (document.activeElement !== $('label')) $('label').value = s.label || '';

  const body = $('runs');
  body.replaceChildren();
  if (!runs.length) {
    body.innerHTML = '<tr><td colspan="4" class="muted">No runs yet. Start, do the task, Stop.</td></tr>';
    return;
  }
  for (const r of runs.slice(-15).reverse()) {
    const tr = document.createElement('tr');
    const first = document.createElement('td');
    const name = document.createElement('div');
    name.textContent = r.label || '—';
    const meta = document.createElement('div');
    meta.className = 'meta';
    meta.textContent = [siteText(r.sites), fmtDate(r.startedAt)].filter(Boolean).join(' · ');
    first.append(name, meta);
    tr.appendChild(first);
    for (const [v, cls] of [
      [r.clicks, 'n'],
      [r.fields, 'n'],
      [fmt(r.seconds), 'n'],
    ]) {
      const td = document.createElement('td');
      td.textContent = v;
      if (cls) td.className = cls;
      tr.appendChild(td);
    }
    body.appendChild(tr);
  }
}

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function exportCsv() {
  const iso = (t) => (t ? new Date(t).toISOString() : '');
  const rows = [
    ['label', 'site', 'started_at', 'stopped_at', 'seconds', 'clicks', 'fields'],
    ...runs.map((r) => [
      r.label, siteText(r.sites), iso(r.startedAt), iso(r.stoppedAt), r.seconds, r.clicks, r.fields,
    ]),
  ];
  const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = `click-counter-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$('toggle').addEventListener('click', () =>
  send(
    session?.running
      ? { type: 'stop' }
      : { type: 'start', label: $('label').value.trim(), site: currentSite }
  )
);
$('reset').addEventListener('click', () => send({ type: 'reset' }));
$('label').addEventListener('change', () => send({ type: 'setLabel', label: $('label').value.trim() }));
$('overlay').addEventListener('change', (e) => send({ type: 'setOverlay', value: e.target.checked }));
$('export').addEventListener('click', exportCsv);
$('clear').addEventListener('click', () => {
  if (confirm('Delete all saved runs?')) send({ type: 'clearRuns' });
});

// Opening the popup is the user gesture that grants activeTab: use it to
// put the counter into the current tab.
async function attachCurrentTab() {
  const el = $('tabstatus');
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const res = tab ? await send({ type: 'attach', tabId: tab.id }) : { ok: false };
    if (!res?.ok) throw new Error(res?.error);
    try {
      currentSite = new URL(tab.url).host || null; // readable thanks to activeTab
    } catch {}
    el.textContent = '✓ Counting in this tab';
    el.className = 'ok';
  } catch {
    el.textContent = "Can't count on this page (browser or Web Store pages are blocked).";
    el.className = 'err';
  }
}
attachCurrentTab();

chrome.storage.local.get(['session', 'runs', 'overlay']).then((d) => {
  session = d.session || null;
  runs = d.runs || [];
  $('overlay').checked = d.overlay !== false;
  render();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.session) session = changes.session.newValue || null;
  if (changes.runs) runs = changes.runs.newValue || [];
  if (changes.overlay) $('overlay').checked = changes.overlay.newValue !== false;
  render();
});

setInterval(() => session?.running && render(), 1000);
