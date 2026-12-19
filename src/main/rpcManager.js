const { Client } = require('@xhayper/discord-rpc');
const { powerMonitor } = require('electron');

class RpcManager {
  constructor(onStatusChange) {
    this.client = null;
    this.currentClientId = null;
    this.currentPreset = null;
    this.connected = false;
    this.pausedByIdle = false;
    this.sessionStartTimestamp = Date.now();
    this.reconnectTimer = null;
    this.idleTimer = null;
    this.onStatusChange = onStatusChange;
  }

  emitStatus(state, message = '') {
    if (typeof this.onStatusChange === 'function') {
      this.onStatusChange({
        connected: this.connected,
        pausedByIdle: this.pausedByIdle,
        state,
        message,
        activePresetId: this.currentPreset ? this.currentPreset.id : null,
        activePresetName: this.currentPreset ? this.currentPreset.name : null
      });
    }
  }

  buildActivityPayload(preset, resetTimer) {
    const allowedTypes = [0, 2, 3, 5];
    const parsedType = Number(preset.activityType);
    const activity = {
      type: allowedTypes.includes(parsedType) ? parsedType : 0
    };

    if (preset.details && preset.details.trim()) {
      activity.details = preset.details.trim().slice(0, 128);
    }
    if (preset.state && preset.state.trim()) {
      activity.state = preset.state.trim().slice(0, 128);
    }
    if (preset.largeImageKey && preset.largeImageKey.trim()) {
      activity.largeImageKey = preset.largeImageKey.trim();
      if (preset.largeImageText && preset.largeImageText.trim()) {
        activity.largeImageText = preset.largeImageText.trim().slice(0, 128);
      }
    }
    if (preset.smallImageKey && preset.smallImageKey.trim()) {
      activity.smallImageKey = preset.smallImageKey.trim();
      if (preset.smallImageText && preset.smallImageText.trim()) {
        activity.smallImageText = preset.smallImageText.trim().slice(0, 128);
      }
    }

    const endMins = Number(preset.endTimestampMinutes) || 0;
    if (endMins > 0) {
      const now = Date.now();
      activity.startTimestamp = now;
      activity.endTimestamp = now + endMins * 60 * 1000;
    } else if (preset.showElapsedTime) {
      if (resetTimer || !this.sessionStartTimestamp) {
        this.sessionStartTimestamp = Date.now();
      }
      activity.startTimestamp = this.sessionStartTimestamp;
    }

    const buttons = [];
    if (preset.button1Label && preset.button1Url && /^https:\/\//i.test(preset.button1Url.trim())) {
      buttons.push({
        label: preset.button1Label.trim().slice(0, 32),
        url: preset.button1Url.trim()
      });
    }
    if (preset.button2Label && preset.button2Url && /^https:\/\//i.test(preset.button2Url.trim())) {
      buttons.push({
        label: preset.button2Label.trim().slice(0, 32),
        url: preset.button2Url.trim()
      });
    }
    if (buttons.length > 0) {
      activity.buttons = buttons;
    }

    return activity;
  }

  clearTimers() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.idleTimer) {
      clearInterval(this.idleTimer);
      this.idleTimer = null;
    }
  }

  startIdleWatcher(settings) {
    if (this.idleTimer) {
      clearInterval(this.idleTimer);
      this.idleTimer = null;
    }
    if (!settings.connection.pauseOnIdle) {
      this.pausedByIdle = false;
      return;
    }

    const thresholdSec = Math.max(60, (settings.connection.idleThresholdMin || 10) * 60);
    this.idleTimer = setInterval(async () => {
      if (!this.connected || !this.client || !this.currentPreset) return;
      const idleSec = powerMonitor.getSystemIdleTime();
      if (idleSec >= thresholdSec && !this.pausedByIdle) {
        this.pausedByIdle = true;
        try {
          await this.client.user?.clearActivity();
          this.emitStatus('idle', 'Paused while PC is idle');
        } catch (err) {
          console.error('Idle clearActivity error:', err);
        }
      } else if (idleSec < thresholdSec && this.pausedByIdle) {
        this.pausedByIdle = false;
        try {
          const payload = this.buildActivityPayload(this.currentPreset, false);
          await this.client.user?.setActivity(payload);
          this.emitStatus('connected', `Active: ${this.currentPreset.name}`);
        } catch (err) {
          console.error('Idle resume setActivity error:', err);
        }
      }
    }, 5000);
  }

  async connect(preset, settings) {
    if (!preset || !preset.clientId || !preset.clientId.trim()) {
      this.emitStatus('error', 'Enter a Discord Application (Client) ID first.');
      return { ok: false, error: 'Missing Discord Client ID.' };
    }

    const clientId = preset.clientId.trim();
    const isPresetChanged = !this.currentPreset || this.currentPreset.id !== preset.id;
    const shouldResetTimer = isPresetChanged && settings.presence.resetTimerOnSwitch;

    this.currentPreset = preset;

    if (this.connected && this.client && this.currentClientId === clientId) {
      try {
        const payload = this.buildActivityPayload(preset, shouldResetTimer);
        await this.client.user?.setActivity(payload);
        this.pausedByIdle = false;
        this.startIdleWatcher(settings);
        this.emitStatus('connected', `Active: ${preset.name}`);
        return { ok: true };
      } catch (err) {
        return this.handleError(err, settings);
      }
    }

    await this.disconnect(true);
    this.currentPreset = preset;
    this.currentClientId = clientId;
    this.emitStatus('connecting', 'Connecting to Discord...');

    try {
      const client = new Client({ clientId });
      this.client = client;

      client.on('ready', async () => {
        this.connected = true;
        this.pausedByIdle = false;
        try {
          const payload = this.buildActivityPayload(preset, true);
          await client.user?.setActivity(payload);
          this.startIdleWatcher(settings);
          this.emitStatus('connected', `Active: ${preset.name}`);
        } catch (err) {
          this.handleError(err, settings);
        }
      });

      client.on('disconnected', () => {
        if (this.connected) {
          this.connected = false;
          this.emitStatus('disconnected', 'Discord disconnected');
          this.scheduleReconnect(settings);
        }
      });

      await client.login();
      return { ok: true };
    } catch (err) {
      return this.handleError(err, settings);
    }
  }

  handleError(err, settings) {
    this.connected = false;
    const rawMsg = err && err.message ? err.message : '';
    const friendly = /ENOENT|ECONNREFUSED|Could not connect/i.test(rawMsg)
      ? 'Discord Desktop app was not detected. Open Discord and try again.'
      : (rawMsg || 'Could not connect to Discord. Is Discord open?');
    this.emitStatus('error', friendly);
    this.scheduleReconnect(settings);
    return { ok: false, error: friendly };
  }

  scheduleReconnect(settings) {
    if (!settings || !settings.connection.autoReconnect || !this.currentPreset) return;
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    const delayMs = Math.max(5, settings.connection.reconnectIntervalSec || 15) * 1000;
    this.reconnectTimer = setTimeout(() => {
      if (!this.connected && this.currentPreset) {
        this.connect(this.currentPreset, settings);
      }
    }, delayMs);
  }

  async disconnect(silent = false) {
    this.clearTimers();
    this.connected = false;
    this.pausedByIdle = false;
    if (this.client) {
      try {
        await this.client.user?.clearActivity();
      } catch (_) {}
      try {
        await this.client.destroy();
      } catch (_) {}
      this.client = null;
    }
    this.currentClientId = null;
    if (!silent) {
      this.currentPreset = null;
      this.emitStatus('disconnected', 'Disconnected');
    }
  }
}

module.exports = { RpcManager };
