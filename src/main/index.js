const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { app, BrowserWindow, Tray, Menu, ipcMain, dialog, nativeImage, shell } = require('electron');
const { ConfigStore, normalizePreset } = require('./store');
const { RpcManager } = require('./rpcManager');

let mainWindow = null;
let tray = null;
let store = null;
let rpc = null;
let randomTimer = null;
let lastRandomPresetId = null;
let lastStatus = {
  connected: false,
  pausedByIdle: false,
  state: 'disconnected',
  message: 'Disconnected',
  activePresetId: null,
  activePresetName: null
};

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

function broadcastConfig() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('config:updated', store.getAll());
  }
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

function stopRandomRotation() {
  if (randomTimer) {
    clearInterval(randomTimer);
    randomTimer = null;
  }
}

function getRandomPool() {
  const data = store.getAll();
  const cfg = data.settings.randomMode;
  let pool = data.presets.filter((p) => p.clientId && p.clientId.trim());
  if (cfg.onlyFavorites) {
    pool = pool.filter((p) => p.favorite);
  } else if (Array.isArray(cfg.selectedPresetIds) && cfg.selectedPresetIds.length > 0) {
    pool = pool.filter((p) => cfg.selectedPresetIds.includes(p.id));
  }
  return pool;
}

async function activatePreset(preset) {
  store.markPresetUsed(preset.id);
  store.updateSettings({ presence: { activePresetId: preset.id } });
  const result = await rpc.connect(preset, store.getAll().settings);
  if (result.ok) {
    store.recordHistoryStart(preset);
  }
  broadcastConfig();
  rebuildTrayMenu();
  return result;
}

async function runRandomStep() {
  const pool = getRandomPool();
  if (pool.length === 0) return;
  let candidates = pool;
  if (pool.length > 1 && lastRandomPresetId) {
    candidates = pool.filter((p) => p.id !== lastRandomPresetId);
  }
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  if (!chosen) return;
  lastRandomPresetId = chosen.id;
  await activatePreset(chosen);
}

function syncRandomRotation() {
  stopRandomRotation();
  const cfg = store.getAll().settings.randomMode;
  if (!cfg || !cfg.enabled) return;
  const intervalMs = Math.max(1, Number(cfg.intervalMin) || 15) * 60 * 1000;
  randomTimer = setInterval(() => {
    runRandomStep().catch((err) => console.error('Random rotation error:', err));
  }, intervalMs);
}

