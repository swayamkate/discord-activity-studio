const fs = require('fs');
const path = require('path');
const { app } = require('electron');

const DEFAULT_CONFIG = {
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
      clientId: '',
      details: 'Building something cool',
      state: 'In the zone',
      largeImageKey: '',
      largeImageText: 'Discord Activity Studio',
      smallImageKey: '',
      smallImageText: '',
      showElapsedTime: true,
      button1Label: 'GitHub',
      button1Url: 'https://github.com',
      button2Label: '',
      button2Url: ''
    },
    {
      id: 'preset-common',
      name: 'Chilling',
      category: 'Common',
      clientId: '',
      details: 'Hanging out on PC',
      state: 'DMs open',
      largeImageKey: '',
      largeImageText: 'Chilling',
      smallImageKey: '',
      smallImageText: '',
      showElapsedTime: true,
      button1Label: '',
      button1Url: '',
      button2Label: '',
      button2Url: ''
    },
    {
      id: 'preset-trending',
      name: 'Locked In',
      category: 'Trending',
      clientId: '',
      details: 'Zero distractions',
      state: 'Grinding silently',
      largeImageKey: '',
      largeImageText: 'Locked In',
      smallImageKey: '',
      smallImageText: '',
      showElapsedTime: true,
      button1Label: '',
      button1Url: '',
      button2Label: '',
      button2Url: ''
    },
    {
      id: 'preset-nonchalant',
      name: 'unbothered.',
      category: 'Nonchalant',
      clientId: '',
      details: 'just existing',
      state: 'do not disturb',
      largeImageKey: '',
      largeImageText: '...',
      smallImageKey: '',
      smallImageText: '',
      showElapsedTime: false,
      button1Label: '',
      button1Url: '',
      button2Label: '',
      button2Url: ''
    }
  ]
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

class ConfigStore {
  constructor() {
    this.filePath = path.join(app.getPath('userData'), 'config.json');
    this.data = this.load();
  }

  load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        return {
          settings: deepMerge(DEFAULT_CONFIG.settings, parsed.settings || {}),
          presets: Array.isArray(parsed.presets) && parsed.presets.length > 0
            ? parsed.presets
            : DEFAULT_CONFIG.presets
        };
      }
    } catch (err) {
      console.error('Failed to read config.json, falling back to defaults:', err);
    }
    return JSON.parse(JSON.stringify(DEFAULT_CONFIG));
  }

  save() {
    try {
      fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
      fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Failed to write config.json:', err);
    }
  }

  getAll() {
    return this.data;
  }

  updateSettings(partialSettings) {
    this.data.settings = deepMerge(this.data.settings, partialSettings);
    this.save();
    return this.data.settings;
  }

  savePreset(preset) {
    const idx = this.data.presets.findIndex((p) => p.id === preset.id);
    if (idx >= 0) {
      this.data.presets[idx] = preset;
    } else {
      this.data.presets.push(preset);
    }
    this.save();
    return this.data.presets;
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

  replacePresets(presets) {
    if (Array.isArray(presets) && presets.length > 0) {
      this.data.presets = presets;
      this.data.settings.presence.activePresetId = presets[0].id;
      this.save();
    }
    return this.data;
  }
}

module.exports = { ConfigStore, DEFAULT_CONFIG };
