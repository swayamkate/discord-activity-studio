const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const ICON_BASE = 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/72x72';
const CONFIG_VERSION = 2;

const DEFAULT_CONFIG = {
  configVersion: CONFIG_VERSION,
  settings: {
    startup: {
      launchOnBoot: false,
      startMinimized: true,
      minimizeToTrayOnClose: true
    },
    connection: {
      autoConnectOnLaunch: true,
      autoReconnect: true,
      reconnectIntervalSec: 15,
      pauseOnIdle: false,
      idleThresholdMin: 10
    },
    presence: {
      activePresetId: 'preset-coding',
      resetTimerOnSwitch: true
    },
    history: {
      retentionLimit: 100
    },
    randomMode: {
      enabled: false,
      intervalMin: 15,
      onlyFavorites: false,
      selectedPresetIds: []
    },
    app: {
      theme: 'dark',
      checkForUpdates: true
    }
  },
  presets: [
    {
      id: 'preset-coding',
      name: 'Coding Session',
      category: 'Coding',
      activityType: 0,
      favorite: true,
      lastUsedAt: null,
      clientId: '',
      details: 'Building something cool',
      state: 'In the zone',
      largeImageKey: `${ICON_BASE}/1f4bb.png`,
      largeImageText: 'Discord Activity Studio',
      smallImageKey: `${ICON_BASE}/26a1.png`,
      smallImageText: 'Active',
      showElapsedTime: true,
      endTimestampMinutes: 0,
      button1Label: 'GitHub',
      button1Url: 'https://github.com',
      button2Label: '',
      button2Url: ''
    },
    {
      id: 'preset-common',
      name: 'Chilling',
      category: 'Common',
      activityType: 0,
      favorite: false,
      lastUsedAt: null,
      clientId: '',
      details: 'Hanging out on PC',
      state: 'DMs open',
      largeImageKey: `${ICON_BASE}/2615.png`,
      largeImageText: 'Chilling',
      smallImageKey: '',
      smallImageText: '',
      showElapsedTime: true,
      endTimestampMinutes: 0,
      button1Label: '',
      button1Url: '',
      button2Label: '',
      button2Url: ''
    },
    {
      id: 'preset-trending',
      name: 'Locked In',
      category: 'Trending',
      activityType: 5,
      favorite: true,
      lastUsedAt: null,
      clientId: '',
      details: 'Zero distractions',
      state: 'Grinding silently',
      largeImageKey: `${ICON_BASE}/1f525.png`,
      largeImageText: 'Locked In',
      smallImageKey: '',
      smallImageText: '',
      showElapsedTime: true,
      endTimestampMinutes: 0,
      button1Label: '',
      button1Url: '',
      button2Label: '',
      button2Url: ''
    },
    {
      id: 'preset-nonchalant',
      name: 'unbothered.',
      category: 'Nonchalant',
      activityType: 0,
      favorite: false,
      lastUsedAt: null,
      clientId: '',
      details: 'just existing',
      state: 'do not disturb',
      largeImageKey: `${ICON_BASE}/1f319.png`,
      largeImageText: '...',
      smallImageKey: '',
      smallImageText: '',
      showElapsedTime: false,
      endTimestampMinutes: 0,
      button1Label: '',
      button1Url: '',
      button2Label: '',
      button2Url: ''
    }
  ],
  history: []
};

function deepMerge(target, source) {
  const result = { ...target };
  for (const key of Object.keys(source || {})) {
    if (
      source[key] &&
      typeof source[key] === 'object' &&
      !Array.isArray(source[key]) &&
      target[key] &&
      typeof target[key] === 'object'
    ) {
      result[key] = deepMerge(target[key], source[key]);
    } else if (source[key] !== undefined) {
      result[key] = source[key];
    }
  }
  return result;
}