function createWindow() {
  const iconPath = path.join(__dirname, '../../assets/icon.png');
  mainWindow = new BrowserWindow({
    width: 1120,
    height: 740,
    minWidth: 920,
    minHeight: 620,
    show: !launchedHidden,
    icon: iconPath,
    backgroundColor: '#141519',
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

  const presetItems = data.presets.slice(0, 15).map((preset) => ({
    label: `${preset.favorite ? '★ ' : ''}${preset.name}`,
    type: 'radio',
    checked: preset.id === activeId,
    click: async () => {
      await activatePreset(preset);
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
          store.recordHistoryEnd();
          broadcastConfig();
        } else {
          const current = data.presets.find((p) => p.id === activeId) || data.presets[0];
          await activatePreset(current);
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
        stopRandomRotation();
        await rpc.disconnect();
        store.recordHistoryEnd();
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
    const updated = store.updateSettings(partial || {});
    if (partial && partial.startup) {
      applyAutoStart(updated.startup);
    }
    if (partial && partial.connection && rpc.connected) {
      rpc.startIdleWatcher(updated);
    }
    if (partial && partial.randomMode) {
      syncRandomRotation();
    }
    rebuildTrayMenu();
    return updated;
  });

  ipcMain.handle('preset:save', (_event, preset) => {
    const presets = store.savePreset(preset);
    rebuildTrayMenu();
    return presets;
  });

  ipcMain.handle('preset:duplicate', (_event, id) => {
    const res = store.duplicatePreset(id);
    rebuildTrayMenu();
    return res;
  });

  ipcMain.handle('preset:toggle-favorite', (_event, id) => {
    const presets = store.toggleFavorite(id);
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
    return activatePreset(normalizePreset(preset));
  });

  ipcMain.handle('rpc:disconnect', async () => {
    await rpc.disconnect();
    store.recordHistoryEnd();
    broadcastConfig();
    rebuildTrayMenu();
    return { ok: true };
  });

  ipcMain.handle('history:clear', () => {
    const history = store.clearHistory();
    broadcastConfig();
    return history;
  });

  ipcMain.handle('random:configure', async (_event, cfg) => {
    const updated = store.updateSettings({ randomMode: cfg });
    syncRandomRotation();
    if (updated.randomMode.enabled) {
      const pool = getRandomPool();
      if (pool.length === 0) {
        store.updateSettings({ randomMode: { enabled: false } });
        stopRandomRotation();
        return { ok: false, error: 'Add a Discord Client ID to at least one matching preset before starting Random Mode.' };
      }
      await runRandomStep();
    }
    return { ok: true, settings: store.getAll().settings };
  });

  ipcMain.handle('preset:export-one', async (_event, id) => {
    const preset = store.getAll().presets.find((p) => p.id === id);
    if (!preset) return { ok: false, error: 'Preset not found.' };
    const safeName = preset.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'preset';
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Export Preset',
      defaultPath: `${safeName}.json`,
      filters: [{ name: 'JSON Files', extensions: ['json'] }]
    });
    if (canceled || !filePath) return { ok: false };
    fs.writeFileSync(filePath, JSON.stringify({ type: 'discord-activity-preset', version: 1, preset }, null, 2), 'utf-8');
    return { ok: true, filePath };
  });

  ipcMain.handle('preset:import-one', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Import Single Preset',
      filters: [{ name: 'JSON Files', extensions: ['json'] }],
      properties: ['openFile']
    });
    if (canceled || !filePaths.length) return { ok: false };
    try {
      const parsed = JSON.parse(fs.readFileSync(filePaths[0], 'utf-8'));
      const rawPreset = parsed && parsed.preset ? parsed.preset : parsed;
      if (!rawPreset || typeof rawPreset !== 'object' || Array.isArray(rawPreset)) {
        throw new Error('Invalid preset JSON format.');
      }
      const imported = normalizePreset({ ...rawPreset, id: `preset-${Date.now()}` });
      const presets = store.savePreset(imported);
      rebuildTrayMenu();
      return { ok: true, presets, imported };
    } catch (err) {
      return { ok: false, error: err.message || 'Could not parse preset JSON.' };
    }
  });

  ipcMain.handle('presets:export', async () => {
    const { canceled, filePath } = await dialog.showSaveDialog(mainWindow, {
      title: 'Export All Presets',
      defaultPath: 'discord-activity-presets.json',
      filters: [{ name: 'JSON Files', extensions: ['json'] }]
    });
    if (canceled || !filePath) return { ok: false };
    fs.writeFileSync(filePath, JSON.stringify(store.getAll().presets, null, 2), 'utf-8');
    return { ok: true, filePath };
  });

  ipcMain.handle('presets:import', async () => {
    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: 'Import Preset Collection',
      filters: [{ name: 'JSON Files', extensions: ['json'] }],
      properties: ['openFile']
    });
    if (canceled || !filePaths.length) return { ok: false };
    try {
      const parsed = JSON.parse(fs.readFileSync(filePaths[0], 'utf-8'));
      if (!Array.isArray(parsed) || parsed.length === 0) {
        throw new Error('Expected a non-empty JSON array of presets.');
      }
      const data = store.replacePresets(parsed);
      rebuildTrayMenu();
      return { ok: true, data };
    } catch (err) {
      return { ok: false, error: err.message || 'Invalid JSON file.' };
    }
  });

  ipcMain.handle('external:open', (_event, url) => {
    if (typeof url === 'string' && /^https:\/\//i.test(url)) {
      shell.openExternal(url);
    }
  });

  ipcMain.handle('cleanup:wipe-and-uninstall', async () => {
    stopRandomRotation();
    if (rpc) {
      await rpc.disconnect();
    }
    applyAutoStart({ launchOnBoot: false, startMinimized: false });

    const userDataDir = app.getPath('userData');
    try {
      if (store && fs.existsSync(store.filePath)) {
        fs.unlinkSync(store.filePath);
      }
    } catch (err) {
      console.error('Failed to delete config.json:', err);
    }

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
  syncRandomRotation();

  if (data.settings.connection.autoConnectOnLaunch) {
    const active = data.presets.find((p) => p.id === data.settings.presence.activePresetId) || data.presets[0];
    if (active && active.clientId) {
      await activatePreset(active);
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
