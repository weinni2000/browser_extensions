// Single owner of the session state. Content scripts and the popup send
// messages; all writes go through one queue so concurrent clicks from
// several tabs/frames never overwrite each other.

const DEFAULT_SESSION = {
  running: false,
  startedAt: null,
  stoppedAt: null,
  clicks: 0,
  fields: [],
  sites: [],
  label: '',
};

// Host name of the page a message came from (null for the popup).
function siteOf(sender) {
  const url = sender?.tab?.url || sender?.url;
  if (!sender?.tab || !url) return null;
  try {
    return new URL(url).host || null;
  } catch {
    return null;
  }
}

function withSite(session, sender) {
  const site = siteOf(sender);
  if (!site || session.sites.includes(site)) return session;
  return { ...session, sites: [...session.sites, site] };
}

let queue = Promise.resolve();

function withState(fn) {
  const job = queue.then(async () => {
    const data = await chrome.storage.local.get(['session', 'runs', 'overlay']);
    const state = {
      session: { ...DEFAULT_SESSION, ...data.session },
      runs: data.runs || [],
      overlay: data.overlay !== false,
    };
    const changes = fn(state);
    if (changes) await chrome.storage.local.set(changes);
    return changes;
  });
  queue = job.catch(() => {});
  return job;
}

const handlers = {
  click: ({ session }, _msg, sender) =>
    session.running
      ? { session: withSite({ ...session, clicks: session.clicks + 1 }, sender) }
      : null,

  field: ({ session }, msg, sender) => {
    if (!session.running || !msg.key || session.fields.includes(msg.key)) return null;
    return { session: withSite({ ...session, fields: [...session.fields, msg.key] }, sender) };
  },

  start: ({ session }, msg, sender) => {
    const next = {
      ...DEFAULT_SESSION,
      running: true,
      startedAt: Date.now(),
      label: msg.label ?? session.label,
    };
    if (msg.site) next.sites = [msg.site];
    return { session: withSite(next, sender) };
  },

  stop: ({ session, runs }) => {
    if (!session.running) return null;
    const stoppedAt = Date.now();
    const run = {
      label: session.label,
      startedAt: session.startedAt,
      stoppedAt,
      seconds: Math.round((stoppedAt - session.startedAt) / 1000),
      clicks: session.clicks,
      fields: session.fields.length,
      sites: session.sites,
    };
    return { session: { ...session, running: false, stoppedAt }, runs: [...runs, run] };
  },

  reset: ({ session }) => ({ session: { ...DEFAULT_SESSION, label: session.label } }),

  setLabel: ({ session }, msg) => ({ session: { ...session, label: msg.label || '' } }),

  setOverlay: (_, msg) => ({ overlay: !!msg.value }),

  clearRuns: () => ({ runs: [] }),
};

// ---- Injection (activeTab + scripting, no host permissions) ---------------
// The counter runs only in tabs where the user opened the popup. Those tab
// ids are remembered so the script can be put back after a reload, which
// works as long as Chrome still grants activeTab for that tab.

async function trackedTabs() {
  const { tabs = [] } = await chrome.storage.session.get('tabs');
  return new Set(tabs);
}

async function setTracked(tabId, on) {
  const tabs = await trackedTabs();
  if (on) tabs.add(tabId);
  else tabs.delete(tabId);
  await chrome.storage.session.set({ tabs: [...tabs] });
}

async function inject(tabId) {
  // Top frame first: if this fails we have no access to the tab at all.
  await chrome.scripting.executeScript({ target: { tabId }, files: ['content.js'] });
  // Then any frames we may access; cross-origin frames are skipped.
  await chrome.scripting
    .executeScript({ target: { tabId, allFrames: true }, files: ['content.js'] })
    .catch(() => {});
}

async function attach(tabId) {
  await inject(tabId);
  await setTracked(tabId, true);
}

chrome.tabs.onUpdated.addListener(async (tabId, info) => {
  if (info.status !== 'complete') return;
  if (!(await trackedTabs()).has(tabId)) return;
  try {
    await inject(tabId);
  } catch {
    // Access was lost (e.g. navigated to another site). Clicking the
    // extension icon in that tab attaches it again.
    await setTracked(tabId, false);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => setTracked(tabId, false));

// ---- Messages ---------------------------------------------------------------
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg?.type === 'attach') {
    attach(msg.tabId).then(
      () => sendResponse({ ok: true }),
      (err) => sendResponse({ ok: false, error: String(err?.message || err) })
    );
    return true;
  }
  const handler = handlers[msg?.type];
  if (!handler) return false;
  withState((state) => handler(state, msg, sender)).then(
    () => sendResponse({ ok: true }),
    (err) => sendResponse({ ok: false, error: String(err) })
  );
  return true; // async response
});
