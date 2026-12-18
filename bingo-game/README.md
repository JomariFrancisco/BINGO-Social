# BINGO Game

A local, database-free BINGO event system built with React, Vite, JSX and plain CSS.

- **Display screen** (`/`) – for the projector or TV. Shows the current pattern, the last number called and all called numbers.
- **Admin panel** (`/admin`) – for the caller. Calls numbers, picks the pattern, undoes mistakes and resets the game.

## Run it

```bash
npm install
npm run dev
```

Then open:

1. `http://localhost:5173/admin` in one browser window (the caller).
2. `http://localhost:5173/` in a second window or tab of the **same browser** and drag it to the projector. Press **F** to enter or exit fullscreen.

Both pages must be open in the same browser on the same computer. They talk to each other through `BroadcastChannel`, and the game is saved in `localStorage`, so refreshing either page keeps the current game. **Reset Numbers**, **New Game**, or selecting a different pattern starts a fresh number round.

## Install the desktop app

The Electron app runs the control panel and display locally, without a browser, internet connection, or local server. Installers are written to `release/`.

On Windows, build the x64 installer and portable app:

```bash
npm ci
npm run dist:win
```

On macOS, build a universal installer for both Apple silicon and Intel Macs:

```bash
npm ci
npm run dist:mac
```

The macOS command must run on a Mac. It creates a DMG installer and ZIP app archive. The builds are unsigned by default; macOS may block them on first launch. Review the warning in **System Settings → Privacy & Security** to allow an app you trust. A signed and notarized release requires an Apple Developer ID certificate and notarization credentials.

The GitHub Actions workflow at the repository root, `.github/workflows/build-desktop.yml`, builds Windows and macOS packages on their matching hosted systems. In the GitHub repository, open **Actions → Build desktop installers → Run workflow**, then download the platform artifacts from the completed workflow run. Pushing a `v*` tag also starts a build.

The display groups each letter's 15 numbers into a 3-column, 5-row grid of large tiles. Narrow screens show one letter per row with a 5-column, 3-row grid. All 75 numbers remain visible within the display window; the admin keeps its original number buttons.

To serve a production build instead of the dev server:

```bash
npm run build
npm run preview
```

## Admin features

- A fresh game starts with no pattern selected; only the centre FREE space is highlighted until the admin chooses a pattern.
- Select **No Pattern (FREE Only)** in the admin panel to clear the current pattern without changing the called numbers. The display hides the pattern name and highlights only FREE.
- Saved games from before this option was added have their pattern cleared once on the next load; called numbers are kept. Subsequent pattern choices are saved normally.
- Call any number with one click (numbers cannot be called twice).
- Optional **Confirm Before Calling Numbers** switch (off by default, remembered on this computer).
- **Undo Last Call** restores the previous number as the latest.
- **Reset Numbers** clears the numbers but keeps the pattern.
- **New Game** clears the numbers and recent calls, with an option to clear the selected pattern back to the FREE space only.
- Selecting a different pattern clears the called numbers and starts a new round. Announcing a winner keeps the winning pattern visible until another pattern is selected.

## Add a new pattern

In the admin page, open **Pattern Management** and select **Add New Pattern**.
Toggle any of the 25 cells, optionally enter a name and prize, and select **Save Pattern**.
At least one cell must be selected. **Clear Pattern** and **Select All** make editing faster.
The live preview keeps the standard center FREE space.

The saved pattern immediately appears under **Custom Patterns** in the game selector.
Selecting it updates the user display in other tabs of the same browser and origin.
An unnamed pattern is labelled **Current Pattern** on the user display; a prize is shown beneath the pattern name when present.

Use **Edit** to change a custom or default pattern. Default edits are stored as
overrides; **Restore Original** restores the original layout, name and prize.
All 15 original defaults remain in `src/data/bingoPatterns.js` and cannot be deleted.
Only custom patterns have **Delete**, which requires confirmation. Deleting the
active custom pattern clears its selection and any associated winner record.

Catalog changes are saved locally in `bingo-game-state`, alongside the existing
game state, using `customPatterns` and `defaultPatternOverrides`. Refreshing or
reopening the same browser/origin retains them. **Reset Numbers** and **New Game**
also retain the catalog; New Game clears winner locks as before. No database,
account, network service or extra dependency is needed.

Run the state and sound regression checks with `node --test tests/*.test.js`.

## Logo and colours

The cooperative logo is `src/assets/mempco-logo.png` and appears in the display header and inside the FREE square on the display and admin pattern preview. Replace that file (keep the same name) to change it.

Patterns use red, number-board headers use blue, and the latest called number has a white background with dark text and a thick red outline. All colours are variables at the top of `src/App.css`.

## Project structure

```text
src/
├── components/   BingoPattern, BingoNumberBoard, NumberButton, LastCalledNumber,
│                 PatternSelector, RecentCalls, ConfirmModal, GameControls, ToggleSwitch
├── pages/        UserPage (display), AdminPage (controller)
├── hooks/        useBingoGame – state, localStorage and BroadcastChannel sync
├── data/         bingoNumbers.js, bingoPatterns.js
├── utils/        bingoUtils.js, bingoChannel.js
├── assets/       mempco-logo.png
├── App.jsx / App.css / main.jsx
```

Every component has its own `.jsx` and `.css` file. There is no TypeScript, Tailwind, Bootstrap, database or backend.
