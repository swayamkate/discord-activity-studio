const ACTIVITY_TYPE_LABELS = {
  0: 'PLAYING A GAME',
  2: 'LISTENING TO',
  3: 'WATCHING',
  5: 'COMPETING IN'
};

const ACTIVITY_TYPE_NAMES = {
  0: 'Playing',
  2: 'Listening',
  3: 'Watching',
  5: 'Competing'
};

let state = {
  settings: null,
  presets: [],
  history: [],
  status: { connected: false, state: 'disconnected', message: 'Disconnected' },
  selectedPresetId: null,
  selectedActivityType: 0,
  libraryCategory: 'All',
  librarySearch: '',
  sidebarSearch: '',
  sidebarSort: 'recent',
  paletteOpen: false,
  paletteIndex: 0,
  paletteItems: []
};

const el = (id) => document.getElementById(id);

function showToast(message, variant = 'info') {
  const container = el('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${variant}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 220);
  }, 2400);
}

function formatDuration(sec) {
  const s = Math.max(0, Number(sec) || 0);
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}

function formatTimeAgo(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function switchTab(tabName) {
  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === `tab-${tabName}`);
  });
  if (tabName === 'dashboard') renderDashboard();
  if (tabName === 'history') renderHistory();
}

function applyTheme(theme) {
  if (theme === 'system') {
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    document.body.dataset.theme = prefersDark ? 'dark' : 'light';
  } else {
    document.body.dataset.theme = theme || 'dark';
  }
}

function renderStatus(status) {
  state.status = status;
  const dot = el('status-dot');
  const text = el('status-text');
  dot.className = `status-indicator ${status.state || 'disconnected'}`;
  text.textContent = status.message || status.state || 'Disconnected';
  renderDashboard();
}

function getSelectedPreset() {
  return state.presets.find((p) => p.id === state.selectedPresetId) || state.presets[0];
}

function getActiveClientId() {
  const fromInput = el('client-id')?.value.trim();
  if (fromInput) return fromInput;
  const withId = state.presets.find((p) => p.clientId && p.clientId.trim());
  return withId ? withId.clientId.trim() : '';
}

function setActivityTypeUI(typeValue) {
  const valid = [0, 2, 3, 5].includes(Number(typeValue)) ? Number(typeValue) : 0;
  state.selectedActivityType = valid;
  document.querySelectorAll('#activity-type-group .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.type) === valid);
  });
}

function readFormPreset() {
  const existing = getSelectedPreset();
  return {
    id: existing ? existing.id : `preset-${Date.now()}`,
    name: el('preset-name').value.trim() || 'Untitled Preset',
    category: el('preset-category').value.trim() || 'Custom',
    activityType: state.selectedActivityType,
    favorite: existing ? Boolean(existing.favorite) : false,
    lastUsedAt: existing ? existing.lastUsedAt : null,
    clientId: el('client-id').value.trim(),
    details: el('details').value,
    state: el('state').value,
    largeImageKey: el('large-image-key').value.trim(),
    largeImageText: el('large-image-text').value,
    smallImageKey: el('small-image-key').value.trim(),
    smallImageText: el('small-image-text').value,
    showElapsedTime: el('show-elapsed').checked,
    endTimestampMinutes: Math.max(0, Math.min(1440, Number(el('end-timestamp-min').value) || 0)),
    button1Label: el('button1-label').value,
    button1Url: el('button1-url').value.trim(),
    button2Label: el('button2-label').value,
    button2Url: el('button2-url').value.trim()
  };
}

function setError(id, msg) {
  const node = el(id);
  if (!node) return;
  if (msg) {
    node.textContent = msg;
    node.classList.remove('hidden');
  } else {
    node.textContent = '';
    node.classList.add('hidden');
  }
}

