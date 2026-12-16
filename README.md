# Flight Planning

A phone-friendly cargo capacity app for a 737-800 Freighter (21,000 kg payload). It shows used vs unused capacity, each flight's revenue, cost and margin in MYR, and the red **target rate per kg** the remaining space must sell at to reach your target margin.

- **Live app:** https://claude.ai/artifact/FE3ydwxLpCX3i3tVcxKdkh (private to the owner unless shared)
- **App code:** `index.html`, a single page with no build step
- **Daily report:** `daily/report.js` builds the PDF. Run `cd daily && npm install` once, then `node report.js data.json`
- **Test data:** `sample-bookings.csv` (TST flights, not real bookings) and `test-run/`

The user guide follows.

---


**The problem:** the sales team can't see quickly how much of each 737-800 freighter's 21,000 kg payload is still unsold, so empty space flies without anyone selling it.
**The fix:** Flight Planning shows used and unused capacity as percentages for every flight, lists the flights still below your fill target with free kg and m³, and produces a daily PDF to work from.

Open the app: https://claude.ai/artifact/FE3ydwxLpCX3i3tVcxKdkh (works on phone and desktop; it is private to you until you share it).

## Mac app (works without Claude)
`Flight Planning.app` is a real Mac app with everything packed inside. It is installed in Applications, with a shortcut on the Desktop.
- Its data is kept on this Mac only, in `~/Library/Application Support/Flight Planning/data.json`. It does **not** sync with the live app on claude.ai, the iPhone or Android. Back that file up if the data matters.
- Download PDF and Upload bookings use the normal Mac Save and Open windows. Copy report text goes straight to the clipboard.
- To rebuild after a change to `index.html`: run `mac-app/build.sh` (needs only Apple's Command Line Tools), then copy `dist/Flight Planning.app` into Applications.
- It is signed for this Mac only. To install it on another Mac, build it there, or right-click the app and choose **Open** the first time.

## Install as an app on Mac, iPhone and Android
Both use your Claude sign-in and show the same live flights, revenue and settings.

**Mac**
1. Open the Claude desktop app and open Flight Planning (the link above).
2. Click **Install on desktop** under the 3D aircraft, or choose **Install as app** in the artifact's "…" menu. Click **Install** when Claude asks.
3. Open **Flight Planning** from Launchpad. To keep it in the Dock, right-click its Dock icon and choose **Options → Keep in Dock**.

**iPhone or iPad**
1. Install the **Claude** app from the App Store and sign in with the same account.
2. Scan `open-on-iphone.png` with the iPhone camera, or open the link above, and choose to open it in Claude.
3. Optional, for a Home Screen icon: open the link in **Safari**, sign in to Claude, tap **Share → Add to Home Screen**, name it Flight Planning, and tap **Add**.

**Android phone or tablet**
1. Install the **Claude** app from Google Play and sign in with the same account.
2. Scan `open-on-iphone.png` with the camera (it works on any phone), or open the link above, and choose to open it in Claude.
3. Optional, for a Home Screen icon: open the link in **Chrome**, sign in to Claude, tap the **⋮** menu, then **Add to Home screen** (or **Install app**), and confirm.

Some versions of the Claude Android app cannot save files. If **Download report (PDF)** says so, open Flight Planning in Chrome to save the PDF, or use **Copy report text**.

Uploading files, adding revenue and the Copy report text button all work on the phone. Saving the PDF on iPhone opens the share sheet, where you can choose Save to Files.

## 1. One-time setup
1. Scroll to **Aircraft and report settings**.
2. Check the **payload capacity** (default 21,000 kg).
3. **Usable volume (m³)** is left blank for now, so the app tracks weight only. To add volume tracking later, enter the figure here; any m³ already in your bookings is kept and will start counting.
4. Optional money defaults (all in **MYR**): a **default cost per flight**, set to **MYR 75,000** and applied to every flight unless that flight has its own cost, and a **fallback sell rate (MYR/kg)**, used to value unsold space on flights with no revenue yet.
5. Set your **target margin** (default 15%) and **expected to sell** (default 100% of free space). These drive the suggested sell rates.
6. Set your **fill target** (default 80%) and **report window** (default 7 days). Press **Save settings** and confirm.

## 2. Getting bookings in
- **Upload:** press **Upload bookings** and choose an Excel (.xlsx) or CSV export. The app shows a preview first: what will be imported, what needs a look and what will be skipped. Nothing is saved until you press **Import**.
- **By hand:** press **Add flight**, or **Edit** on any flight to correct it.
- **Revenue is entered by your team.** The app never calculates it. Any flight without revenue shows an **Add revenue** button on its card and in the table. Tap it, type the MYR figure (and cost if you have it), and save. Undo is available straight after.
- **Columns the file needs:** flight number, date and booked weight (kg). Optional: route (or origin and destination), booked volume (m³), payload limit for that flight, **revenue (MYR)**, **cost (MYR)**, currency, notes. Amounts like "RM 92,820" are read correctly. **Download blank template** gives you the layout. Headings such as "Flight No", "CBM" and "Booked Weight" are recognised.
- **Dates:** written as 03/04/2026, they are read as **day/month** (3 April) and flagged so you can check them.
- **Money is MYR only.** If a currency column shows anything other than MYR, that row's revenue and cost are left blank and flagged. Nothing is converted.
- **Re-uploading** a flight that is already saved replaces it, after you confirm in the preview.

## 3. Reading the screen
- **Big black number:** capacity utilised. **Big red number:** capacity unutilised, available to sell.
- **Space to sell:** flights below your target, soonest first, with kg (and m³) free. "Full by volume" means the volume will run out before the weight does.
- **Over** marks a flight booked beyond its limit. Check it with load control. Overbooked flights count as 100% full, never as negative space.
- **Revenue, cost, margin:** totals for the period, and per flight on the cards and in the table. Margin counts only flights that have both revenue and cost. A loss shows in red.
- **Unsold space worth:** free kg × that flight's own average MYR/kg (revenue ÷ booked kg), or your fallback rate if it has no revenue. It's an estimate of what the empty space could earn, not booked income.
- **Target rate (in red):** the rate per kg the balance (unsold) space must sell at for the flight to reach your target margin, given its cost and the revenue already booked. It appears in red on each flight card, in the flight table and in the reports.
- **Period target rate (red, at the top):** the same for all flights in the selected period together. Because it pools flights, a profitable flight can carry a weaker one, so check each flight's own red rate when quoting.
- **Suggested sell rates (per kg, MYR)** on every flight with free space, revenue and cost:
  - **Suggested quote:** your current average rate on that flight, or the target rate if that's higher. It never tells you to discount for no reason.
  - **Target rate (red):** the lowest rate on the free space that still gives your target margin (default 15%). Formula: (cost ÷ (1 − margin) − revenue so far) ÷ free kg.
  - **Floor (break-even):** the lowest rate that still covers the MYR 75,000 cost. Formula: (cost − revenue so far) ÷ free kg. "Cost covered" means any sale adds profit.
  - The note under the rates says when the target is above your current average, or when even break-even looks unrealistic.
  - Rates assume all free space sells. If you expect to sell only part of it, lower **Expected to sell** in Settings and the rates rise to match. Cost is treated as fixed per flight; extra kg are assumed to add no cost.
- Switch the period with the buttons at the top: next 7 days, next 30 days, last 30 days, or all.

## 4. Reports
- **Download report (PDF):** summary, flights to sell, and all flights in the window.
- **Copy report text:** the same summary as plain text, ready to paste into WhatsApp or email.
- **Daily automatic report:** every day at about 08:00 (computer's local time), Claude reads the saved flights and saves the PDF to `space-utilised/reports/`. This only runs while the Claude desktop app is open and the computer is awake. If they're off, it runs at the next launch. It never sends anything to anyone.

## 5. Safety rules built in
- Rows with no flight number, no date, or an unreadable weight are **skipped, not guessed**, and listed in the preview.
- Missing or unreadable revenue and cost stay blank. They are never estimated.
- Suspicious values (very small weights that may be tonnes, over-capacity bookings, ambiguous dates) are imported but flagged for you to check.
- Deleting a flight asks first and can be undone. Changing capacity settings asks first.
- Figures use *booked* weight and volume, not actual loaded weight. Confirm final payload with load control.

## Files in this folder
| File | What it is |
|---|---|
| `index.html` | The app (published at the link above) |
| `sample-bookings.csv` | Test file with deliberately messy rows (TST flights, not real data) |
| `test-run/flight-planning-2026-12-15.pdf` | PDF from the test run |
| `daily/report.js` | Script the daily report uses |
| `reports/` | Created by the daily report |
