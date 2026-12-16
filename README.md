# browser_extensions

Small Chrome extensions, loaded unpacked.

## click-counter

Measures one task at a time: **clicks**, **input fields filled** and **elapsed time**.
The counts survive page reloads. Each finished run is saved and can be exported as CSV.

It asks for no access to websites up front (only `activeTab`): it counts in a tab once you click the extension icon there.

### Install

1. Open `chrome://extensions` and switch on **Developer mode**.
2. Click **Load unpacked** and choose the `click-counter/` folder.

### Use

1. Open the page you want to measure and click the extension icon. The popup shows "✓ Counting in this tab". If the task spans several tabs, click the icon once in each of them. Enter a task label (optional), then press **Start**. You can also use the start button on the page overlay.
2. Do the task.
3. Press **Stop**. The run appears in the popup's list.
4. Press **Export CSV** to download all runs (`label, site, started_at, stopped_at, seconds, clicks, fields`).

Each run remembers the website(s) it happened on and its start date, shown under the label in the list. To compare two sites, do one run on each (clicking the icon on each site first) with the same label.

### What counts

- **Click**: a real left mouse press in a tab where the counter is active (including same-site frames). Clicks on the overlay itself are ignored. Keyboard actions (Enter, Tab) are not counted as clicks.
- **Field**: an input, textarea, select or rich-text editor you type into or change. Each field counts once per run. A field is identified by the page URL plus its `name`, `id`, label or position, so the same field on two different records counts twice.
- **Time**: from Start to Stop.