function validateForm(strict = false) {
  const preset = readFormPreset();
  let valid = true;

  if (strict && (!preset.clientId || !/^\d{15,22}$/.test(preset.clientId))) {
    setError('err-client-id', 'Enter a valid numeric Discord Application ID (15-22 digits).');
    valid = false;
  } else if (preset.clientId && !/^\d{15,22}$/.test(preset.clientId)) {
    setError('err-client-id', 'Client ID should be numeric (copy it from Developer Portal).');
    valid = false;
  } else {
    setError('err-client-id', '');
  }

  if (preset.largeImageKey && /^http:\/\//i.test(preset.largeImageKey)) {
    setError('err-large-img', 'Image URL must use HTTPS (not HTTP).');
    valid = false;
  } else {
    setError('err-large-img', '');
  }

  if (preset.smallImageKey && /^http:\/\//i.test(preset.smallImageKey)) {
    setError('err-small-img', 'Small badge URL must use HTTPS (not HTTP).');
    valid = false;
  } else {
    setError('err-small-img', '');
  }

  if ((preset.button1Label && !preset.button1Url) || (preset.button1Url && !/^https:\/\//i.test(preset.button1Url))) {
    setError('err-btn1-url', 'Button 1 requires a valid https:// URL.');
    valid = false;
  } else {
    setError('err-btn1-url', '');
  }

  if ((preset.button2Label && !preset.button2Url) || (preset.button2Url && !/^https:\/\//i.test(preset.button2Url))) {
    setError('err-btn2-url', 'Button 2 requires a valid https:// URL.');
    valid = false;
  } else {
    setError('err-btn2-url', '');
  }

  return valid;
}

function updateCharCounts() {
  const pairs = [
    ['details', 'count-details', 128],
    ['state', 'count-state', 128],
    ['large-image-text', 'count-large-text', 128],
    ['small-image-text', 'count-small-text', 128],
    ['button1-label', 'count-btn1', 32],
    ['button2-label', 'count-btn2', 32]
  ];
  pairs.forEach(([inputId, counterId, max]) => {
    const len = (el(inputId)?.value || '').length;
    const node = el(counterId);
    if (node) {
      node.textContent = `${len}/${max}`;
      node.classList.toggle('warn', len >= Math.floor(max * 0.85));
    }
  });
}

function updatePreview() {
  const preset = readFormPreset();
  updateCharCounts();
  validateForm(false);

  el('preview-type-label').textContent = ACTIVITY_TYPE_LABELS[preset.activityType] || 'PLAYING A GAME';
  el('preview-title').textContent = preset.name || 'Custom Activity';
  el('preview-details').textContent = preset.details || '';
  el('preview-state').textContent = preset.state || '';

  const timerEl = el('preview-timer');
  if (preset.endTimestampMinutes > 0) {
    timerEl.style.display = 'block';
    timerEl.textContent = `${String(preset.endTimestampMinutes).padStart(2, '0')}:00 left`;
  } else if (preset.showElapsedTime) {
    timerEl.style.display = 'block';
  } else {
    timerEl.style.display = 'none';
  }

  const largeImg = el('preview-large-img');
  if (/^https:\/\//i.test(preset.largeImageKey)) {
    largeImg.style.backgroundImage = `url("${preset.largeImageKey}")`;
    largeImg.textContent = '';
  } else {
    largeImg.style.backgroundImage = '';
    largeImg.textContent = (preset.name || 'APP').slice(0, 3).toUpperCase();
  }

  const smallImg = el('preview-small-img');
  if (preset.smallImageKey) {
    smallImg.classList.remove('hidden');
    smallImg.style.backgroundImage = /^https:\/\//i.test(preset.smallImageKey)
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
  el('preset-category').value = preset.category || 'Custom';
  setActivityTypeUI(preset.activityType ?? 0);
  el('client-id').value = preset.clientId || '';
  el('details').value = preset.details || '';
  el('state').value = preset.state || '';
  el('large-image-key').value = preset.largeImageKey || '';
  el('large-image-text').value = preset.largeImageText || '';
  el('small-image-key').value = preset.smallImageKey || '';
  el('small-image-text').value = preset.smallImageText || '';
  el('show-elapsed').checked = preset.showElapsedTime !== false;
  el('end-timestamp-min').value = preset.endTimestampMinutes || 0;
  el('button1-label').value = preset.button1Label || '';
  el('button1-url').value = preset.button1Url || '';
  el('button2-label').value = preset.button2Label || '';
  el('button2-url').value = preset.button2Url || '';

  const favBtn = el('btn-fav-preset');
  favBtn.classList.toggle('active', Boolean(preset.favorite));
  favBtn.textContent = preset.favorite ? '★ Favorited' : '☆ Favorite';

  renderPresetList();
  updatePreview();
}

function getSortedSidebarPresets() {
  const q = state.sidebarSearch.trim().toLowerCase();
  let list = state.presets.filter((p) => {
    if (!q) return true;
    return [p.name, p.category, p.details, p.state].join(' ').toLowerCase().includes(q);
  });

  if (state.sidebarSort === 'alpha') {
    list = [...list].sort((a, b) => a.name.localeCompare(b.name));
  } else if (state.sidebarSort === 'fav') {
    list = [...list].sort((a, b) => Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)) || a.name.localeCompare(b.name));
  } else {
    list = [...list].sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0));
  }
  return list;
}

