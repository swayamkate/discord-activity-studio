let state = {
  settings: null,
  presets: [],
  selectedPresetId: null
};

const el = (id) => document.getElementById(id);

function applyTheme(theme) {
  if (theme === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.body.dataset.theme = prefersDark ? 'dark' : 'light';
  } else {
    document.body.dataset.theme = theme || 'dark';
  }
}

function renderStatus(status) {
  const dot = el('status-dot');
  const text = el('status-text');
  dot.className = `status-indicator ${status.state || 'disconnected'}`;
  text.textContent = status.message || status.state || 'Disconnected';
}

function getSelectedPreset() {
  return state.presets.find((p) => p.id === state.selectedPresetId) || state.presets[0];
}

function readFormPreset() {
  const existing = getSelectedPreset();
  return {
    id: existing ? existing.id : `preset-${Date.now()}`,
    name: el('preset-name').value.trim() || 'Untitled Preset',
    clientId: el('client-id').value.trim(),
    details: el('details').value,
    state: el('state').value,
    largeImageKey: el('large-image-key').value.trim(),
    largeImageText: el('large-image-text').value,
    smallImageKey: el('small-image-key').value.trim(),
    smallImageText: el('small-image-text').value,
    showElapsedTime: el('show-elapsed').checked,
    button1Label: el('button1-label').value,
    button1Url: el('button1-url').value.trim(),
    button2Label: el('button2-label').value,
    button2Url: el('button2-url').value.trim()
  };
}

function updatePreview() {
  const preset = readFormPreset();
  el('preview-title').textContent = preset.name || 'Custom Activity';
  el('preview-details').textContent = preset.details || '';
  el('preview-state').textContent = preset.state || '';
  el('preview-timer').style.display = preset.showElapsedTime ? 'block' : 'none';

  const largeImg = el('preview-large-img');
  if (/^https?:\/\//i.test(preset.largeImageKey)) {
    largeImg.style.backgroundImage = `url("${preset.largeImageKey}")`;
    largeImg.textContent = '';
  } else {
    largeImg.style.backgroundImage = '';
    largeImg.textContent = (preset.name || 'APP').slice(0, 3).toUpperCase();
  }

  const smallImg = el('preview-small-img');
  if (preset.smallImageKey) {
    smallImg.classList.remove('hidden');
    smallImg.style.backgroundImage = /^https?:\/\//i.test(preset.smallImageKey)
      ? `url("${preset.smallImageKey}")`
      : '';
  } else {
    smallImg.classList.add('hidden');
  }

  const btnContainer = el('preview-buttons');
  btnContainer.innerHTML = '';
  [
    { label: preset.button1Label, url: preset.button1Url },
    { label: preset.button2Label, url: preset.button2Url }
  ].forEach((b) => {
    if (b.label && b.url) {
      const div = document.createElement('div');
      div.className = 'discord-btn-preview';
      div.textContent = b.label;
      btnContainer.appendChild(div);
    }
  });
}

function loadPresetIntoForm(preset) {
  if (!preset) return;
  state.selectedPresetId = preset.id;
  el('preset-name').value = preset.name || '';
  el('client-id').value = preset.clientId || '';
  el('details').value = preset.details || '';
  el('state').value = preset.state || '';
  el('large-image-key').value = preset.largeImageKey || '';
  el('large-image-text').value = preset.largeImageText || '';
  el('small-image-key').value = preset.smallImageKey || '';
  el('small-image-text').value = preset.smallImageText || '';
  el('show-elapsed').checked = preset.showElapsedTime !== false;
  el('button1-label').value = preset.button1Label || '';
  el('button1-url').value = preset.button1Url || '';
  el('button2-label').value = preset.button2Label || '';
  el('button2-url').value = preset.button2Url || '';
  renderPresetList();
  updatePreview();
}

function renderPresetList() {
  const list = el('preset-list');
  list.innerHTML = '';
  state.presets.forEach((preset) => {
    const item = document.createElement('div');
    item.className = `preset-item ${preset.id === state.selectedPresetId ? 'active' : ''}`;
    item.textContent = preset.name;
    item.addEventListener('click', () => loadPresetIntoForm(preset));
    list.appendChild(item);
  });
}

