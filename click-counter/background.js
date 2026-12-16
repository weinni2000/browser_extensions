// Single owner of the session state. Content scripts and the popup send
// messages; all writes go through one queue so concurrent clicks from
// several tabs/frames never overwrite each other.

const DEFAULT_SESSION = {
  running: false,
  startedAt: null,
  stoppedAt: null,
  clicks: 0,
  fields: [],
  label: '',
};

let queue = Promise.resolve();

function withState(fn) {
  const job = queue.then(async () => {
    const data = await chrome.storage.local.get(['session', 'runs', 'overlay']);
    const state = {
      session: { ...DEFAULT_SESSION, ...(data.session || {}) },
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
  click: ({ session }) =>
    session.running ? { session: { ...session, clicks: session.clicks + 1 } } : null,

  field: ({ session }, msg) => {
    if (!session.running || !msg.key || session.fields.includes(msg.key)) return null;
    return { session: { ...session, fields: [...session.fields, msg.key] } };
  },

  start: ({ session }, msg) => ({
    session: {
      ...DEFAULT_SESSION,
      running: true,
      startedAt: Date.now(),
      label: msg.label ?? session.label,
    },
  }),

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
    };
    return { session: { ...session, running: false, stoppedAt }, runs: [...runs, run] };
  },

  reset: ({ session }) => ({ session: { ...DEFAULT_SESSION, label: session.label } }),

  setLabel: ({ session }, msg) => ({ session: { ...session, label: msg.label || '' } }),

  setOverlay: (_, msg) => ({ overlay: !!msg.value }),

  clearRuns: () => ({ runs: [] }),
};

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  const handler = handlers[msg?.type];
  if (!handler) return false;
  withState((state) => handler(state, msg)).then(
    () => sendResponse({ ok: true }),
    (err) => sendResponse({ ok: false, error: String(err) })
  );
  return true; // async response
});