function renderPresetList() {
  const list = el('preset-list');
  list.innerHTML = '';
  getSortedSidebarPresets().forEach((preset) => {
    const item = document.createElement('div');
    item.className = `preset-item ${preset.id === state.selectedPresetId ? 'active' : ''}`;

    const nameSpan = document.createElement('span');
    nameSpan.textContent = `${preset.favorite ? '★ ' : ''}${preset.name}`;
    nameSpan.style.overflow = 'hidden';
    nameSpan.style.textOverflow = 'ellipsis';

    const badge = document.createElement('span');
    badge.className = 'preset-cat-dot';
    badge.textContent = preset.category || 'Custom';

    item.appendChild(nameSpan);
    item.appendChild(badge);
    item.addEventListener('click', () => {
      loadPresetIntoForm(preset);
      switchTab('editor');
    });
    list.appendChild(item);
  });
}

function renderDashboard() {
  if (!state.settings) return;
  const activePreset = state.presets.find((p) => p.id === state.settings.presence.activePresetId) || state.presets[0];
  el('stat-connection').textContent = state.status.connected ? 'Connected' : (state.status.state || 'Disconnected');
  el('stat-presets').textContent = String(state.presets.length);
  el('stat-favorites').textContent = String(state.presets.filter((p) => p.favorite).length);
  el('stat-sessions').textContent = String(state.history.length);

  // Dashboard Preview
  if (activePreset) {
    el('dash-preview-status').textContent = state.status.connected ? `Live: ${activePreset.name}` : 'Ready to connect';
    el('dash-type-label').textContent = ACTIVITY_TYPE_LABELS[activePreset.activityType ?? 0] || 'PLAYING A GAME';
    el('dash-title').textContent = activePreset.name;
    el('dash-details').textContent = activePreset.details || '';
    el('dash-state').textContent = activePreset.state || '';
    const lg = el('dash-large-img');
    if (/^https:\/\//i.test(activePreset.largeImageKey || '')) {
      lg.style.backgroundImage = `url("${activePreset.largeImageKey}")`;
      lg.textContent = '';
    } else {
      lg.style.backgroundImage = '';
      lg.textContent = activePreset.name.slice(0, 3).toUpperCase();
    }
    const sm = el('dash-small-img');
    if (activePreset.smallImageKey) {
      sm.classList.remove('hidden');
      sm.style.backgroundImage = /^https:\/\//i.test(activePreset.smallImageKey) ? `url("${activePreset.smallImageKey}")` : '';
    } else {
      sm.classList.add('hidden');
    }
  }

  // Quick presets grid
  const quickGrid = el('dash-quick-presets');
  quickGrid.innerHTML = '';
  const ordered = [...state.presets].sort((a, b) => Number(Boolean(b.favorite)) - Number(Boolean(a.favorite)) || (b.lastUsedAt || 0) - (a.lastUsedAt || 0)).slice(0, 6);
  ordered.forEach((p) => {
    const card = document.createElement('div');
    const isActive = state.status.connected && state.status.activePresetId === p.id;
    card.className = `quick-preset-card ${isActive ? 'active' : ''}`;
    card.innerHTML = `<div class="quick-preset-title"><span>${p.favorite ? '★ ' : ''}${p.name}</span></div><div class="quick-preset-sub">${p.details || p.category}</div>`;
    card.addEventListener('click', async () => {
      loadPresetIntoForm(p);
      if (!p.clientId) {
        switchTab('editor');
        showToast('Paste your Discord Client ID to connect this preset.', 'info');
        return;
      }
      const res = await window.activityAPI.connectRpc(p);
      if (res.ok) showToast(`Switched to "${p.name}"`, 'success');
      else if (res.error) showToast(res.error, 'error');
    });
    quickGrid.appendChild(card);
  });

  // Random mode UI
  const rm = state.settings.randomMode || { enabled: false, intervalMin: 15, onlyFavorites: false };
  el('random-interval').value = rm.intervalMin || 15;
  el('random-only-favs').checked = Boolean(rm.onlyFavorites);
  const badge = el('random-mode-badge');
  badge.textContent = rm.enabled ? `Active (every ${rm.intervalMin}m)` : 'Off';
  badge.className = `badge ${rm.enabled ? 'active' : 'muted'}`;
  const toggleBtn = el('btn-toggle-random');
  toggleBtn.textContent = rm.enabled ? 'Stop Random Mode' : 'Start Random Mode';
  toggleBtn.className = `btn btn-sm ${rm.enabled ? 'danger-soft' : 'primary'}`;

  // Recent history preview
  const recentEl = el('dash-recent-history');
  recentEl.innerHTML = '';
  const recent = state.history.slice(0, 4);
  if (recent.length === 0) {
    recentEl.innerHTML = '<div class="muted-note">No sessions recorded yet. Connect a preset to start tracking.</div>';
  } else {
    recent.forEach((h) => {
      const row = document.createElement('div');
      row.className = 'mini-history-row';
      row.innerHTML = `<div><strong>${h.name}</strong><div class="history-sub">${formatTimeAgo(h.startedAt)}</div></div><span>${h.endedAt ? formatDuration(h.durationSec) : 'Live'}</span>`;
      recentEl.appendChild(row);
    });
  }
}

