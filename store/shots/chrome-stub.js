// Fake chrome.* APIs so popup.js / content.js render with sample data for
// store screenshots. Pick the data set with ?scene=record or ?scene=runs.
(() => {
  const now = Date.now();
  const min = 60 * 1000;
  const runs = [
    { label: 'New contact', sites: ['crm-old.example.com'], startedAt: now - 50 * min, seconds: 142, clicks: 23, fields: 7 },
    { label: 'New contact', sites: ['crm-new.example.com'], startedAt: now - 40 * min, seconds: 71, clicks: 11, fields: 5 },
    { label: 'Create invoice', sites: ['crm-old.example.com'], startedAt: now - 30 * min, seconds: 205, clicks: 31, fields: 9 },
    { label: 'Create invoice', sites: ['crm-new.example.com'], startedAt: now - 20 * min, seconds: 118, clicks: 17, fields: 6 },
    { label: 'Approve timesheet', sites: ['crm-new.example.com'], startedAt: now - 10 * min, seconds: 38, clicks: 6, fields: 1 },
  ].map((r) => ({ ...r, stoppedAt: r.startedAt + r.seconds * 1000 }));

  const scenes = {
    record: {
      overlay: true,
      runs: runs.slice(0, 2),
      session: {
        running: true,
        label: 'New contact',
        startedAt: now - 97 * 1000,
        stoppedAt: null,
        clicks: 14,
        fields: ['a', 'b', 'c', 'd'],
      },
    },
    runs: {
      overlay: true,
      runs,
      session: {
        running: false,
        label: 'Approve timesheet',
        startedAt: runs[4].startedAt,
        stoppedAt: runs[4].stoppedAt,
        clicks: 6,
        fields: ['a'],
      },
    },
  };

  const data = scenes[new URLSearchParams(location.search).get('scene')] || scenes.record;
  window.chrome = {
    runtime: { sendMessage: () => Promise.resolve({ ok: true }) },
    tabs: { query: () => Promise.resolve([{ id: 1, url: 'https://crm-new.example.com/' }]) },
    storage: {
      local: { get: () => Promise.resolve(structuredClone(data)) },
      onChanged: { addListener() {} },
    },
  };
})();
