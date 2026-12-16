# Chrome Web Store listing: Click Counter

Copy each section into the matching field of the Developer Dashboard.
Build the upload files with `store/build.sh`.

---

## Package tab

Upload: `dist/click-counter-<version>.zip`

## Store listing tab

### Description

```
Click Counter measures how much effort a task takes in your browser: how many clicks, how many input fields you fill in, and how long it takes.

Press Start, do the task, press Stop. Each run is saved with its label, the website and the start date, so you can compare the same task on two different sites, or before and after a change. For example: "Create invoice" on your old system vs. the new one.

What it counts
• Clicks: real left mouse clicks in the tabs where you turned it on.
• Fields: every text box, dropdown or editor you type into or change. Each field counts once per run.
• Time: from Start to Stop.

Features
• Small on-page overlay with live counts and start/stop buttons (can be turned off).
• Counts carry on through page reloads.
• No access to websites until you click the extension icon on a page.
• Label your runs and see them side by side, with website and start date.
• Export all runs as a CSV file for a spreadsheet.

Useful for UX reviews, workflow redesigns, ERP/CRM configuration, onboarding docs, and anyone who wants to show in numbers that a process got simpler.

Privacy
Click Counter never records what you type or what is on the page. It only keeps the counts and your saved runs (label, website name, date), and they stay in your browser. Nothing is sent anywhere.
```

### Category

Developer Tools (or Productivity / Tools)

### Language

English

### Graphic assets

| Field | File |
|---|---|
| Store icon (128×128) | `click-counter/icons/icon128.png` |
| Screenshot 1 (1280×800) | `store/images/screenshot-1-record.png` |
| Screenshot 2 (1280×800) | `store/images/screenshot-2-runs.png` |
| Small promo tile (440×280) | `store/images/promo-small-440x280.png` |

### Additional fields

- Official URL: none
- Homepage URL: link to the repository or the privacy policy page, if public
- Support URL: an email address or issue tracker you want to use for support

## Privacy practices tab

### Single purpose

```
Counts the clicks, filled input fields and elapsed time of a task the user is performing in the browser, so the user can measure and compare how much effort the task takes.
```

### Permission justifications

**storage**
```
Saves the current counts (clicks, number of fields, start and stop time), the list of finished runs and the overlay on/off setting locally in the browser, so counting continues across page reloads.
```

**activeTab**
```
When the user clicks the extension icon, the extension gets access to the current tab only, so it can count clicks and changed input fields there. It has no access to any other site.
```

**scripting**
```
Used to inject the counting script into the tab the user activated with activeTab, and to re-inject it after that tab reloads. The script only listens for mouse clicks and input events to increase the counters and shows a small overlay. It does not read page content, does not read or store what the user types, and makes no network requests.
```

### Remote code

```
No, I am not using remote code.
```

### Data usage

Do **not** tick any data category. Nothing is collected: no data is sent from the user's device to the developer or anyone else. (The Web Store's definition of "collect" is transmitting data off the device.)

Tick all three certifications:
- I do not sell or transfer user data to third parties, outside of the approved use cases.
- I do not use or transfer user data for purposes that are unrelated to my item's single purpose.
- I do not use or transfer user data to determine creditworthiness or for lending purposes.

### Privacy policy URL

Publish `store/privacy-policy.md` somewhere public (for example a GitHub repo or your website) and paste its URL.

## Distribution tab

- Visibility: **Unlisted** for team use (only people with the link), or **Public**.
- Regions: All regions.