function renderHistory() {
  const list = el('history-list');
  el('history-retention').value = String(state.settings?.history?.retentionLimit || 100);
  list.innerHTML = '';
  if (state.history.length === 0) {
    list.innerHTML = '<div class="card muted-note">No activity history yet. Your connected Discord sessions will appear here automatically.</div>';
    return;
  }

  state.history.forEach((item) => {
    const row = document.createElement('div');
    row.className = 'history-row';
    const typeLabel = ACTIVITY_TYPE_NAMES[item.activityType ?? 0] || 'Playing';
    const meta = [typeLabel, item.details, item.state].filter(Boolean).join(' • ');
    const timing = item.endedAt ? `${formatTimeAgo(item.startedAt)} • ${formatDuration(item.durationSec)}` : `${formatTimeAgo(item.startedAt)} • Active now`;

    const info = document.createElement('div');
    info.innerHTML = `<div class="history-title">${item.name}</div><div class="history-sub">${meta}</div><div class="history-sub">${timing}</div>`;

    const btn = document.createElement('button');
    btn.className = 'btn secondary btn-sm';
    btn.textContent = 'Reapply';
    btn.addEventListener('click', async () => {
      const preset = {
        id: item.presetId || `preset-${Date.now()}`,
        name: item.name,
        category: item.category || 'Custom',
        activityType: item.activityType ?? 0,
        clientId: item.clientId || getActiveClientId(),
        details: item.details,
        state: item.state,
        largeImageKey: item.largeImageKey,
        largeImageText: item.largeImageText,
        smallImageKey: item.smallImageKey,
        smallImageText: item.smallImageText,
        showElapsedTime: item.showElapsedTime !== false,
        endTimestampMinutes: item.endTimestampMinutes || 0,
        button1Label: item.button1Label,
        button1Url: item.button1Url,
        button2Label: item.button2Label,
        button2Url: item.button2Url
      };
      const res = await window.activityAPI.connectRpc(preset);
      if (res.ok) showToast(`Reapplied "${item.name}"`, 'success');
      else if (res.error) showToast(res.error, 'error');
    });

    row.appendChild(info);
    row.appendChild(btn);
    list.appendChild(row);
  });
}

function renderQuickIcons() {
  const container = el('quick-icons');
  container.innerHTML = '';
  (window.QUICK_ICONS || []).forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'quick-icon-btn';
    btn.innerHTML = `<img src="${item.url}" alt="${item.label}" /><span>${item.label}</span>`;
    btn.addEventListener('click', () => {
      el('large-image-key').value = item.url;
      if (!el('large-image-text').value.trim()) {
        el('large-image-text').value = item.label;
      }
      updatePreview();
      showToast(`Applied ${item.label} icon`, 'success');
    });
    container.appendChild(btn);
  });
}

