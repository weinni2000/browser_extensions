# browser_extensions

Small Chrome extensions, loaded unpacked.

## click-counter

Measures one task at a time: **clicks**, **input fields filled** and **elapsed time**.
The counts survive page reloads and work across tabs. Each finished run is saved and can be exported as CSV.

### Install

1. Open `chrome://extensions` and switch on **Developer mode**.
2. Click **Load unpacked** and choose the `click-counter/` folder.
3. Reload any tabs that were already open (the content script only loads into new or reloaded pages).

### Use

1. Click the extension icon, enter a task label (optional), then press **Start**. You can also use the start button on the page overlay.
2. Do the task.
3. Press **Stop**. The run appears in the popup's list.
4. Press **Export CSV** to download all runs (`label, started_at, stopped_at, seconds, clicks, fields`).

### What counts

- **Click**: a real left mouse press anywhere on a page (all frames). Clicks on the overlay itself are ignored. Keyboard actions (Enter, Tab) are not counted as clicks.
- **Field**: an input, textarea, select or rich-text editor you type into or change. Each field counts once per run. A field is identified by the page URL plus its `name`, `id`, label or position, so the same field on two different records counts twice.
- **Time**: from Start to Stop.
