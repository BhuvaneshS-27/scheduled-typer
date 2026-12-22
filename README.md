<div align="center">
  <img src="icon.png" alt="Scheduled Typer Icon" width="96" />
  <h1>Scheduled Typer</h1>
  <p>Schedule and automatically send prompts—or press <strong>Enter</strong>—in any open AI chat tab at an exact clock time.</p>
</div>

<p align="center">
  <img src="assets/large promotional tile.png" alt="Scheduled Typer Banner" width="100%" />
</p>

## Why Scheduled Typer?
Built for resuming AI chats like **Claude** the moment a 6-hour token limit resets—so you don't have to wait around just to type `Continue` or lose track of a session. Works seamlessly with **Claude**, **ChatGPT**, **Gemini**, and other web chat apps.

## Features
- **Exact-Time Scheduling:** Pick any 24-hour clock time (`HH:MM`). If the time has already passed today, it automatically schedules for the next day.
- **Target Any Open Tab:** Select the exact open browser tab from a dropdown list. Schedule multiple independent messages across different tabs at different times.
- **Two Action Modes:**
  - **Type message & send:** Inserts your custom text into the chat box and optionally presses `Enter` to submit it (or leave it unchecked to keep as a draft).
  - **Press Enter only (keep existing text):** Skips typing and focuses the input to press `Enter` (with a Send-button fallback for editors that ignore synthetic keypresses).
- **Scheduled History:** Tracks your last 20 scheduled items inside the popup with tab name, time, message preview, and live status (`Scheduled` / `Sent`), plus a one-click **Clear** button.
- **100% Local & Private:** No external servers, no tracking, no remote code. All data stays in your browser's local storage.

## Installation (Chrome / Edge / Brave)
1. Download `scheduled-typer.zip` from the [**Releases**](https://github.com/BhuvaneshS-27/scheduled-typer/releases) page.
2. Unzip the downloaded folder.
3. Open `chrome://extensions/` (or `edge://extensions/`).
4. Enable **Developer mode** in the top-right corner(for chrome) , bottom-left corner (for edge).
5. Click **Load unpacked** and select the unzipped `scheduled-typer` folder.

## Important Notes
- Keep the target browser tab open (it can stay in the background) and your computer awake until the scheduled time fires.
- To prevent background tabs from freezing, add `claude.ai` (or your target site) to your browser's **Always keep these sites active** list:
  - **Edge:** *Settings → System and performance → Performance → Never put these sites to sleep*
  - **Chrome:** *Settings → Performance → Memory Saver*

<p align="center">
  <img src="assets/Promotional tile.png" alt="Scheduled Typer Promotional Tile" width="440" />
</p>

## Privacy
Scheduled Typer collects zero user data and makes no external network requests. Everything runs locally using standard browser `alarms`, `tabs`, `scripting`, and `storage` APIs.