function buildPresetFromTemplate(template) {
  return {
    id: `preset-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: template.name,
    category: template.category || 'Common',
    activityType: template.activityType ?? 0,
    favorite: false,
    lastUsedAt: null,
    clientId: getActiveClientId(),
    details: template.details || '',
    state: template.state || '',
    largeImageKey: template.largeImageKey || '',
    largeImageText: template.largeImageText || template.name,
    smallImageKey: template.smallImageKey || '',
    smallImageText: template.smallImageText || '',
    showElapsedTime: template.showElapsedTime !== false,
    endTimestampMinutes: 0,
    button1Label: template.button1Label || '',
    button1Url: template.button1Url || '',
    button2Label: template.button2Label || '',
    button2Url: template.button2Url || ''
  };
}

function renderLibrary() {
  const pillsContainer = el('category-pills');
  const grid = el('library-grid');
  const categories = window.PRESET_CATEGORIES || ['All'];
  const items = window.PRESET_LIBRARY || [];
  const query = state.librarySearch.trim().toLowerCase();

  pillsContainer.innerHTML = '';
  categories.forEach((cat) => {
    const btn = document.createElement('button');
    btn.className = `pill-btn ${state.libraryCategory === cat ? 'active' : ''}`;
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      state.libraryCategory = cat;
      renderLibrary();
    });
    pillsContainer.appendChild(btn);
  });

  const filtered = items.filter((item) => {
    const catMatch = state.libraryCategory === 'All' || item.category === state.libraryCategory;
    if (!catMatch) return false;
    if (!query) return true;
    return [item.name, item.category, item.details, item.state].filter(Boolean).join(' ').toLowerCase().includes(query);
  });

  grid.innerHTML = '';
  filtered.forEach((template) => {
    const card = document.createElement('div');
    card.className = 'lib-card';

    const top = document.createElement('div');
    top.className = 'lib-card-top';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'lib-title-wrap';
    if (template.largeImageKey) {
      const thumb = document.createElement('img');
      thumb.src = template.largeImageKey;
      thumb.className = 'lib-thumb';
      thumb.alt = template.name;
      titleWrap.appendChild(thumb);
    }

    const title = document.createElement('div');
    title.className = 'lib-card-title';
    title.textContent = template.name;
    titleWrap.appendChild(title);

    const badge = document.createElement('span');
    badge.className = 'lib-badge';
    badge.textContent = template.category;

    top.appendChild(titleWrap);
    top.appendChild(badge);

    const meta = document.createElement('div');
    meta.className = 'lib-meta';
    meta.textContent = [template.details, template.state].filter(Boolean).join(' • ');

    const actions = document.createElement('div');
    actions.className = 'lib-actions';

    const addBtn = document.createElement('button');
    addBtn.className = 'btn secondary';
    addBtn.textContent = '+ Save';
    addBtn.addEventListener('click', async () => {
      const created = buildPresetFromTemplate(template);
      state.presets = await window.activityAPI.savePreset(created);
      renderPresetList();
      renderDashboard();
      showToast(`Saved "${template.name}" to My Presets`, 'success');
    });

    const useBtn = document.createElement('button');
    useBtn.className = 'btn primary';
    useBtn.textContent = 'Use Now';
    useBtn.addEventListener('click', async () => {
      const created = buildPresetFromTemplate(template);
      state.presets = await window.activityAPI.savePreset(created);
      loadPresetIntoForm(created);
      switchTab('editor');
      if (created.clientId) {
        const res = await window.activityAPI.connectRpc(created);
        if (res.ok) showToast(`Applied "${template.name}" to Discord!`, 'success');
      } else {
        showToast('Paste your Discord Client ID and click Connect & Apply.', 'info');
      }
    });

    actions.appendChild(addBtn);
    actions.appendChild(useBtn);

    card.appendChild(top);
    card.appendChild(meta);
    card.appendChild(actions);
    grid.appendChild(card);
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
  showToast('Settings saved', 'success');
}

// Command Palette (Ctrl + K)
function getPaletteCommands() {
  const actions = [
    { label: 'Connect Active Preset to Discord', tag: 'Action', run: () => el('dash-btn-connect').click() },
    { label: 'Disconnect from Discord', tag: 'Action', run: () => el('dash-btn-disconnect').click() },
    { label: 'Toggle Random Activity Mode', tag: 'Action', run: () => el('btn-toggle-random').click() },
    { label: 'Create New Preset', tag: 'Action', run: () => el('btn-new-preset').click() },
    { label: 'Go to Dashboard', tag: 'Navigation', run: () => switchTab('dashboard') },
    { label: 'Go to Activity Editor', tag: 'Navigation', run: () => switchTab('editor') },
    { label: 'Go to Preset Library', tag: 'Navigation', run: () => switchTab('library') },
    { label: 'Go to Activity History', tag: 'Navigation', run: () => switchTab('history') },
    { label: 'Go to Setup Guide', tag: 'Navigation', run: () => switchTab('guide') },
    { label: 'Go to App Settings', tag: 'Navigation', run: () => switchTab('settings') }
  ];

  const presetCmds = state.presets.map((p) => ({
    label: `Switch Preset: ${p.name}`,
    tag: p.category || 'Preset',
    run: async () => {
      loadPresetIntoForm(p);
      if (p.clientId) {
        const res = await window.activityAPI.connectRpc(p);
        if (res.ok) showToast(`Connected: ${p.name}`, 'success');
      } else {
        switchTab('editor');
        showToast('Paste a Client ID to connect this preset.', 'info');
      }
    }
  }));

  return [...actions, ...presetCmds];
}

function renderPalette() {
  const q = el('palette-input').value.trim().toLowerCase();
  const all = getPaletteCommands();
  state.paletteItems = q ? all.filter((c) => `${c.label} ${c.tag}`.toLowerCase().includes(q)) : all;
  if (state.paletteIndex >= state.paletteItems.length) state.paletteIndex = 0;

  const container = el('palette-results');
  container.innerHTML = '';
  state.paletteItems.forEach((item, idx) => {
    const row = document.createElement('div');
    row.className = `palette-item ${idx === state.paletteIndex ? 'selected' : ''}`;
    row.innerHTML = `<span>${item.label}</span><span class="palette-item-tag">${item.tag}</span>`;
    row.addEventListener('click', () => {
      closePalette();
      item.run();
    });
    container.appendChild(row);
  });
}

function openPalette() {
  state.paletteOpen = true;
  state.paletteIndex = 0;
  el('palette-input').value = '';
  el('palette-modal').classList.remove('hidden');
  renderPalette();
  el('palette-input').focus();
}

function closePalette() {
  state.paletteOpen = false;
  el('palette-modal').classList.add('hidden');
}

function setupCommandPalette() {
  el('btn-open-palette').addEventListener('click', openPalette);
  el('palette-input').addEventListener('input', () => {
    state.paletteIndex = 0;
    renderPalette();
  });
  el('palette-modal').addEventListener('click', (e) => {
    if (e.target === el('palette-modal')) closePalette();
  });

  window.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      state.paletteOpen ? closePalette() : openPalette();
      return;
    }
    if (!state.paletteOpen) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closePalette();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      state.paletteIndex = (state.paletteIndex + 1) % Math.max(1, state.paletteItems.length);
      renderPalette();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      state.paletteIndex = (state.paletteIndex - 1 + Math.max(1, state.paletteItems.length)) % Math.max(1, state.paletteItems.length);
      renderPalette();
    } else if (e.key === 'Enter' && state.paletteItems[state.paletteIndex]) {
      e.preventDefault();
      const chosen = state.paletteItems[state.paletteIndex];
      closePalette();
      chosen.run();
    }
  });
}

function setupDonationButton() {
  const btn = el('btn-donate');
  const textEl = el('donate-btn-text');
  const modal = el('donate-modal');
  const closeBtn = el('btn-close-donate');
  const walletList = el('wallet-list');
  const messages = Array.isArray(window.DONATION_MESSAGES) && window.DONATION_MESSAGES.length
    ? window.DONATION_MESSAGES
    : ['Buy me a coffee ☕'];

  let lastIndex = 0;
  function scheduleNextRotation() {
    const delayMs = 4000 + Math.floor(Math.random() * 8000);
    setTimeout(() => {
      let nextIndex = Math.floor(Math.random() * messages.length);
      if (messages.length > 1 && nextIndex === lastIndex) {
        nextIndex = (nextIndex + 1) % messages.length;
      }
      lastIndex = nextIndex;
      textEl.classList.add('fading');
      setTimeout(() => {
        textEl.textContent = messages[nextIndex];
        textEl.classList.remove('fading');
      }, 250);
      scheduleNextRotation();
    }, delayMs);
  }
  scheduleNextRotation();

  function renderWallets() {
    walletList.innerHTML = '';
    (window.CRYPTO_WALLETS || []).forEach((w) => {
      const row = document.createElement('div');
      row.className = 'wallet-row';
      row.innerHTML = `<div class="wallet-top"><span>${w.name}</span><span class="wallet-net">${w.network}</span></div>`;

      const addrRow = document.createElement('div');
      addrRow.className = 'wallet-addr-row';
      const addr = document.createElement('div');
      addr.className = 'wallet-addr';
      addr.textContent = w.address;
      addr.title = w.address;

      const copyBtn = document.createElement('button');
      copyBtn.className = 'btn primary wallet-copy-btn';
      copyBtn.textContent = 'Copy';
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(w.address);
          copyBtn.textContent = 'Copied!';
          showToast(`Copied ${w.symbol} address`, 'success');
          setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1400);
        } catch (_) {
          showToast('Could not copy address', 'error');
        }
      });

      addrRow.appendChild(addr);
      addrRow.appendChild(copyBtn);
      row.appendChild(addrRow);
      walletList.appendChild(row);
    });
  }

  btn.addEventListener('click', () => {
    renderWallets();
    modal.classList.remove('hidden');
  });
  closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
}

function setupCleanupModal() {
  const openBtn = el('btn-open-cleanup');
  const modal = el('cleanup-modal');
  const closeBtn = el('btn-close-cleanup');
  const cancelBtn = el('btn-cancel-cleanup');
  const confirmBtn = el('btn-confirm-cleanup');
  const checkbox = el('chk-confirm-cleanup');

  function closeModal() {
    modal.classList.add('hidden');
    checkbox.checked = false;
    confirmBtn.disabled = true;
  }

  openBtn.addEventListener('click', () => {
    checkbox.checked = false;
    confirmBtn.disabled = true;
    modal.classList.remove('hidden');
  });
  closeBtn.addEventListener('click', closeModal);
  cancelBtn.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
  checkbox.addEventListener('change', () => {
    confirmBtn.disabled = !checkbox.checked;
  });
  confirmBtn.addEventListener('click', async () => {
    confirmBtn.disabled = true;
    confirmBtn.textContent = 'Cleaning up...';
    await window.activityAPI.cleanupUninstall();
  });
}

async function init() {
  const config = await window.activityAPI.getConfig();
  state.settings = config.settings;
  state.presets = config.presets;
  state.history = config.history || [];
  state.status = config.status || state.status;
  const active = state.presets.find((p) => p.id === config.settings.presence.activePresetId) || state.presets[0];

  loadSettingsIntoUi(state.settings);
  loadPresetIntoForm(active);
  renderStatus(state.status);
  renderQuickIcons();
  renderLibrary();
  renderDashboard();
  renderHistory();
  setupCommandPalette();
  setupDonationButton();
  setupCleanupModal();

  let previewSec = 1;
  setInterval(() => {
    previewSec += 1;
    if ((Number(el('end-timestamp-min').value) || 0) === 0 && el('show-elapsed').checked) {
      const mins = String(Math.floor(previewSec / 60)).padStart(2, '0');
      const secs = String(previewSec % 60).padStart(2, '0');
      el('preview-timer').textContent = `${mins}:${secs} elapsed`;
    }
  }, 1000);

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  document.querySelectorAll('#activity-type-group .seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      setActivityTypeUI(Number(btn.dataset.type));
      updatePreview();
    });
  });

  el('sidebar-search').addEventListener('input', (e) => {
    state.sidebarSearch = e.target.value;
    renderPresetList();
  });

  el('sidebar-sort').addEventListener('change', (e) => {
    state.sidebarSort = e.target.value;
    renderPresetList();
  });

  el('library-search').addEventListener('input', (e) => {
    state.librarySearch = e.target.value;
    renderLibrary();
  });

  el('activity-form').addEventListener('input', updatePreview);

  // Dashboard buttons
  el('dash-open-editor').addEventListener('click', () => switchTab('editor'));
  el('dash-view-history').addEventListener('click', () => switchTab('history'));
  el('dash-btn-connect').addEventListener('click', async () => {
    const activePreset = state.presets.find((p) => p.id === state.settings.presence.activePresetId) || state.presets[0];
    if (!activePreset || !activePreset.clientId) {
      switchTab('editor');
      showToast('Paste your Discord Client ID first.', 'info');
      return;
    }
    const res = await window.activityAPI.connectRpc(activePreset);
    if (res.ok) showToast(`Connected: ${activePreset.name}`, 'success');
    else if (res.error) showToast(res.error, 'error');
  });
  el('dash-btn-disconnect').addEventListener('click', async () => {
    await window.activityAPI.disconnectRpc();
    showToast('Disconnected from Discord', 'info');
  });

  el('btn-toggle-random').addEventListener('click', async () => {
    const currentlyOn = Boolean(state.settings.randomMode?.enabled);
    const cfg = {
      enabled: !currentlyOn,
      intervalMin: Math.max(1, Number(el('random-interval').value) || 15),
      onlyFavorites: el('random-only-favs').checked
    };
    const res = await window.activityAPI.configureRandomMode(cfg);
    if (res.ok) {
      state.settings = res.settings;
      renderDashboard();
      showToast(cfg.enabled ? 'Random Activity Mode started!' : 'Random Activity Mode stopped.', 'success');
    } else if (res.error) {
      showToast(res.error, 'error');
    }
  });

  // Preset actions
  el('btn-new-preset').addEventListener('click', async () => {
    const fresh = {
      id: `preset-${Date.now()}`,
      name: `Preset ${state.presets.length + 1}`,
      category: 'Custom',
      activityType: 0,
      favorite: false,
      lastUsedAt: null,
      clientId: getActiveClientId(),
      details: '',
      state: '',
      largeImageKey: '',
      largeImageText: '',
      smallImageKey: '',
      smallImageText: '',
      showElapsedTime: true,
      endTimestampMinutes: 0,
      button1Label: '',
      button1Url: '',
      button2Label: '',
      button2Url: ''
    };
    state.presets = await window.activityAPI.savePreset(fresh);
    loadPresetIntoForm(fresh);
    switchTab('editor');
    showToast('Created new preset', 'info');
  });

  el('btn-fav-preset').addEventListener('click', async () => {
    if (!state.selectedPresetId) return;
    state.presets = await window.activityAPI.toggleFavorite(state.selectedPresetId);
    const updated = getSelectedPreset();
    loadPresetIntoForm(updated);
    renderDashboard();
    showToast(updated.favorite ? 'Added to Favorites' : 'Removed from Favorites', 'info');
  });

  el('btn-duplicate-preset').addEventListener('click', async () => {
    if (!state.selectedPresetId) return;
    const res = await window.activityAPI.duplicatePreset(state.selectedPresetId);
    if (res && res.copy) {
      state.presets = res.presets;
      loadPresetIntoForm(res.copy);
      showToast(`Duplicated "${res.copy.name}"`, 'success');
    }
  });

  el('btn-clear-form').addEventListener('click', () => {
    ['details', 'state', 'large-image-key', 'large-image-text', 'small-image-key', 'small-image-text', 'button1-label', 'button1-url', 'button2-label', 'button2-url'].forEach((id) => {
      el(id).value = '';
    });
    el('end-timestamp-min').value = 0;
    updatePreview();
    showToast('Cleared activity fields', 'info');
  });

  el('btn-save-preset').addEventListener('click', async () => {
    if (!validateForm(false)) {
      showToast('Fix highlighted validation errors first.', 'error');
      return;
    }
    const preset = readFormPreset();
    state.presets = await window.activityAPI.savePreset(preset);
    renderPresetList();
    renderDashboard();
    showToast(`Saved "${preset.name}"`, 'success');
  });

  el('btn-delete-preset').addEventListener('click', async () => {
    const target = getSelectedPreset();
    if (!target) return;
    if (!window.confirm(`Delete preset "${target.name}"?`)) return;
    const data = await window.activityAPI.deletePreset(target.id);
    state.presets = data.presets;
    state.settings = data.settings;
    loadPresetIntoForm(state.presets[0]);
    renderDashboard();
    showToast('Preset deleted', 'info');
  });

  el('btn-export-one').addEventListener('click', async () => {
    if (!state.selectedPresetId) return;
    const res = await window.activityAPI.exportSinglePreset(state.selectedPresetId);
    if (res.ok) showToast('Exported preset JSON', 'success');
  });

  el('btn-import-one').addEventListener('click', async () => {
    const res = await window.activityAPI.importSinglePreset();
    if (res.ok && res.imported) {
      state.presets = res.presets;
      loadPresetIntoForm(res.imported);
      showToast(`Imported "${res.imported.name}"`, 'success');
    } else if (res.error) {
      showToast(res.error, 'error');
    }
  });

  el('btn-connect').addEventListener('click', async () => {
    if (!validateForm(true)) {
      showToast('Fix validation errors before connecting.', 'error');
      return;
    }
    const preset = readFormPreset();
    state.presets = await window.activityAPI.savePreset(preset);
    renderPresetList();
    const res = await window.activityAPI.connectRpc(preset);
    if (res.ok) showToast(`Connected: ${preset.name}`, 'success');
    else if (res.error) showToast(res.error, 'error');
  });

  el('btn-disconnect').addEventListener('click', async () => {
    await window.activityAPI.disconnectRpc();
    showToast('Disconnected from Discord', 'info');
  });

  // History actions
  el('history-retention').addEventListener('change', async (e) => {
    state.settings = await window.activityAPI.updateSettings({
      history: { retentionLimit: Number(e.target.value) || 100 }
    });
    showToast('History retention updated', 'success');
  });

  el('btn-clear-history').addEventListener('click', async () => {
    if (!window.confirm('Clear all activity history?')) return;
    state.history = await window.activityAPI.clearHistory();
    renderHistory();
    renderDashboard();
    showToast('Activity history cleared', 'info');
  });

  el('link-dev-portal').addEventListener('click', (e) => {
    e.preventDefault();
    window.activityAPI.openExternal('https://discord.com/developers/applications');
  });

  document.querySelectorAll('.ext-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (link.dataset.url) window.activityAPI.openExternal(link.dataset.url);
    });
  });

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

  el('btn-export').addEventListener('click', async () => {
    const res = await window.activityAPI.exportPresets();
    if (res.ok) showToast('All presets exported!', 'success');
  });

  el('btn-import').addEventListener('click', async () => {
    const res = await window.activityAPI.importPresets();
    if (res.ok && res.data) {
      state.presets = res.data.presets;
      state.settings = res.data.settings;
      loadPresetIntoForm(state.presets[0]);
      renderDashboard();
      showToast('Preset collection imported!', 'success');
    } else if (res.error) {
      showToast(res.error, 'error');
    }
  });

  window.activityAPI.onStatus(renderStatus);
  window.activityAPI.onConfigUpdated((data) => {
    state.presets = data.presets;
    state.settings = data.settings;
    state.history = data.history || [];
    const activePreset = state.presets.find((p) => p.id === data.settings.presence.activePresetId) || state.presets[0];
    loadPresetIntoForm(activePreset);
    renderDashboard();
    renderHistory();
  });
}

init();