function normalizePreset(raw) {
  const allowedTypes = [0, 2, 3, 5];
  const parsedType = Number(raw?.activityType);
  return {
    id: typeof raw?.id === 'string' && raw.id.trim() ? raw.id.trim() : `preset-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    name: typeof raw?.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 80) : 'Untitled Preset',
    category: typeof raw?.category === 'string' && raw.category.trim() ? raw.category.trim().slice(0, 40) : 'Custom',
    activityType: allowedTypes.includes(parsedType) ? parsedType : 0,
    favorite: Boolean(raw?.favorite),
    lastUsedAt: typeof raw?.lastUsedAt === 'number' ? raw.lastUsedAt : null,
    clientId: typeof raw?.clientId === 'string' ? raw.clientId.trim() : '',
    details: typeof raw?.details === 'string' ? raw.details.slice(0, 128) : '',
    state: typeof raw?.state === 'string' ? raw.state.slice(0, 128) : '',
    largeImageKey: typeof raw?.largeImageKey === 'string' ? raw.largeImageKey.trim() : '',
    largeImageText: typeof raw?.largeImageText === 'string' ? raw.largeImageText.slice(0, 128) : '',
    smallImageKey: typeof raw?.smallImageKey === 'string' ? raw.smallImageKey.trim() : '',
    smallImageText: typeof raw?.smallImageText === 'string' ? raw.smallImageText.slice(0, 128) : '',
    showElapsedTime: raw?.showElapsedTime !== false,
    endTimestampMinutes: Math.max(0, Math.min(1440, Number(raw?.endTimestampMinutes) || 0)),
    button1Label: typeof raw?.button1Label === 'string' ? raw.button1Label.slice(0, 32) : '',
    button1Url: typeof raw?.button1Url === 'string' ? raw.button1Url.trim() : '',
    button2Label: typeof raw?.button2Label === 'string' ? raw.button2Label.slice(0, 32) : '',
    button2Url: typeof raw?.button2Url === 'string' ? raw.button2Url.trim() : ''
  };
}

class ConfigStore {
  constructor(customPath = null) {
    this.filePath = customPath || path.join(app.getPath('userData'), 'config.json');
    this.data = this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        const migrated = {
          configVersion: CONFIG_VERSION,
          settings: deepMerge(DEFAULT_CONFIG.settings, parsed.settings || {}),
          presets: Array.isArray(parsed.presets) && parsed.presets.length > 0
            ? parsed.presets.map(normalizePreset)
            : DEFAULT_CONFIG.presets.map(normalizePreset),
          history: Array.isArray(parsed.history) ? parsed.history.slice(0, 500) : []
        };
        if (parsed.configVersion !== CONFIG_VERSION) {
          this.data = migrated;
          this.save();
        }
        return migrated;
      }
    } catch (err) {
      console.error('Failed to read config.json, falling back to defaults:', err);
    }
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }

  save() {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      const tmpPath = `${this.filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tmpPath, this.filePath);
    } catch (err) {
      console.error('Failed to write config.json:', err);
    }
  }

  getAll() {
    return this.data;
  }

  updateSettings(partialSettings) {
    this.data.settings = deepMerge(this.data.settings, partialSettings);
    this.trimHistory();
    this.save();
    return this.data.settings;
  }

  savePreset(rawPreset) {
    const preset = normalizePreset(rawPreset);
    const idx = this.data.presets.findIndex((p) => p.id === preset.id);
    if (idx >= 0) {
      this.data.presets[idx] = { ...this.data.presets[idx], ...preset };
    } else {
      this.data.presets.push(preset);
    }
    this.save();
    return this.data.presets;
  }

  duplicatePreset(id) {
    const source = this.data.presets.find((p) => p.id === id);
    if (!source) return null;
    const copy = normalizePreset({
      ...source,
      id: `preset-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: `${source.name} (Copy)`,
      lastUsedAt: null
    });
    this.data.presets.push(copy);
    this.save();
    return { presets: this.data.presets, copy };
  }

  toggleFavorite(id) {
    const target = this.data.presets.find((p) => p.id === id);
    if (!target) return this.data.presets;
    target.favorite = !target.favorite;
    this.save();
    return this.data.presets;
  }

  markPresetUsed(id) {
    const target = this.data.presets.find((p) => p.id === id);
    if (target) {
      target.lastUsedAt = Date.now();
      this.save();
    }
  }

  deletePreset(id) {
    this.data.presets = this.data.presets.filter((p) => p.id !== id);
    if (this.data.presets.length === 0) {
      this.data.presets = JSON.parse(JSON.stringify(DEFAULT_CONFIG.presets));
    }
    if (this.data.settings.presence.activePresetId === id) {
      this.data.settings.presence.activePresetId = this.data.presets[0].id;
    }
    this.save();
    return this.data;
  }

  replacePresets(rawPresets) {
    if (Array.isArray(rawPresets) && rawPresets.length > 0) {
      this.data.presets = rawPresets.map(normalizePreset);
      this.data.settings.presence.activePresetId = this.data.presets[0].id;
      this.save();
    }
    return this.data;
  }

  recordHistoryStart(preset) {
    const now = Date.now();
    this.finalizeOpenHistory(now);
    const entry = {
      id: `hist-${now}-${Math.floor(Math.random() * 1000)}`,
      presetId: preset.id,
      name: preset.name,
      category: preset.category || 'Custom',
      activityType: preset.activityType ?? 0,
      details: preset.details || '',
      state: preset.state || '',
      clientId: preset.clientId || '',
      largeImageKey: preset.largeImageKey || '',
      largeImageText: preset.largeImageText || '',
      smallImageKey: preset.smallImageKey || '',
      smallImageText: preset.smallImageText || '',
      showElapsedTime: preset.showElapsedTime !== false,
      endTimestampMinutes: preset.endTimestampMinutes || 0,
      button1Label: preset.button1Label || '',
      button1Url: preset.button1Url || '',
      button2Label: preset.button2Label || '',
      button2Url: preset.button2Url || '',
      startedAt: now,
      endedAt: null,
      durationSec: 0
    };
    this.data.history.unshift(entry);
    this.trimHistory();
    this.save();
    return this.data.history;
  }

  finalizeOpenHistory(endTime = Date.now()) {
    const first = this.data.history[0];
    if (first && !first.endedAt) {
      first.endedAt = endTime;
      first.durationSec = Math.max(0, Math.round((endTime - first.startedAt) / 1000));
    }
  }

  recordHistoryEnd() {
    this.finalizeOpenHistory(Date.now());
    this.save();
    return this.data.history;
  }

  clearHistory() {
    this.data.history = [];
    this.save();
    return [];
  }

  trimHistory() {
    const limit = Math.max(10, Math.min(500, Number(this.data.settings?.history?.retentionLimit) || 100));
    if (this.data.history.length > limit) {
      this.data.history = this.data.history.slice(0, limit);
    }
  }
}

module.exports = { ConfigStore, DEFAULT_CONFIG, normalizePreset };
