const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { app, BrowserWindow, Tray, Menu, ipcMain, dialog, nativeImage, shell } = require('electron');
const { ConfigStore } = require('./store');
const { RpcManager } = require('./rpcManager');

let mainWindow = null;
let tray = null;
let store = null;
let rpc = null;
let lastStatus = { connected: false, pausedByIdle: false, state: 'disconnected', message: 'Disconnected' };

const launchedHidden = process.argv.includes('--hidden');

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    }
  });
}

function applyAutoStart(startupSettings) {
  if (!app.isPackaged && process.platform === 'linux') return;
  try {
    app.setLoginItemSettings({
      openAtLogin: Boolean(startupSettings.launchOnBoot),
      openAsHidden: Boolean(startupSettings.startMinimized),
      args: startupSettings.startMinimized ? ['--hidden'] : []
    });
  } catch (err) {
    console.error('Failed to update login item settings:', err);
  }
}

function createWindow() {
  const iconPath = path.join(__dirname, '../../assets/icon.png');
  mainWindow = new BrowserWindow({
    width: 1020,
    height: 700,
    minWidth: 860,
    minHeight: 580,
    show: !launchedHidden,
    icon: iconPath,
    backgroundColor: '#1e1f22',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  mainWindow.on('close', (event) => {
    const minimizeToTray = store.getAll().settings.startup.minimizeToTrayOnClose;
    if (minimizeToTray && !app.isQuitting) {
      event.preventDefault();
      mainWindow.hide();
    }
  });
}

function rebuildTrayMenu() {
  if (!tray) return;
  const data = store.getAll();
  const activeId = data.settings.presence.activePresetId;

  const presetItems = data.presets.map((preset) => ({
    label: preset.name,
    type: 'radio',
    checked: preset.id === activeId,
    click: async () => {
      store.updateSettings({ presence: { activePresetId: preset.id } });
      await rpc.connect(preset, store.getAll().settings);
      if (mainWindow) {
        mainWindow.webContents.send('config:updated', store.getAll());
      }
      rebuildTrayMenu();
    }
  }));

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open Discord Activity Studio',
      click: () => {
        if (mainWindow) {
          mainWindow.show();
          mainWindow.focus();
        }
      }
    },
    { type: 'separator' },
    {
      label: lastStatus.connected ? 'Disconnect Activity' : 'Connect Active Preset',
      click: async () => {
        if (lastStatus.connected) {
          await rpc.disconnect();
        } else {
          const current = data.presets.find((p) => p.id === activeId) || data.presets[0];
          await rpc.connect(current, data.settings);
        }
      }
    },
    {
      label: 'Switch Preset',
      submenu: presetItems
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: async () => {
        app.isQuitting = true;
        await rpc.disconnect();
        app.quit();
      }
    }
  ]);

  tray.setToolTip(`Discord Activity Studio (${lastStatus.state})`);
  tray.setContextMenu(contextMenu);
}

function createTray() {
  const iconPath = path.join(__dirname, '../../assets/icon.png');
  const icon = nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 });
  tray = new Tray(icon);
  tray.on('double-click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
  rebuildTrayMenu();
}

