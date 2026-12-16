(() => {
  if (window.__clickCounterLoaded) return;
  window.__clickCounterLoaded = true;

  const isTop = window === window.top;
  let session = null;
  let overlayEnabled = true;
  let host = null; // overlay element (top frame only)
  const sentFields = new Set(); // avoid messaging on every keystroke

  function send(msg) {
    try {
      chrome.runtime.sendMessage(msg).catch(() => {});
    } catch {
      // Extension was reloaded; this page's script is orphaned.
    }
  }

  // ---- Clicks -------------------------------------------------------------
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isTrusted || e.button !== 0 || !session?.running) return;
      if (host && e.composedPath().includes(host)) return; // ignore overlay
      send({ type: 'click' });
    },
    true
  );

  // ---- Input fields -------------------------------------------------------
  const SKIP_TYPES = new Set(['button', 'submit', 'reset', 'hidden', 'image', 'file']);

  function editableOf(el) {
    if (!(el instanceof Element)) return null;
    const ed = el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"]');
    if (!ed) return null;
    if (ed.tagName === 'INPUT' && SKIP_TYPES.has((ed.type || '').toLowerCase())) return null;
    return ed;
  }

  function cssPath(el) {
    const parts = [];
    while (el && el.nodeType === 1 && parts.length < 8) {
      let part = el.tagName.toLowerCase();
      if (el.parentElement) {
        const same = [...el.parentElement.children].filter((c) => c.tagName === el.tagName);
        if (same.length > 1) part += `:nth-of-type(${same.indexOf(el) + 1})`;
      }
      parts.unshift(part);
      el = el.parentElement;
    }
    return parts.join('>');
  }

  // Stable identity for a field: page URL + the nearest name/id/label.
  // (Odoo puts name="field_name" on the wrapping widget, so closest() finds it.)
  function fieldKey(ed) {
    const named = ed.getAttribute('name') ? ed : ed.closest('[name]');
    const id =
      named?.getAttribute('name') ||
      ed.id ||
      ed.getAttribute('aria-label') ||
      ed.getAttribute('placeholder') ||
      cssPath(ed);
    return `${location.href}|${id}`;
  }

  function onFieldInput(e) {
    if (!e.isTrusted || !session?.running) return;
    const ed = editableOf(e.composedPath()[0]);
    if (!ed) return;
    const key = fieldKey(ed);
    if (sentFields.has(key)) return;
    sentFields.add(key);
    send({ type: 'field', key });
  }
  document.addEventListener('input', onFieldInput, true);
  document.addEventListener('change', onFieldInput, true);

  // ---- Overlay (top frame only) -------------------------------------------
  function fmt(sec) {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    const mm = String(m).padStart(h ? 2 : 1, '0');
    return (h ? `${h}:` : '') + `${mm}:${String(s).padStart(2, '0')}`;
  }

  function elapsed() {
    if (!session?.startedAt) return 0;
    const end = session.running ? Date.now() : session.stoppedAt || Date.now();
    return Math.max(0, Math.round((end - session.startedAt) / 1000));
  }

  function buildOverlay() {
    host = document.createElement('div');
    host.style.cssText = 'all:initial;position:fixed;right:12px;bottom:12px;z-index:2147483647;';
    const root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `
      <style>
        .box{font:12px/1.5 ui-monospace,Menlo,monospace;background:#1e1e1e;color:#eee;
             padding:8px 10px;border-radius:8px;box-shadow:0 2px 10px rgba(0,0,0,.35);
             opacity:.92;min-width:150px;user-select:none}
        .row{display:flex;justify-content:space-between;gap:12px}
        .v{font-weight:bold}
        .rec{color:#ff5c5c}
        .btns{display:flex;gap:6px;margin-top:6px}
        button{flex:1;font:inherit;background:#333;color:#eee;border:1px solid #555;
               border-radius:4px;padding:2px 6px;cursor:pointer}
        button:hover{background:#444}
      </style>
      <div class="box">
        <div class="row"><span>status</span><span class="v" id="status"></span></div>
        <div class="row"><span>clicks</span><span class="v" id="clicks"></span></div>
        <div class="row"><span>fields</span><span class="v" id="fields"></span></div>
        <div class="row"><span>time</span><span class="v" id="time"></span></div>
        <div class="btns"><button id="toggle"></button><button id="reset">reset</button></div>
      </div>`;
    root.getElementById('toggle').addEventListener('click', () =>
      send({ type: session?.running ? 'stop' : 'start' })
    );
    root.getElementById('reset').addEventListener('click', () => send({ type: 'reset' }));
    document.documentElement.appendChild(host);
  }

  function render() {
    if (!isTop) return;
    if (!overlayEnabled) {
      if (host) host.style.display = 'none';
      return;
    }
    if (!host) buildOverlay();
    host.style.display = '';
    const r = host.shadowRoot;
    const s = session || {};
    const status = r.getElementById('status');
    status.textContent = s.running ? '● rec' : s.startedAt ? 'stopped' : 'idle';
    status.className = 'v' + (s.running ? ' rec' : '');
    r.getElementById('clicks').textContent = s.clicks || 0;
    r.getElementById('fields').textContent = (s.fields || []).length;
    r.getElementById('time').textContent = fmt(elapsed());
    r.getElementById('toggle').textContent = s.running ? 'stop' : 'start';
  }

  // ---- State sync ---------------------------------------------------------
  function applySession(next) {
    if (!next?.running || next.startedAt !== session?.startedAt) sentFields.clear();
    // Fields already counted (e.g. before a reload) don't need re-sending.
    for (const k of next?.fields || []) sentFields.add(k);
    session = next;
    render();
  }

  chrome.storage.local.get(['session', 'overlay']).then((d) => {
    overlayEnabled = d.overlay !== false;
    applySession(d.session || null);
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if (changes.overlay) overlayEnabled = changes.overlay.newValue !== false;
    if (changes.session) applySession(changes.session.newValue || null);
    else if (changes.overlay) render();
  });

  if (isTop) setInterval(() => session?.running && render(), 1000);
})();
