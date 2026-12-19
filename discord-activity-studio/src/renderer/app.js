let state = {
  settings: null,
  presets: [],
  selectedPresetId: null,
  libraryCategory: 'All'
};

const el = (id) => document.getElementById(id);

function switchTab(tabName) {
  document.querySelectorAll('.nav-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((p) => {
    p.classList.toggle('active', p.id === `tab-${tabName}`);
  });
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
  const dot = el('status-dot');
  const text = el('status-text');
  dot.className = `status-indicator ${status.state || 'disconnected'}`;
  text.textContent = status.message || status.state || 'Disconnected';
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

function readFormPreset() {
  const existing = getSelectedPreset();
  return {
    id: existing ? existing.id : `preset-${Date.now()}`,
    name: el('preset-name').value.trim() || 'Untitled Preset',
    category: el('preset-category').value || 'Custom',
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
  el('preset-category').value = preset.category || 'Custom';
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

    const nameSpan = document.createElement('span');
    nameSpan.textContent = preset.name;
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

function renderLibrary() {
  const pillsContainer = el('category-pills');
  const grid = el('library-grid');
  const categories = window.PRESET_CATEGORIES || ['All'];
  const items = window.PRESET_LIBRARY || [];

  pillsContainer.innerHTML = '';
  categories.forEach((cat) => {
    const btn = document.createElement('button');
    btn.className = `pill-btn ${state.libraryCategory === cat ? 'active' : ''}`;
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      state.libraryCategory = cat;
      renderLibrary();
  setupDonationButton();
  setupCleanupModal();
    });
    pillsContainer.appendChild(btn);
  });

  const filtered = state.libraryCategory === 'All'
    ? items
    : items.filter((item) => item.category === state.libraryCategory);

  grid.innerHTML = '';
  filtered.forEach((template) => {
    const card = document.createElement('div');
    card.className = 'lib-card';

    const top = document.createElement('div');
    top.className = 'lib-card-top';

    const title = document.createElement('div');
    title.className = 'lib-card-title';
    title.textContent = template.name;

    const badge = document.createElement('span');
    badge.className = 'lib-badge';
    badge.textContent = template.category;

    top.appendChild(title);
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
      addBtn.textContent = 'Saved!';
      setTimeout(() => { addBtn.textContent = '+ Save'; }, 1200);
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
        await window.activityAPI.connectRpc(created);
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

function buildPresetFromTemplate(template) {
  return {
    id: `preset-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: template.name,
    category: template.category || 'Common',
    clientId: getActiveClientId(),
    details: template.details || '',
    state: template.state || '',
    largeImageKey: template.largeImageKey || '',
    largeImageText: template.largeImageText || template.name,
    smallImageKey: template.smallImageKey || '',
    smallImageText: template.smallImageText || '',
    showElapsedTime: template.showElapsedTime !== false,
    button1Label: template.button1Label || '',
    button1Url: template.button1Url || '',
    button2Label: template.button2Label || '',
    button2Url: template.button2Url || ''
  };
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
    // Random interval between 4 and 12 seconds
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
    const wallets = window.CRYPTO_WALLETS || [];
    wallets.forEach((w) => {
      const row = document.createElement('div');
      row.className = 'wallet-row';

      const top = document.createElement('div');
      top.className = 'wallet-top';
      top.innerHTML = `<span>${w.name}</span><span class="wallet-net">${w.network}</span>`;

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
          setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1400);
        } catch (_) {
          copyBtn.textContent = 'Copy failed';
          setTimeout(() => { copyBtn.textContent = 'Copy'; }, 1400);
        }
      });

      addrRow.appendChild(addr);
      addrRow.appendChild(copyBtn);
      row.appendChild(top);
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
  const active = state.presets.find((p) => p.id === config.settings.presence.activePresetId) || state.presets[0];

  loadSettingsIntoUi(state.settings);
  loadPresetIntoForm(active);
  renderStatus(config.status);
  renderLibrary();

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  el('activity-form').addEventListener('input', updatePreview);

  el('btn-new-preset').addEventListener('click', async () => {
    const fresh = {
      id: `preset-${Date.now()}`,
      name: `Preset ${state.presets.length + 1}`,
      category: 'Custom',
      clientId: getActiveClientId(),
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
    switchTab('editor');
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

  document.querySelectorAll('.ext-link').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      if (link.dataset.url) {
        window.activityAPI.openExternal(link.dataset.url);
      }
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