function loadSettingsIntoUi(settings) {
  el('set-launch-on-boot').checked = settings.startup.launchOnBoot;
  el('set-start-minimized').checked = settings.startup.startMinimized;
  el('set-minimize-on-close').checked = settings.startup.minimizeToTrayOnClose;
  el('set-auto-connect').checked = settings.connection.autoConnectOnLaunch;
  el('set-auto-reconnect').checked = settings.connection.autoReconnect;
  el('set-reconnect-interval').value = settings.connection.reconnectIntervalSec;
  el('set-pause-idle').checked = settings.connection.pauseOnIdle;
  el('set-idle-threshold').value = settings.connection.idleThresholdMin;
  el('set-reset-timer').checked = settings.presence.resetTimerOnSwitch;
  el('set-theme').value = settings.app.theme;
  applyTheme(settings.app.theme);
}

async function saveSettingsChange() {
  const updated = await window.activityAPI.updateSettings({
    startup: {
      launchOnBoot: el('set-launch-on-boot').checked,
      startMinimized: el('set-start-minimized').checked,
      minimizeToTrayOnClose: el('set-minimize-on-close').checked
    },
    connection: {
      autoConnectOnLaunch: el('set-auto-connect').checked,
      autoReconnect: el('set-auto-reconnect').checked,
      reconnectIntervalSec: Number(el('set-reconnect-interval').value) || 15,
      pauseOnIdle: el('set-pause-idle').checked,
      idleThresholdMin: Number(el('set-idle-threshold').value) || 10
    },
    presence: {
      resetTimerOnSwitch: el('set-reset-timer').checked
    },
    app: {
      theme: el('set-theme').value
    }
  });
  state.settings = updated;
  applyTheme(updated.app.theme);
}

async function init() {
  const config = await window.activityAPI.getConfig();
  state.settings = config.settings;
  state.presets = config.presets;
  const active = state.presets.find((p) => p.id === config.settings.presence.activePresetId) || state.presets[0];

  loadSettingsIntoUi(state.settings);
  loadPresetIntoForm(active);
  renderStatus(config.status);

  // Navigation tabs
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-btn').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
      btn.classList.add('active');
      el(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  // Live preview updates
  el('activity-form').addEventListener('input', updatePreview);

  el('btn-new-preset').addEventListener('click', async () => {
    const fresh = {
      id: `preset-${Date.now()}`,
      name: `Preset ${state.presets.length + 1}`,
      clientId: el('client-id').value.trim(),
      details: '',
      state: '',
      largeImageKey: '',
      largeImageText: '',
      smallImageKey: '',
      smallImageText: '',
      showElapsedTime: true,
      button1Label: '',
      button1Url: '',
      button2Label: '',
      button2Url: ''
    };
    state.presets = await window.activityAPI.savePreset(fresh);
    loadPresetIntoForm(fresh);
  });

  el('btn-save-preset').addEventListener('click', async () => {
    const preset = readFormPreset();
    state.presets = await window.activityAPI.savePreset(preset);
    renderPresetList();
  });

  el('btn-delete-preset').addEventListener('click', async () => {
    if (!state.selectedPresetId) return;
    const data = await window.activityAPI.deletePreset(state.selectedPresetId);
    state.presets = data.presets;
    state.settings = data.settings;
    loadPresetIntoForm(state.presets[0]);
  });

  el('btn-connect').addEventListener('click', async () => {
    const preset = readFormPreset();
    state.presets = await window.activityAPI.savePreset(preset);
    renderPresetList();
    await window.activityAPI.connectRpc(preset);
  });

  el('btn-disconnect').addEventListener('click', async () => {
    await window.activityAPI.disconnectRpc();
  });

  el('link-dev-portal').addEventListener('click', (e) => {
    e.preventDefault();
    window.activityAPI.openExternal('https://discord.com/developers/applications');
  });

  // Settings listeners
  [
    'set-launch-on-boot',
    'set-start-minimized',
    'set-minimize-on-close',
    'set-auto-connect',
    'set-auto-reconnect',
    'set-reconnect-interval',
    'set-pause-idle',
    'set-idle-threshold',
    'set-reset-timer',
    'set-theme'
  ].forEach((id) => el(id).addEventListener('change', saveSettingsChange));

  el('btn-export').addEventListener('click', () => window.activityAPI.exportPresets());
  el('btn-import').addEventListener('click', async () => {
    const res = await window.activityAPI.importPresets();
    if (res.ok && res.data) {
      state.presets = res.data.presets;
      state.settings = res.data.settings;
      loadPresetIntoForm(state.presets[0]);
    }
  });

  window.activityAPI.onStatus(renderStatus);
  window.activityAPI.onConfigUpdated((data) => {
    state.presets = data.presets;
    state.settings = data.settings;
    const activePreset = state.presets.find((p) => p.id === data.settings.presence.activePresetId) || state.presets[0];
    loadPresetIntoForm(activePreset);
  });
}

init();
