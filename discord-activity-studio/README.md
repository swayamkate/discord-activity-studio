# Discord Activity Studio

A lightweight PC desktop app to set up, preview, and automate custom **Discord Rich Presence** activities.

## Features

- **Custom Rich Presence Editor:** Set Details, State, Large/Small Images (direct HTTPS URLs or Discord asset keys), tooltips, elapsed timer, and up to two clickable buttons.
- **Categorized Preset Library:** Ready-made presets across **Common**, **Trending**, **Coding**, **Nonchalant**, **Gaming**, and **Music & Study** with one-click **Use Now** and **+ Save**.
- **Live Profile Preview:** See how your activity card looks before applying it to Discord.
- **Startup & System Tray:** Launch automatically on PC boot, start minimized to the tray, and keep running in the background when you close the window.
- **Smart Connection Controls:** Auto-connect on launch, automatic reconnect if Discord restarts, and optional AFK/idle pause.
- **Backup & Themes:** Export/import presets as `.json` and switch between Dark, Light, or System themes.
- **Clean Uninstall & Wipe:** Built-in cleanup flow in **App Settings** that guides you to revoke/delete your Discord application/token, disables auto-start, wipes all local data, and uninstalls the app completely.

## How to Create & Use a Preset (Step-by-Step)

1. **Install & open the Discord Desktop App**
   Rich Presence only works with the desktop client (not the browser version). Download it from [discord.com/download](https://discord.com/download) and keep it open in the background.

2. **Create a Discord Application ID**
   - Open the [Discord Developer Portal](https://discord.com/developers/applications) and sign in.
   - Click **New Application** (top right) and enter the title you want displayed in bold on your Discord profile (for example, `Chilling`, `Visual Studio Code`, or `Locked In`).
   - On the **General Information** page, copy your **Application ID**.

3. **Add Your Images (Optional)**
   You have two ways to add Large and Small images to a preset:
   - **Direct Image URL (Fastest):** Upload an image to [Imgur](https://imgur.com/upload) or [Postimages](https://postimages.org/), copy the direct image link ending in `.png`, `.jpg`, or `.gif`, and paste it into **Large Image URL or Asset Key**.
   - **Discord Art Assets:** In the [Discord Developer Portal](https://discord.com/developers/applications), open your app, go to **Rich Presence -> Art Assets**, upload your image, and type its exact asset name into the app.

4. **Build or Pick a Preset in Discord Activity Studio**
   - Paste your copied **Application ID** into the **Discord Application (Client) ID** field.
   - Either open the **Preset Library** tab to pick a ready-made preset (**Common**, **Trending**, **Coding**, **Nonchalant**, **Gaming**, **Music & Study**) and click **Use Now**, or fill in **Preset Name**, **Details**, **State**, and up to two **Button Labels + URLs** (`https://...`) in the **Activity Editor**.
   - Click **Save Preset**, then click **Connect & Apply**.

5. **Enable Auto-Start (Optional)**
   Open **App Settings** and toggle **Launch on system startup**, **Start minimized to tray**, and **Auto-connect on launch** so your custom activity stays active automatically whenever you turn on your PC.

## Getting Started (Local Development)

1. Install **Node.js 18+** from [nodejs.org](https://nodejs.org/).
2. Clone the repository and run:

```bash
git clone https://github.com/swayamkate/discord-activity-studio.git
cd discord-activity-studio
npm install
npm start
```

## Download Pre-Built Installers

Check the [GitHub Releases](https://github.com/swayamkate/discord-activity-studio/releases) page for Windows (`.exe`), macOS (`.dmg`), and Linux (`.AppImage`) installers, or build them locally:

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