function registerIpc() {
  ipcMain.handle('config:get', () => ({
    ...store.getAll(),
    status: lastStatus
  }));

  ipcMain.handle('settings:update', (_event, partial) => {
    const updated = store.updateSettings(partial);
    if (partial.startup) {
      applyAutoStart(updated.startup);
    }
    if (partial.connection && rpc.connected) {
      rpc.startIdleWatcher(updated);
    }
    rebuildTrayMenu();
    return updated;
  });

  ipcMain.handle('preset:save', (_event, preset) => {
    const presets = store.savePreset(preset);
    rebuildTrayMenu();
    return presets;
  });

  ipcMain.handle('preset:delete', (_event, id) => {
    const data = store.deletePreset(id);
    rebuildTrayMenu();
    return data;
  });

  ipcMain.handle('rpc:connect', async (_event, preset) => {
    store.savePreset(preset);
    store.updateSettings({ presence: { activePresetId: preset.id } });
    const result = await rpc.connect(preset, store.getAll().settings);
    rebuildTrayMenu();
    return result;
  });

  ipcMain.handle('rpc:disconnect', async () => {
    await rpc.disconnect();
    rebuildTrayMenu();
    return { ok: true };
  });

  ipcMain.handle('presets:export', async () => {
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Presets',
      defaultPath: 'discord-activity-presets.json',
      filters: [{ name: 'JSON Files', extensions: ['json'] }]
    });
    if (canceled || !filePath) return { ok: false };
    fs.writeFileSync(filePath, JSON.stringify(store.getAll().presets, null, 2), 'utf-8');
    return { ok: true, filePath };
  });

  ipcMain.handle('presets:import', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Import Presets',
      filters: [{ name: 'JSON Files', extensions: ['json'] }],
      properties: ['openFile']
    });
    if (canceled || !filePaths.length) return { ok: false };
    try {
      const parsed = JSON.parse(fs.readFileSync(filePaths[0], 'utf-8'));
      if (!Array.isArray(parsed)) throw new Error('Expected a JSON array of presets.');
      const data = store.replacePresets(parsed);
      rebuildTrayMenu();
      return { ok: true, data };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  });

  ipcMain.handle('external:open', (_event, url) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      shell.openExternal(url);
    }
  });

  ipcMain.handle('cleanup:wipe-and-uninstall', async () => {
    // 1. Disconnect Discord RPC and clear presence
    if (rpc) {
      await rpc.disconnect();
    }

    // 2. Remove auto-start / login item
    applyAutoStart({ launchOnBoot: false, startMinimized: false });

    // 3. Remove saved config immediately
    const userDataDir = app.getPath('userData');
    try {
      if (store && fs.existsSync(store.filePath)) {
        fs.unlinkSync(store.filePath);
      }
    } catch (err) {
      console.error('Failed to delete config.json:', err);
    }

    // 4. Destroy tray icon
    if (tray) {
      tray.destroy();
      tray = null;
    }

    const isPackaged = app.isPackaged;
    const exeDir = path.dirname(app.getPath('exe'));

    if (!isPackaged) {
      await dialog.showMessageBox(mainWindow, {
        type: 'info',
        title: 'Clean Wipe Complete (Dev Mode)',
        message: 'Discord presence cleared, auto-start disabled, and app data wiped.',
        detail:
          'Because you are running in development mode (npm start), your source folder was kept safe. Delete your project folder manually if you want to remove the source code.'
      });
    }

    // 5. Schedule detached post-exit cleanup of userData (and launch NSIS uninstaller on Windows packaged builds)
    if (process.platform === 'win32') {
      const uninstaller = path.join(exeDir, 'Uninstall Discord Activity Studio.exe');
      const hasUninstaller = isPackaged && fs.existsSync(uninstaller);
      const safeUserData = userDataDir.replace(/"/g, '""');
      const safeUninstaller = uninstaller.replace(/"/g, '""');

      const cmdParts = [
        'timeout /t 2 /nobreak >nul',
        `rmdir /s /q "${safeUserData}"`
      ];
      if (hasUninstaller) {
        cmdParts.push(`start "" "${safeUninstaller}"`);
      }

      spawn('cmd.exe', ['/c', cmdParts.join(' & ')], {
        detached: true,
        stdio: 'ignore',
        windowsHide: true
      }).unref();
    } else if (process.platform === 'darwin') {
      const appBundle = isPackaged ? path.resolve(exeDir, '../..') : '';
      const script = [
        'sleep 2',
        `rm -rf "${userDataDir}"`,
        isPackaged && appBundle.endsWith('.app') ? `rm -rf "${appBundle}"` : ''
      ].filter(Boolean).join(' && ');

      spawn('sh', ['-c', script], { detached: true, stdio: 'ignore' }).unref();
    } else {
      const appImage = process.env.APPIMAGE || '';
      const script = [
        'sleep 2',
        `rm -rf "${userDataDir}"`,
        isPackaged && appImage ? `rm -f "${appImage}"` : ''
      ].filter(Boolean).join(' && ');

      spawn('sh', ['-c', script], { detached: true, stdio: 'ignore' }).unref();
    }

    app.isQuitting = true;
    app.quit();
    return { ok: true };
  });
}

app.whenReady().then(async () => {
  store = new ConfigStore();
  rpc = new RpcManager((status) => {
    lastStatus = status;
    rebuildTrayMenu();
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('rpc:status', status);
    }
  });

  const data = store.getAll();
  applyAutoStart(data.settings.startup);

  registerIpc();
  createWindow();
  createTray();

  if (data.settings.connection.autoConnectOnLaunch) {
    const active = data.presets.find((p) => p.id === data.settings.presence.activePresetId) || data.presets[0];
    if (active && active.clientId) {
      await rpc.connect(active, data.settings);
    }
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && !store?.getAll().settings.startup.minimizeToTrayOnClose) {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow) {
    mainWindow.show();
  }
});
