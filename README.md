# Discord Activity Studio

A lightweight PC desktop app to set up, preview, and automate custom **Discord Rich Presence** activities.

## Features

- **Custom Rich Presence Editor:** Set Details, State, Large/Small Images (direct HTTPS URLs or Discord asset keys), tooltips, elapsed timer, and up to two clickable buttons.
- **Live Profile Preview:** See how your activity card looks before applying it to Discord.
- **Presets & Backup:** Save multiple presets, switch in one click from the app or system tray, and export/import presets as JSON.
- **Startup & System Tray:** Launch automatically on PC boot, start minimized to the tray, and keep running in the background when you close the window.
- **Smart Connection Controls:** Auto-connect on launch, automatic reconnect if Discord restarts, and optional AFK/idle pause.
- **Dark / Light / System Theme:** Clean Discord-inspired interface.

## Getting Started (Local Development)

1. Make sure **Node.js 18+** and the **Discord Desktop App** are installed.
2. Install dependencies and launch:

```bash
npm install
npm start
```

## How to Get a Discord Application ID

Discord requires an Application ID to display Rich Presence (the application's name becomes the bold title on your profile):

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) and click **New Application**.
2. Give it the title you want shown on your Discord profile (for example, `Visual Studio Code` or `Chilling`).
3. Copy the **Application ID** from **General Information** and paste it into the **Client ID** field in the app.
4. Click **Connect / Apply** while Discord is open on your PC.

## Building Installers

```bash
npm run dist:win    # Windows .exe installer
npm run dist:mac    # macOS .dmg
npm run dist:linux  # Linux .AppImage
```

## Automated GitHub Releases

Push a version tag to trigger `.github/workflows/release.yml`, which builds Windows, macOS, and Linux binaries and attaches them to a new GitHub Release:

```bash
git tag v1.0.0
git push origin v1.0.0
```
